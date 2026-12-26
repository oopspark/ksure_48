import React from 'react'
import {createRoot} from 'react-dom/client'
import {useState,useEffect,useRef} from 'react'
import {Search,Plus,X,Pencil,Camera,ChevronDown,UserRound} from 'lucide-react'
export default function Page(){
const [data,set]=useState<Record<string,{name:string,bio:string,pic:string,qa?:[string,string][]}>>({}),[view,tab]=useState(0),[expanded,expand]=useState(''),[rows,count]=useState(1),[q,query]=useState(''),[k,key]=useState(''),[busy,wait]=useState(false),[stamp,time]=useState(0)
const home=view===0,people=view===1,album=view===2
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
function open(id:string){if(stamp){count(data[id]?.qa?.length||1);key(id);dialog.current?.showModal()}}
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
 const scale=Math.min(1,(people?600:2400)/Math.max(bitmap.width,bitmap.height))
 canvas.width=bitmap.width*scale;canvas.height=bitmap.height*scale
 canvas.getContext('2d')!.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close()
 pic=canvas.toDataURL('image/webp',.86)
 }
 const qa=body.getAll('question').map((q,i)=>[String(q).trim(),String(body!.getAll('answer')[i]).trim()] as [string,string]).filter(([q,a])=>q||a)
 next[k]={pic,qa,name:String(body.get('name')),bio:String(body.get('bio'))}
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
<nav>{['홈','동기 소개','사진첩'].map((title,i)=><button key={i} aria-pressed={view===i} className={view===i?'on':''} onClick={()=>tab(i)}>{title}{i===1&&<em>30</em>}</button>)}
{people&&<label><Search size={19}/><input placeholder="이름 또는 소개 검색" value={q} onChange={e=>query(e.target.value)}/></label>}</nav>
{home&&<section className="home">
{data.group?.pic?<><img src={data.group.pic} alt={data.group.name||'48기 단체 사진'}/><h1>{data.group.name||'한국무역보험공사 48기'}</h1><p>{data.group.bio}</p><button onClick={()=>open('group')}><Pencil size={16}/>단체 사진 수정</button></>:
<div className="cover"><Camera size={46} strokeWidth={1.4}/><h1>한국무역보험공사 48기</h1><button className="primary" onClick={()=>open('group')}><Plus size={18}/>단체 사진 올리기</button></div>}
</section>}
{people&&<ul>{ids.map(id=>{
const person=data[id],active=expanded===id,name=person?.name||'동기 '+String(+id+1).padStart(2,'0')
return <li key={id}><button className="person" aria-expanded={active} aria-controls={'panel'+id} onClick={()=>expand(active?'':id)}>
{person?.pic?<img src={person.pic} alt=""/>:<span className="avatar"><UserRound size={23}/></span>}
<strong>{name}</strong><span className="bio">{person?.bio}</span><span className="toggle">인터뷰<ChevronDown size={18}/></span></button>
<section hidden={!active} id={'panel'+id} className="interview">
{person?.qa?.length?person.qa.map(([question,answer],i)=><div key={i}><h3>{question}</h3><p>{answer}</p></div>):<p>아직 등록된 인터뷰가 없습니다.</p>}
<button onClick={()=>open(id)}><Pencil size={15}/>프로필 및 인터뷰 {person?'수정':'작성'}</button></section></li>})}</ul>}
{album&&<><button className="primary upload" onClick={()=>open('p'+Date.now())}><Plus/>사진 올리기</button>
<article className="photos">{ids.map(id=><button className="card" key={id} onClick={()=>open(id)}>
<img src={src(id)} alt=""/><strong>{data[id]?.name||'함께한 순간'}</strong><span>{data[id]?.bio}</span></button>)}</article></>}
{!home&&!ids.length&&<center>{album?'함께 찍은 첫 사진을 올려 보세요.':'검색 결과가 없습니다.'}</center>}
<footer>{draft?'이 브라우저의 초안입니다. 공개 페이지에는 반영되지 않았습니다.':'편집 내용은 이 브라우저에만 저장됩니다.'}
{draft&&<><button onClick={download}>data.json 내보내기</button><button onClick={async()=>{if(confirm('이 브라우저의 초안을 지우고 공개 자료로 돌아갈까요?')){await local(null);await refresh()}}}>초안 삭제</button></>}</footer>
<dialog ref={dialog} onClose={()=>key("")}><form key={k+stamp} onSubmit={e=>{e.preventDefault();save(new FormData(e.currentTarget))}}>
<button type="button" aria-label="닫기" onClick={()=>dialog.current?.close()}><X/></button><h2>{home?'48기 단체 사진':album?'함께한 순간':'프로필 및 인터뷰'}</h2><p>이 브라우저에만 저장됩니다.</p>
{item?.pic&&<a href={src(k)} download="photo"><img src={src(k)} alt="사진 다운로드"/></a>}
{!people?'사진 제목':'이름'}<input name="name" required={people} maxLength={30} defaultValue={item?.name}/>
{!people?'사진 설명':'한 줄 소개'}<input name="bio" maxLength={100} defaultValue={item?.bio}/>
사진 (최대 15MB)<input type="file" accept="image/jpeg,image/png,image/webp" name="photo" required={!people&&!item}/>
{people&&<fieldset><legend>인터뷰</legend>{Array.from({length:rows},(_,i)=><div key={i}>
<input aria-label={'질문 '+(i+1)} name="question" placeholder={'질문 '+(i+1)} defaultValue={item?.qa?.[i]?.[0]}/>
<textarea aria-label={'답변 '+(i+1)} name="answer" placeholder="답변" rows={4} defaultValue={item?.qa?.[i]?.[1]}/></div>)}
<button type="button" className="add" onClick={()=>count(rows+1)}><Plus size={16}/>질문 추가</button><p>질문과 답변을 모두 비우면 해당 문항이 삭제됩니다.</p></fieldset>}
{item&&<button type="button" disabled={busy} onClick={()=>confirm('저장된 내용을 삭제할까요?')&&save()}>{!people?'삭제':'초기화'}</button>}<button disabled={busy} className="primary">{busy?'저장 중…':'저장하기'}</button>
</form></dialog></main>}

createRoot(document.getElementById('app')!).render(<Page/>)
