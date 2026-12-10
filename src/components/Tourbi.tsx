import {useCallback,useEffect,useRef,useState,type FormEvent} from 'react';
import {ArrowRight,ArrowUpRight,CalendarDays,FileText,LayoutDashboard,Menu,Package,Plane,Plus,RefreshCw,Search,Settings2,Ticket,UsersRound,Wallet,X} from 'lucide-react';
import {counts,currency,isActive,makeId,newProduct,shortDate,stages,types,type Booking,type Product,type Stage,type Workspace} from '@/lib/tourbi';
import {sampleProducts,sampleBookings} from '@/lib/tourbi-example';
import ProductEditor from './ProductEditor';
import TravelPaper from './TravelPaper';

const nav=[['dashboard','운영 대시보드',LayoutDashboard],['products','상품 관리',Package],['bookings','예약·모객',UsersRound],['settlement','수납·정산',Wallet],['settings','설정',Settings2]] as const;
type Page=typeof nav[number][0]|'edit'|'print';
type Model={workspace:Workspace;products:Product[];bookings:Booking[]};
const sample={workspace:{company:'투어비 예시',phone:''},products:sampleProducts,bookings:sampleBookings};
const headers={'X-Tourbi':'workspace'};
async function save(body:object){
 const response=await fetch('/api/tourbi',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(body)});
 const result=await response.json();
 if(!response.ok)throw new Error(result.error||'저장하지 못했습니다.');
}
const message=(e:unknown)=>e instanceof Error?e.message:'요청을 처리하지 못했습니다.';
const seats=(p:Product)=>p.people?p.people+'명':'미정';

export default function Tourbi({initialProduct,initialView}:{initialProduct:string;initialView:'edit'|'print'}){
 const [model,setModel]=useState<Model>({workspace:{company:'여행사 투어비',phone:''},products:[],bookings:[]}),[loaded,setLoaded]=useState(false);
 const [page,setPage]=useState<Page>('dashboard'),[returnPage,setReturnPage]=useState<Page>('products');
 const [selected,setSelected]=useState<Product|null>(null),[booking,setBooking]=useState<Booking|null>(null);
 const [demo,setDemo]=useState(false),[mobile,setMobile]=useState(false),[busy,setBusy]=useState(false);
 const [error,setError]=useState(''),[notice,setNotice]=useState(''),[query,setQuery]=useState(''),[category,setCategory]=useState('전체');
 const deepLinkOpened=useRef(false);
 const refresh=useCallback(async()=>{
   const r=await fetch('/api/tourbi',{headers,cache:'no-store'});
   if(!r.ok)throw new Error('작업실을 읽을 수 없습니다. Claude에서 투어비를 다시 열어 주세요.');
   setModel(await r.json());setLoaded(true);
 },[]);
 useEffect(()=>{
   const check=()=>{void refresh().catch(e=>setError(message(e)));};
   check();
   window.addEventListener('focus',check);
   return ()=>window.removeEventListener('focus',check);
 },[refresh]);
 useEffect(()=>{
   if(!loaded||!initialProduct||deepLinkOpened.current)return;
   deepLinkOpened.current=true;
   const product=model.products.find(p=>p.id===initialProduct);
   if(product){setSelected(product);setPage(initialView);}
   else setError('저장한 상품을 찾을 수 없습니다.');
 },[initialProduct,initialView,loaded,model.products]);

 const {workspace,products,bookings}=demo?sample:model;
 const upcoming=products.filter(isActive).sort((a,b)=>a.start.localeCompare(b.start));
 const confirmed=bookings.filter(b=>b.stage==='confirmed'||b.stage==='completed');
 const pending=bookings.filter(b=>b.stage==='requested'||b.stage==='hold');
 const sales=confirmed.reduce((sum,b)=>sum+b.people*b.unit_price,0),paid=confirmed.reduce((sum,b)=>sum+b.paid,0);
 const next=upcoming[0],first=next||products[0];
 const filtered=products.filter(p=>(category==='전체'||p.category===category)&&(p.name+' '+p.destination).toLowerCase().includes(query.trim().toLowerCase()));
 function go(next:Page){setPage(next);setMobile(false);setNotice('');setError('');}
 function edit(product?:Product){setDemo(false);setSelected(!demo&&product?product:newProduct());go('edit');}
 function quote(product:Product,from:Page){setReturnPage(from);setSelected(product);go('print');}
 async function operation(action:()=>Promise<void>){
   if(busy)return;
   setBusy(true);setNotice('');setError('');
   try{await action();await refresh();setNotice('저장했습니다.');}
   catch(e){setError(message(e));}
   finally{setBusy(false);}
 }
 async function saveProduct(product:Product){
   setBusy(true);
   try{await save({action:'product',product});await refresh();go('products');setNotice('상품을 저장했습니다.');}
   finally{setBusy(false);}
 }
 function addBooking(){
   const product=products[0];
   if(!product)return;
   setBooking({id:makeId(),name:'',phone:'',product:product.id,people:1,unit_price:product.price,stage:'requested',paid:0,note:'',created:''});
 }
 function submitBooking(e:FormEvent){
   e.preventDefault();
   if(!booking)return;
   void operation(async()=>{await save({action:'booking',booking});setBooking(null);});
 }
 const section=nav.find(([p])=>p===page)?.[1]||(page==='edit'?'상품 편집':'일정·견적서');

 return <div className="app-shell">
  <aside className={'sidebar'+(mobile?' mobile-open':'')}>
   <button className="brand" aria-label="투어비 홈" onClick={()=>go('dashboard')}><span className="brand-icon"><Plane size={24}/></span><span>투어비<small>tour bee</small></span></button>
   <nav aria-label="운영 메뉴">{nav.map(([p,label,Icon])=><button key={p} className={page===p?'active':''} onClick={()=>go(p)}><Icon size={19}/>{label}</button>)}</nav>
   <div className="side-footer"><div className="side-meta"><div className="side-avatar">T</div><div><strong>{workspace.company}</strong><span>{demo?'샘플 작업실':'이 컴퓨터에 저장'}</span></div></div></div>
  </aside>
  <main className="main-area">
   <header className="topbar"><div><button className="mobile-menu icon-button" onClick={()=>setMobile(!mobile)} aria-label="메뉴 열기"><Menu size={22}/></button><strong>{section}</strong></div>
    <div className="top-actions"><button className="ghost" onClick={()=>{setDemo(!demo);go('dashboard');}}>{demo?'내 작업실':'샘플 보기'}</button><button className="primary" onClick={()=>edit()}><Plus size={17}/> 상품 등록</button></div>
   </header>
   <div className="content">
    {error&&<p role="alert" className="alert">{error}</p>}
    {notice&&<p role="status" className="feedback">{notice}</p>}
    {!loaded&&!demo&&!error&&<p role="status" className="feedback">상품을 불러오는 중입니다.</p>}
    {page==='dashboard'&&<>
     <section className="hero"><div className="hero-copy"><div className="hero-kicker">패키지 · 단체 · 인센티브</div><h1>오늘의<br/>여행 운영</h1>
      <div className="hero-actions">{first?<button className="hero-button" onClick={()=>quote(first,'dashboard')}><FileText size={17}/> 1장 견적서 보기 <ArrowUpRight size={16}/></button>:<button className="hero-button" onClick={()=>edit()}><Plus size={17}/> 첫 상품 등록</button>}
       <button className="hero-text" onClick={()=>go('products')}>상품 목록 <ArrowRight size={17}/></button></div>
     </div>{next&&<button className="departure-ticket" onClick={()=>quote(next,'dashboard')}><span><small>다음 출발</small><strong>{next.destination}</strong><span>{shortDate(next.start)} 출발</span></span><ArrowUpRight size={19}/></button>}</section>
     <section aria-label="운영 지표" className="metrics">
      {([
       ['출발 예정 상품',upcoming.length+'개','products',Package],
       ['신규·상담 예약',pending.length+'건','bookings',Ticket],
       ['확정 모객',confirmed.reduce((sum,b)=>sum+b.people,0)+'명','bookings',UsersRound],
       ['받을 잔금',currency(sales-paid),'settlement',Wallet],
      ] as const).map(([label,value,target,Icon])=><button className="metric" key={label} onClick={()=>go(target)}><span className="metric-label"><Icon size={16}/>{label}</span><strong>{value}</strong></button>)}
     </section>
     <div className="dashboard-grid">
      <section className="panel product-panel"><div className="section-head"><div><h2>상품별 모객</h2><p>상품을 선택해 일정·견적서를 엽니다.</p></div><button className="ghost" onClick={()=>go('products')}>전체 상품</button></div>
       {products.length?products.slice(0,6).map((p,i)=>{
         const count=counts(p.id,bookings),progress=p.people?Math.min(100,(count.confirmed/p.people)*100):0;
         return <button className="progress-row" key={p.id} onClick={()=>quote(p,'dashboard')}><span className={'place-icon '+['japan','ocean','amber'][i%3]}><Plane size={20}/></span><span className="progress-main"><strong>{p.name}</strong><small>{p.category} · {p.start?shortDate(p.start)+' 출발':'출발일 미정'}</small><span className="bar"><span style={{width:progress+'%'}}/></span></span><span className="progress-right"><strong>{count.confirmed} / {seats(p)}</strong></span></button>;
       }):<div className="empty"><span><FileText size={23}/></span><strong>Claude에 일정표를 첨부하고 “투어비에 상품으로 저장해 줘”라고 입력하세요.</strong><button className="secondary" onClick={()=>void operation(refresh)}><RefreshCw size={16}/> 가져온 상품 확인</button></div>}
      </section>
      <section className="panel departure-panel"><div className="section-head"><h2>다가오는 출발</h2><CalendarDays size={20}/></div>
       {upcoming.length?upcoming.slice(0,4).map(p=><div className="departure-row" key={p.id}><span className="date-block"><small>{Number(p.start.slice(5,7))}월</small><strong>{p.start.slice(8)}</strong></span><div><strong>{p.destination}</strong><small>{p.name}</small></div></div>):<div className="empty">출발 예정 상품이 없습니다.</div>}
      </section>
     </div>
    </>}
    {page==='products'&&<section className="panel">
     <div className="section-head"><div><h2>상품 관리</h2><p>{products.length}개 상품</p></div><button className="secondary" onClick={()=>void operation(refresh)}><RefreshCw size={16}/> 새로고침</button></div>
     <div className="filters"><label className="search"><Search size={18}/><input aria-label="상품 검색" value={query} onChange={e=>setQuery(e.target.value)} placeholder="상품명 또는 목적지"/></label><label className="filter-select"><select aria-label="상품 유형" value={category} onChange={e=>setCategory(e.target.value)}>{['전체',...types].map(t=><option key={t}>{t}</option>)}</select></label></div>
     {filtered.length?<div className="product-cards">{filtered.map(p=><article className="product-card" key={p.id}>
      <div className="product-card-top"><span className="place-icon ocean"><Plane size={19}/></span><span className="tag tone-gray">{p.category}</span></div><h3>{p.name}</h3><p>{p.start||'출발일 미정'} ~ {p.end||'귀국일 미정'}</p>
      <div className="card-numbers"><strong>{p.price?currency(p.price)+' / 1인':'판매가 미정'}</strong></div>
      <div className="row-actions"><button className="secondary" onClick={()=>quote(p,'products')}><FileText size={16}/> 1장 견적서</button>{!demo&&<button className="ghost" onClick={()=>edit(p)}>편집</button>}</div>
     </article>)}</div>:<div className="empty">표시할 상품이 없습니다.</div>}
    </section>}
    {page==='edit'&&selected&&<ProductEditor key={selected.id} product={selected} saving={busy} onSave={saveProduct} onPrint={p=>quote(p,'edit')}/>}
    {page==='print'&&selected&&<><button className="ghost back-button" onClick={()=>go(returnPage)}>작업 화면으로 돌아가기</button><TravelPaper key={selected.id} product={selected} company={workspace.company}/></>}
    {page==='bookings'&&<section className="panel">
     <div className="section-head"><div><h2>예약·모객</h2><p>접수한 예약과 수납 내역을 관리합니다.</p></div><button className="primary" disabled={demo||!products.length} onClick={addBooking}><Plus size={17}/> 예약 등록</button></div>
     {bookings.length?<div className="table-scroll"><table className="data-table"><thead><tr><th>예약자</th><th>상품</th><th>인원</th><th>예약 금액</th><th>상태</th><th>작업</th></tr></thead><tbody>{bookings.map(b=><tr key={b.id}><td><strong>{b.name}</strong></td><td>{products.find(p=>p.id===b.product)?.name}</td><td>{b.people}명</td><td>{currency(b.people*b.unit_price)}</td><td><span className="tag tone-blue">{stages[b.stage]}</span></td><td>{!demo&&<button className="ghost" onClick={()=>setBooking({...b})}>상세</button>}</td></tr>)}</tbody></table></div>:<div className="empty">등록된 예약이 없습니다.</div>}
    </section>}
    {page==='settlement'&&<section className="panel">
     <div className="section-head"><h2>수납·정산</h2></div><div className="finance-cards"><div>확정 매출<strong>{currency(sales)}</strong></div><div>입금 합계<strong>{currency(paid)}</strong></div><div>미수금<strong>{currency(sales-paid)}</strong></div></div>
     <div className="table-scroll"><table className="data-table"><thead><tr><th>상품</th><th>확정 매출</th><th>입금액</th><th>받을 잔금</th><th>총 원가</th><th>예상 손익</th></tr></thead><tbody>{products.map(p=>{
       const c=counts(p.id,bookings);
       return <tr key={p.id}><td><strong>{p.name}</strong></td><td>{currency(c.sales)}</td><td>{currency(c.paid)}</td><td>{currency(c.sales-c.paid)}</td><td>{p.cost?currency(p.cost):'미입력'}</td><td>{p.cost?currency(c.sales-p.cost):'—'}</td></tr>;
     })}</tbody></table></div>
    </section>}
    {page==='settings'&&<section className="panel"><div className="section-head"><div><h2>여행사 설정</h2><p>견적서에 사용하는 여행사 이름을 바꿉니다.</p></div></div>
     <form key={workspace.company} onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);void operation(()=>save({action:'profile',profile:{company:f.get('company'),phone:f.get('phone')}}));}}>
      <div className="field-grid"><label>상호명<input name="company" required maxLength={70} defaultValue={workspace.company}/></label><label>연락처<input name="phone" maxLength={35} defaultValue={workspace.phone}/></label></div><button className="primary settings-save" disabled={demo||busy}>저장</button>
     </form>
    </section>}
   </div>
  </main>
  {booking&&<div className="modal-backdrop"><form className="modal panel" onSubmit={submitBooking} aria-label="예약 상세">
   <div className="section-head"><h2>{booking.created?'예약 편집':'예약 등록'}</h2><button type="button" className="icon-button" aria-label="닫기" onClick={()=>setBooking(null)}><X size={20}/></button></div>
   {error&&<p role="alert" className="alert">{error}</p>}
   <label>상품<select value={booking.product} disabled={!!booking.created} onChange={e=>setBooking({...booking,product:e.target.value,unit_price:products.find(p=>p.id===e.target.value)?.price||0})}>{products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
   <label>예약자<input required maxLength={55} value={booking.name} onChange={e=>setBooking({...booking,name:e.target.value})}/></label>
   <label>연락처<input type="tel" maxLength={28} value={booking.phone} onChange={e=>setBooking({...booking,phone:e.target.value})}/></label>
   <label>인원<input type="number" min="1" max="999" value={booking.people} onChange={e=>setBooking({...booking,people:Number(e.target.value)})}/></label>
   <label>1인 요금 (원)<input type="number" min="0" value={booking.unit_price} onChange={e=>setBooking({...booking,unit_price:Number(e.target.value)})}/></label>
   <label>상태<select value={booking.stage} onChange={e=>setBooking({...booking,stage:e.target.value as Stage})}>{Object.entries(stages).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
   <label>누적 입금액 (원)<input type="number" min="0" max={booking.people*booking.unit_price} value={booking.paid} onChange={e=>setBooking({...booking,paid:Number(e.target.value)})}/></label>
   <label>운영 메모<textarea rows={3} maxLength={600} value={booking.note} onChange={e=>setBooking({...booking,note:e.target.value})}/></label><button className="primary" disabled={busy}>예약 저장</button>
  </form></div>}
 </div>;
}
