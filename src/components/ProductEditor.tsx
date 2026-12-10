'use client';
import {FileText,Plus,Trash2} from 'lucide-react';
import {useState,type FormEvent} from 'react';
import {newRow,productSchema,types,type Product} from '@/lib/tourbi';

const fields=[
 ['caption','상품 한 줄 설명',84,'예: 노쇼핑 · 대한항공 · 20명 단독'],
 ['escort','인솔자 표기',28,'예: 인솔자 1명'],
 ['vehicle','차량',55,'예: 단독 전용버스 1대'],
 ['inclusions','포함사항',120,'예: 왕복항공, 숙박, 관광지 입장료'],
 ['exclusions','불포함',100,'예: 개인경비, 싱글차지'],
 ['shopping','쇼핑·선택관광',45,'예: 노쇼핑 · 선택관광 없음'],
 ['remarks','비고',240,'예: 항공편 및 이용 조건'],
] as const;
export default function ProductEditor({product,onSave,onPrint,saving}:{product:Product;onSave:(p:Product)=>Promise<void>;onPrint:(p:Product)=>void;saving:boolean}){
 const [p,update]=useState(product);
 const [error,setError]=useState('');
 const set=<K extends keyof Product,>(key:K,value:Product[K])=>update(s=>({...s,[key]:value}));
 function fillDates(){
   const start=Date.parse(p.start),end=Date.parse(p.end);
   const days=(end-start)/86400000+1;
   if(!Number.isFinite(days)||days<1||days>30){
     setError('출발일과 귀국일을 입력해 주세요. 자동으로 추가할 수 있는 기간은 30일입니다.');
     return;
   }
   const rows=[...p.rows];
   const filled=new Set(rows.map(r=>r.day));
   for(let day=1;day<=days;day++){
     if(!filled.has(day)&&rows.length<30)rows.push({...newRow(day),region:p.destination});
   }
   set('rows',rows.sort((a,b)=>a.day-b.day));
   setError('');
 }
 function validated(){
   const result=productSchema.safeParse(p);
   if(result.success){setError('');return result.data;}
   const issue=result.error.issues[0];
   setError(issue.path[0]==='name'?'상품명을 두 글자 이상 입력하세요.':issue.path[0]==='destination'?'목적지를 입력하세요.':issue.path[0]==='start'||issue.path[0]==='end'?'출발일과 귀국일을 확인하세요.':issue.message);
 }
 async function submit(e:FormEvent){
   e.preventDefault();const data=validated();if(!data)return;
   try{await onSave(data);}catch(err){setError(err instanceof Error?err.message:'상품을 저장하지 못했습니다.');}
 }
 return <form className="editor-form" onSubmit={submit}>
   <div className="section-head"><div><h2>{p.name?'상품 편집':'새 상품 등록'}</h2><p>입력한 상품 정보와 일정을 1장 견적서에 사용합니다.</p></div><div className="row-actions"><button type="button" className="secondary" onClick={()=>{const v=validated();if(v)onPrint(v);}}><FileText size={17}/> 1장 미리보기</button><button className="primary" disabled={saving}>{saving?'저장 중':'상품 저장'}</button></div></div>
   {error&&<p role="alert" className="alert">{error}</p>}
   <section className="panel form-panel"><h3>상품 정보</h3><div className="field-grid">
    <label>상품명<input value={p.name} maxLength={70} required onChange={e=>set('name',e.target.value)} placeholder="예: 오사카·교토 3박 4일"/></label>
    <label>상품 유형<select value={p.category} onChange={e=>set('category',e.target.value as Product['category'])}>{types.map(t=><option key={t}>{t}</option>)}</select></label>
    <label>목적지<input value={p.destination} maxLength={42} required onChange={e=>set('destination',e.target.value)} placeholder="예: 오사카·교토"/></label>
    <label>출발일<input type="date" value={p.start} onChange={e=>set('start',e.target.value)}/></label>
    <label>귀국일<input type="date" value={p.end} onChange={e=>set('end',e.target.value)}/></label>
    <label>모집 정원<input type="number" min="0" max="999" value={p.people} onChange={e=>set('people',Number(e.target.value))}/></label>
    <label>1인 판매가 (원)<input type="number" min="0" value={p.price} onChange={e=>set('price',Number(e.target.value))}/></label>
    <label>총 원가 (원) <span className="field-note">운영자 전용</span><input type="number" min="0" value={p.cost} onChange={e=>set('cost',Number(e.target.value))}/></label>
    <label>입금가 (원본·운영자 전용)<input type="number" min="0" value={p.referencePrice??0} onChange={e=>set('referencePrice',Number(e.target.value))}/></label>
   </div></section>
   <section className="panel form-panel"><h3>견적서 상단 정보</h3><div className="field-grid">
   {fields.map(([key,label,maxLength,placeholder])=><label key={key} className={key==='remarks'?'field-wide':''}>{label}{key==='remarks'?<textarea rows={3} value={p[key]} maxLength={maxLength} placeholder={placeholder} onChange={e=>set(key,e.target.value)}/>:<input value={p[key]} maxLength={maxLength} placeholder={placeholder} onChange={e=>set(key,e.target.value)}/>}</label>)}</div></section>
   <section className="panel form-panel itinerary-editor"><div className="section-head"><h3>날짜별 일정</h3><div className="row-actions"><button className="ghost" type="button" onClick={fillDates}>여행일수만큼 추가</button><button className="secondary" type="button" onClick={()=>set('rows',[...p.rows,newRow(Math.min(30,Math.max(0,...p.rows.map(r=>r.day))+1))])} disabled={p.rows.length>=30}><Plus size={16}/> 일정 추가</button></div></div>
   {p.rows.map((r,i)=><div className="itinerary-edit-row" key={r.id}><div className="day-form-head"><strong>{i+1}번째 일정</strong><button type="button" title="일정 삭제" aria-label={i+1+'번째 일정 삭제'} className="icon-button" onClick={()=>set('rows',p.rows.filter(x=>x.id!==r.id))}><Trash2 size={16}/></button></div>
     <div className="field-grid">{([['day','일차',0],['region','지역',28],['transport','교통편',30],['time','시간',26],['meal','식사',32],['hotel','숙소',48],['detail','세부 일정',400]] as const).map(([key,label,max])=><label key={key} className={key==='detail'?'field-wide':''}>{label}
      {key==='detail'?<textarea maxLength={max} rows={2} value={r.detail} onChange={e=>set('rows',p.rows.map(x=>x.id===r.id?{...x,detail:e.target.value}:x))}/>:<input type={key==='day'?'number':'text'} min={key==='day'?1:undefined} max={key==='day'?30:undefined} maxLength={max||undefined} placeholder={key==='transport'?'편명·전용차량 등':key==='time'?'출발·도착 시각':undefined} value={r[key]} onChange={e=>set('rows',p.rows.map(x=>x.id===r.id?{...x,[key]:key==='day'?Number(e.target.value):e.target.value}:x))}/>}
     </label>)}</div>
   </div>)}</section>
   <div className="row-actions bottom-actions"><button className="primary" disabled={saving}>{saving?'저장 중':'상품 저장'}</button></div>
 </form>;
}
