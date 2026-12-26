import React from 'react'
import {createRoot} from 'react-dom/client'
import {useState,useEffect,useRef} from 'react'
import {Ship,Users,Images,Search,Plus,X,Pencil} from 'lucide-react'
function Avatar({i}:{i:number}){
const color=['#edab64','#fff','#fc9260','#fff','#a97956','#ffd466'][i%6]
return <svg viewBox="0 0 100 100" width="94" style={{background:['#ffeac7','#e5dcff','#ffded8','#d9efff','#d7f3e4','#fff2be'][i%6],borderRadius:'50%'}}>
<g fill={color} stroke="#413132" strokeWidth="2.4" strokeLinejoin="round">
{[1,-1].map(n=><g key={n} transform={n===1?'':'translate(100) scale(-1 1)'}>{i%6===1?<ellipse cx="37" cy="33" rx="9" ry="23"/>:i%6===2?<path d="M21 54L22 23L47 39Z"/>:i%6===3?<ellipse fill="#694638" cx="25" cy="50" rx="11" ry="21"/>:i%6===5?<path d="M50 37Q28 17 48 25"/>:<circle cx="29" cy="37" r="11"/>}</g>)}
<rect x="20" y="32" width="60" height="47" rx="23"/>
<path stroke="#ff998e" strokeWidth="5" strokeLinecap="round" d="M30 61h4m32 0h4"/>
<path d="M39 53v5m22-5v5" strokeWidth="4" strokeLinecap="round"/>
{i%6===5?<ellipse cx="50" cy="63" rx="8" ry="4" fill="orange"/>:<path d="M44 63q3 6 6 0q3 6 6 0M48 60h4l-2 3z" fill="#413132"/>}
{i%4===3&&<path fill="none" d="M48 55a9 9 0 1 1 0-.1h4a9 9 0 1 1 0 .1"/>}</g></svg>}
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
<header><Ship size={32} color="#175ede"/> K-SURE <strong>48</strong><small>한국무역보험공사</small></header>
<section><div><b> K-SURE &nbsp; / &nbsp; 48TH CLASS</b><h1>우리의 48기</h1>한국무역보험공사 48기, 30명의 이야기</div></section>
<nav><button className={!album?'on':''} onClick={()=>tab(false)}><Users/>동기 소개 <em>30</em></button><button className={album?'on':''} onClick={()=>tab(true)}><Images/>사진첩</button>
{album?<button className="blue" onClick={()=>open('p'+Date.now())}><Plus/>사진 올리기</button>:<label><Search size={19}/><input placeholder="이름 또는 소개 검색" value={q} onChange={e=>query(e.target.value)}/></label>}</nav>
<article className={album?'photos':''}>{ids.map(id=><button className="card" key={id} onClick={()=>open(id)}>
{data[id]?.pic?<img src={src(id)} alt=""/>:<Avatar i={+id}/>}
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
{item&&<button type="button" disabled={busy} onClick={()=>confirm('저장된 내용을 삭제할까요?')&&save()}>{album?'삭제':'초기화'}</button>}<button disabled={busy} className="blue">{busy?'저장 중…':'저장하기'}</button>
</form></dialog></main>}

createRoot(document.getElementById('app')!).render(<Page/>)
