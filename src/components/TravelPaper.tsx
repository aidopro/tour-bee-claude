'use client';
import {useRef,useState,type CSSProperties} from 'react';
import {Printer} from 'lucide-react';
import {currency,type Product} from '@/lib/tourbi';

export default function TravelPaper({product:p,company}:{product:Product;company:string}){
 const [people,setPeople]=useState(p.people);
 const usesReference=!p.price&&Boolean(p.referencePrice);
 const unitPrice=p.price||(usesReference?p.referencePrice??0:0);
 const paper=useRef<HTMLDivElement>(null);
 function print(){
   const el=paper.current;
   if(!el)return;
   const scale=Math.min(1,Math.floor(1000*1010/el.scrollHeight)/1000);
   el.style.setProperty('--paper-scale',String(scale));
   window.print();
 }
 const dateFor=(n:number)=>{
   if(!p.start)return '';
   const d=new Date(p.start+'T00:00:00Z');
   if(!Number.isFinite(+d))return '';
   d.setUTCDate(d.getUTCDate()+n-1);
   return (d.getUTCMonth()+1)+'/'+d.getUTCDate();
 };
 const rows=[...p.rows].sort((a,b)=>a.day-b.day);
 return <section className="print-workspace">
   <div className="section-head print-controls"><div><h2>{usesReference?'운영자용 일정·견적서':'고객용 일정·견적서'}</h2><p>인원만 바꿔 같은 상품의 단체 견적을 만들 수 있습니다.</p></div>
     <div className="row-actions"><label className="inline-label">견적 인원<input type="number" min="0" max="999" value={people} onChange={e=>setPeople(Math.min(999,Math.max(0,Number(e.target.value)||0)))}/></label>
       <button className="primary" onClick={print}><Printer size={18}/> PDF 저장·인쇄</button></div>
   </div>
   <div className="paper-scroll"><div ref={paper} className="document-paper" style={{'--paper-scale':1} as CSSProperties}>
     <header className="paper-header"><div>{company||'투어비'}{usesReference?' · 운영자용':''}</div><h1>[견적서] {p.name||'상품명 미입력'}</h1>{p.caption&&<p>{p.caption}</p>}</header>
     <table className="paper-details"><colgroup><col style={{width:'13%'}}/><col style={{width:'37%'}}/><col style={{width:'13%'}}/><col/></colgroup><tbody>
       <tr><th scope="row">출발일</th><td>{p.start||'미정'} ~ {p.end||'미정'}</td><th scope="row">인원</th><td>{people?'고객 '+people+'명':'인원 미정'}{p.escort?' + '+p.escort:''}</td></tr>
       <tr><th scope="row">{usesReference?'입금가':'상품가'}</th><td><strong>{unitPrice?'1인 '+currency(unitPrice)+(people?' / 총 '+currency(unitPrice*people):''):'미정'}</strong></td><th scope="row">차량</th><td>{p.vehicle||'추후 안내'}</td></tr>
       <tr><th scope="row">포함사항</th><td colSpan={3}>{p.inclusions||'별도 안내'}</td></tr>
       <tr><th scope="row">불포함</th><td colSpan={3}>{p.exclusions||'별도 안내'}</td></tr>
       <tr><th scope="row">쇼핑</th><td colSpan={3}>{p.shopping||'별도 안내'}</td></tr>
       <tr><th scope="row">비고</th><td colSpan={3}>{p.remarks||'—'}</td></tr>
     </tbody></table>
     <table className="paper-itinerary">
       <colgroup>{[10,11,13,10,43,13].map((w,i)=><col key={i} style={{width:w+'%'}}/>)}</colgroup>
       <thead><tr>{['일자','지역','교통편','시간','세부 일정','식사'].map(h=><th scope="col" key={h}>{h}</th>)}</tr></thead>
       <tbody>{rows.flatMap(r=>[
         <tr key={r.id}><th scope="row">{r.day}일차<br/>{dateFor(r.day)}</th><td>{r.region||'—'}</td><td>{r.transport||'—'}</td><td>{r.time||'—'}</td><td className="paper-text">{r.detail||'세부 일정 추후 안내'}</td><td>{r.meal||'—'}</td></tr>,
         ...(r.hotel?[<tr className="hotel-row" key={r.id+'-hotel'}><td colSpan={4}></td><td colSpan={2}>HOTEL · {r.hotel}</td></tr>]:[]),
       ])}</tbody>
     </table>
     <footer>※ 일정은 항공 및 현지 사정에 따라 변경될 수 있습니다.</footer>
   </div></div>
 </section>;
}
