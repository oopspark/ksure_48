# 한국무역보험공사 48기 동기록

https://oopspark.github.io/ksure_48/

## SQLite로 자료 관리

Python 3.10 이상에서 저장소 루트에서 실행합니다.

1. 처음에 `python3 manage.py init`을 실행하고 SQLite 편집기에서 `private/ksure48.sqlite`를 엽니다. 1~30번 동기 행이 준비됩니다. 기존 DB는 유지됩니다.
2. 이전 브라우저 초안이 있으면 홈페이지 하단에서 다운로드하고 `python3 manage.py import ~/Downloads/draft.json`으로 가져옵니다. 기존 항목과 충돌하면 가져오기를 취소합니다. 가져온 자료는 기본 비공개입니다.
3. 사진은 위치 등 불필요한 메타데이터를 제거한 JPG, PNG, WebP를 private 폴더에 넣고 photo 열에 폴더 기준 상대 경로를 기록합니다. 내보낼 때 사진 파일은 그대로 복사됩니다.
4. 공개할 항목만 published 값을 1로 설정하고 변경을 저장합니다. 인터뷰는 동기와 문항이 모두 공개 상태일 때만 표시됩니다.

| 테이블 | 필드 |
| --- | --- |
| members | id 동기 번호, name 이름, bio 한 줄 소개, photo 프로필 사진 |
| interviews | member_id 동기 번호, position 문항 순서, question 질문, answer 답변 |
| photos | id 0은 홈 단체 사진, 양수는 사진첩에서 큰 번호부터 표시, title 제목, caption 설명, photo 사진 |

예시 SQL은 공개 전 검토할 수 있도록 비공개로 추가합니다.

```sql
UPDATE members SET name='예시 이름', bio='한 줄 소개' WHERE id=1;
INSERT INTO interviews(member_id,position,question,answer)
VALUES(1,1,'어떤 순간이 기억에 남나요?','답변을 적어 주세요.');
INSERT INTO photos(id,title,photo) VALUES(0,'한국무역보험공사 48기','group.jpg');
```

## 공개 사이트 업데이트

`python3 manage.py export` 실행 후 data.json과 media 폴더를 검토합니다. media는 자동 생성 전용이며 미사용 생성 파일은 정리됩니다. 공개에 동의한 자료만 커밋하세요. 공개 후 삭제해도 Git 기록에 남습니다.

```sh
git add data.json media/
git diff --cached --stat
git commit -m '동기록 자료 업데이트'
git push
```

GitHub Pages가 main 브랜치 루트를 배포합니다. DB 변경만으로는 사이트가 갱신되지 않습니다. private 폴더는 Git에 올라가지 않으므로 따로 백업하세요. 다른 컴퓨터에서는 원본 private 폴더를 옮긴 뒤 내보내세요. 빈 DB에서 내보내면 공개 목록도 비워집니다.

화면 소스 변경 시 npm ci 후 npm run build로 app.js를 생성하고 함께 커밋합니다.
