import React from 'react'
import {createRoot} from 'react-dom/client'
import {useState,useEffect,useRef} from 'react'
import {Search,Plus,X,Pencil} from 'lucide-react'
export default function Page(){
const [data,set]=useState<Record<string,{name:string,bio:string,pic:string}>>({}),[album,tab]=useState(false),[q,query]=useState(''),[k,key]=useState(''),[busy,wait]=useState(false),[stamp,time]=useState(0)
const dialog=useRef<HTMLDialogElement>(null)
const [draft,mark]=useState(false)
async function local(value?:typeof data|null){
 const db=await new Promise<IDBDatabase>((ok,no)=>{const r=indexedDB.open('ksure48',1);r.onupgradeneeded=()=>r.result.createObjectStore('album');r.onsuccess=()=>ok(r.result);r.onerror=no})
 return new Promise<typeof data|undefined>((ok,no)=>{
 const tx=db.transaction('album','readwrite'),store=tx.objectStore('album')
 if(value===null)store.delete('draft');else if(value)store.put(value,'draft')
 const r=store.get('draft')
 tx.oncomplete=()=>{db.close();ok(r.result)};tx.onabort=no
 })
}
async function refresh(){
 const saved=await local().catch(()=>undefined)
 set(saved||await (await fetch('./data.json',{cache:'no-store'})).json());mark(!!saved);time(Date.now())
}
useEffect(()=>{refresh().catch(()=>alert('자료를 불러오지 못했습니다.'))},[])
function open(id:string){if(stamp){key(id);dialog.current?.showModal()}}
async function save(body?:FormData){
 wait(true)
 try{
 const next={...data}
 if(!body)delete next[k]
 else{
 const f=body.get('photo') as File
 let pic=data[k]?.pic||''
 if(f.size){
 if(f.size>15000000||!['image/jpeg','image/png','image/webp'].includes(f.type))throw Error()
 const bitmap=await createImageBitmap(f),canvas=document.createElement('canvas')
 const scale=Math.min(1,(album?1920:600)/Math.max(bitmap.width,bitmap.height))
 canvas.width=bitmap.width*scale;canvas.height=bitmap.height*scale
 canvas.getContext('2d')!.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close()
 pic=canvas.toDataURL('image/webp',.86)
 }
 next[k]={pic,name:String(body.get('name')),bio:String(body.get('bio'))}
 }
 await local(next);set(next);mark(true);dialog.current?.close()
 }catch{alert('저장할 수 없습니다. 브라우저 저장 공간과 사진 형식(JPG, PNG, WebP, 최대 15MB)을 확인해 주세요.')}finally{wait(false)}
}
function download(){
 const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));link.download='data.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000)
}
const item=data[k],src=(id:string)=>data[id]?.pic
const ids=album?Object.keys(data).filter(x=>x.startsWith('p')).sort().reverse():Array.from({length:30},(_,i)=>String(i)).filter(x=>[data[x]?.name||'동기 '+String(+x+1).padStart(2,'0'),data[x]?.bio].join(' ').toLowerCase().includes(q.trim().toLowerCase()))
return <main>
<header><img src="./logo.png" alt="K-SURE 한국무역보험공사"/></header>
<nav><button className={!album?'on':''} onClick={()=>tab(false)}>48기 동기 소개 <em>30</em></button><button className={album?'on':''} onClick={()=>tab(true)}>사진첩</button>
{album?<button className="primary" onClick={()=>open('p'+Date.now())}><Plus/>사진 올리기</button>:<label><Search size={19}/><input placeholder="이름 또는 소개 검색" value={q} onChange={e=>query(e.target.value)}/></label>}</nav>
<article className={album?'photos':''}>{ids.map(id=><button className="card" key={id} onClick={()=>open(id)}>
{data[id]?.pic?<img src={src(id)} alt=""/>:null}
<strong>{data[id]?.name||(album?'함께한 순간':'동기 '+String(+id+1).padStart(2,'0'))}</strong>
<span>{data[id]?.bio||(!album&&<><Pencil size={14}/> 소개 작성</>)}</span></button>)}</article>
{!ids.length&&<center>{album?'함께 찍은 첫 사진을 올려 보세요.':'검색 결과가 없습니다.'}</center>}
<footer>{draft?'이 브라우저의 초안입니다. 공개 페이지에는 반영되지 않았습니다.':'편집 내용은 이 브라우저에만 저장됩니다.'}
{draft&&<><button onClick={download}>data.json 내보내기</button><button onClick={async()=>{if(confirm('이 브라우저의 초안을 지우고 공개 자료로 돌아갈까요?')){await local(null);await refresh()}}}>초안 삭제</button></>}</footer>
<dialog ref={dialog}><form key={k+stamp} onSubmit={e=>{e.preventDefault();save(new FormData(e.currentTarget))}}>
<button type="button" aria-label="닫기" onClick={()=>dialog.current?.close()}><X/></button><h2>{album?'함께한 순간':'동기 소개'}</h2><p>이 브라우저에만 저장됩니다.</p>
{item?.pic&&<a href={src(k)} download="photo"><img src={src(k)} alt="사진 다운로드"/></a>}
{album?'사진 제목':'이름'}<input name="name" required={!album} maxLength={30} defaultValue={item?.name}/>
{album?'사진 설명':'한 줄 소개'}<input name="bio" maxLength={100} defaultValue={item?.bio}/>
사진 (최대 15MB)<input type="file" accept="image/jpeg,image/png,image/webp" name="photo" required={album&&!item}/>
{item&&<button type="button" disabled={busy} onClick={()=>confirm('저장된 내용을 삭제할까요?')&&save()}>{album?'삭제':'초기화'}</button>}<button disabled={busy} className="primary">{busy?'저장 중…':'저장하기'}</button>
</form></dialog></main>}

createRoot(document.getElementById('app')!).render(<Page/>)
