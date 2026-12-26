import React from 'react'
import {createRoot} from 'react-dom/client'
import {useState,useEffect} from 'react'
import {Search,Camera,ChevronDown,UserRound} from 'lucide-react'
const korean = new Intl.Collator('ko-KR', {numeric:true})
export default function Page(){
const [data,set]=useState<Record<string,{name:string,bio:string,pic:string,qa?:[string,string][]}>>({}),[view,tab]=useState(0),[expanded,expand]=useState(''),[q,query]=useState('')
const home=view===0,people=view===1,album=view===2
const [error,fail]=useState(false)
const [draft,backup]=useState(null)
useEffect(()=>{
 fetch('./data.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(set).catch(()=>fail(true))
 // Only allow recovery of legacy drafts. They never override published records.
 if(!window.indexedDB)return
 const request=indexedDB.open('ksure48')
 request.onupgradeneeded=()=>request.transaction?.abort()
 request.onsuccess=()=>{
   const db=request.result
   if(db.objectStoreNames.contains('album')){
     const read=db.transaction('album').objectStore('album').get('draft')
     read.onsuccess=()=>backup(read.result)
   }
   db.close()
 }
},[])
function download(){
 const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([JSON.stringify(draft)],{type:'application/json'}));link.download='draft.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000)
}
const registered=Array.from({length:30},(_,i)=>data[String(i)]?.name?.trim()).filter(Boolean).length
const ids=album
 ? Object.keys(data).filter(x=>x.startsWith('p')).sort((a,b)=>Number(b.slice(1))-Number(a.slice(1)))
 : Array.from({length:30},(_,i)=>String(i))
   .filter(x=>[data[x]?.name||'미등록',data[x]?.bio].join(' ').toLowerCase().includes(q.trim().toLowerCase()))
   .sort((a,b)=>{
     const left=data[a]?.name?.trim()||'', right=data[b]?.name?.trim()||''
     return Number(!left)-Number(!right) || korean.compare(left,right) || Number(a)-Number(b)
   })
return <main>
<header><img src="./logo.png" alt="K-SURE 한국무역보험공사"/></header>
<nav>{['홈','동기 소개','사진첩'].map((title,i)=><button key={i} aria-pressed={view===i} className={view===i?'on':''} onClick={()=>tab(i)}>{title}{i===1&&<em>{registered}/30</em>}</button>)}
{people&&<label><Search size={19}/><input placeholder="이름 또는 소개 검색" value={q} onChange={e=>query(e.target.value)}/></label>}</nav>
{error&&<p role="alert">자료를 불러오지 못했습니다. 새로고침해 주세요.</p>}
{home&&<section className="home">
{data.group?.pic?<><img src={data.group.pic} alt={data.group.name||'48기 단체 사진'}/><h1>{data.group.name||'한국무역보험공사 48기'}</h1><p>{data.group.bio}</p></>:
<div className="cover"><Camera size={46} strokeWidth={1.4}/><h1>한국무역보험공사 48기</h1><p>단체 사진 준비 중</p></div>}
</section>}
{people&&<ul>{ids.map(id=>{
const person=data[id],active=expanded===id,name=person?.name||'미등록'
return <li key={id}><button className="person" aria-expanded={active} aria-controls={'panel'+id} onClick={()=>expand(active?'':id)}>
{person?.pic?<img src={person.pic} alt=""/>:<span className="avatar"><UserRound size={23}/></span>}
<strong>{name}</strong><span className="bio">{person?.bio}</span><span className="toggle">인터뷰<ChevronDown size={18}/></span></button>
<section hidden={!active} id={'panel'+id} className="interview">
{person?.qa?.length?person.qa.map(([question,answer],i)=><div key={i}><h3>{question}</h3><p>{answer}</p></div>):<p>아직 등록된 인터뷰가 없습니다.</p>}
</section></li>})}</ul>}
{album&&<article className="photos">{ids.map(id=><a className="card" key={id} href={data[id].pic} target="_blank" rel="noopener noreferrer">
<img loading="lazy" src={data[id].pic} alt={data[id].name||'48기 사진'}/><strong>{data[id].name||'함께한 순간'}</strong><span>{data[id].bio}</span></a>)}</article>}
{!home&&!ids.length&&!error&&<center>{album?'아직 등록된 사진이 없습니다.':'검색 결과가 없습니다.'}</center>}
{draft&&<footer><button onClick={download}>이 브라우저의 이전 초안 다운로드</button></footer>}
</main>}
createRoot(document.getElementById('app')!).render(<Page/>)
