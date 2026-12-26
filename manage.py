"""Local SQLite editor support and static export for GitHub Pages."""
import argparse
import base64
import hashlib
import json
import sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PRIVATE = ROOT / "private"
DB = PRIVATE / "ksure48.sqlite"
SCHEMA = """
CREATE TABLE IF NOT EXISTS members (
 id INTEGER PRIMARY KEY CHECK(id BETWEEN 1 AND 30),
 name TEXT NOT NULL DEFAULT '', bio TEXT NOT NULL DEFAULT '',
 photo TEXT NOT NULL DEFAULT '', published INTEGER NOT NULL DEFAULT 0 CHECK(published IN (0,1))
);
CREATE VIEW IF NOT EXISTS member_directory AS
 SELECT * FROM members ORDER BY trim(name)='',trim(name),id;
CREATE TABLE IF NOT EXISTS interviews (
 member_id INTEGER NOT NULL REFERENCES members(id), position INTEGER NOT NULL,
 question TEXT NOT NULL, answer TEXT NOT NULL,
 published INTEGER NOT NULL DEFAULT 0 CHECK(published IN (0,1)),
 PRIMARY KEY(member_id,position)
);
CREATE TABLE IF NOT EXISTS photos (
 id INTEGER PRIMARY KEY CHECK(id>=0), title TEXT NOT NULL DEFAULT '',
 caption TEXT NOT NULL DEFAULT '', photo TEXT NOT NULL,
 published INTEGER NOT NULL DEFAULT 0 CHECK(published IN (0,1))
);
"""

def connect():
    PRIVATE.mkdir(mode=0o700, exist_ok=True)
    db = sqlite3.connect(DB)
    db.execute("PRAGMA foreign_keys=ON")
    db.executescript(SCHEMA)
    with db:
        db.executemany("INSERT OR IGNORE INTO members(id) VALUES (?)", [(i,) for i in range(1,31)])
    return db

def image_name(blob):
    for magic, ext in [(b'\xff\xd8\xff','jpg'),(b'\x89PNG\r\n\x1a\n','png'),(b'RIFF','webp')]:
        if blob.startswith(magic) and (ext!='webp' or blob[8:12]==b'WEBP'):
            return hashlib.sha256(blob).hexdigest()+'.'+ext
    raise ValueError('JPG, PNG, WebP 사진만 지원합니다.')

def import_draft(db, path):
    records = json.loads(path.read_text(encoding='utf-8'))
    with db:
        for key, item in records.items():
            pic = ''
            if item.get('pic'):
                blob = base64.b64decode(item['pic'].split(',',1)[1], validate=True)
                pic = image_name(blob)
                (PRIVATE/pic).write_bytes(blob)
            values = (item.get('name',''), item.get('bio',''), pic)
            if key=='group' or key.startswith('p'):
                pid = 0 if key=='group' else int(key[1:])
                db.execute('INSERT INTO photos(id,title,caption,photo) VALUES (?,?,?,?)',(pid,*values))
            else:
                mid = int(key)+1
                result = db.execute("""UPDATE members SET name=?,bio=?,photo=? WHERE id=?
                    AND name='' AND bio='' AND photo='' AND published=0
                    AND NOT EXISTS(SELECT 1 FROM interviews WHERE member_id=?)""", (*values,mid,mid))
                if not result.rowcount:
                    raise ValueError(f'기존 데이터 또는 잘못된 번호 {mid}')
                db.executemany('INSERT INTO interviews(member_id,position,question,answer) VALUES (?,?,?,?)',
                               [(mid,i,q,a) for i,(q,a) in enumerate(item.get('qa',[]),1)])

def export(db):
    assets = {}
    def picture(path):
        if not path:
            return ''
        file = (PRIVATE/path).resolve()
        file.relative_to(PRIVATE.resolve())
        blob = file.read_bytes()
        name = image_name(blob)
        assets[name] = blob
        return './media/'+name

    records = {}
    db.execute('BEGIN')
    for mid,name,bio,photo in db.execute('SELECT id,name,bio,photo FROM members WHERE published=1 ORDER BY id'):
        qa = db.execute('SELECT question,answer FROM interviews WHERE member_id=? AND published=1 ORDER BY position',(mid,)).fetchall()
        records[str(mid-1)] = dict(name=name,bio=bio,pic=picture(photo),qa=qa)
    for pid,title,caption,photo in db.execute('SELECT id,title,caption,photo FROM photos WHERE published=1'):
        if not photo:
            raise ValueError('사진 파일을 지정하세요.')
        records['group' if pid==0 else 'p'+str(pid)] = dict(name=title,bio=caption,pic=picture(photo))
    db.commit()
    media = ROOT/'media'
    media.mkdir(exist_ok=True)
    for name,blob in assets.items():
        (media/name).write_bytes(blob)
    temp = PRIVATE/'export.json'
    temp.write_text(json.dumps(records,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    temp.replace(ROOT/'data.json')
    for file in media.iterdir():
        if file.name not in assets and len(file.stem)==64 and all(c in '0123456789abcdef' for c in file.stem) and file.suffix in ('.jpg','.png','.webp'):
            file.unlink()
    print(f'공개 항목 {len(records)}개, 사진 {len(assets)}개')

if __name__=='__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('action', choices=['init','import','export'])
    parser.add_argument('file',type=Path,nargs='?')
    args = parser.parse_args()
    db = connect()
    if args.action=='import':
        if not args.file:
            parser.error('초안 JSON 파일 경로가 필요합니다.')
        import_draft(db,args.file)
    elif args.action=='export':
        export(db)
    print(DB)
    db.close()
