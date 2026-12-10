import {createHash,randomUUID} from 'node:crypto';
import {mkdirSync,readFileSync,renameSync,rmSync,writeFileSync} from 'node:fs';
import {homedir} from 'node:os';
import {join,resolve} from 'node:path';
import {z} from 'zod';
import {counts,keyPattern,money,productSchema,stages,today,types,type Booking,type Product,type Workspace} from '../src/lib/tourbi';

const id=z.string().regex(keyPattern);
const clean=(max:number)=>z.string().trim().max(max);
const stage=z.enum(['requested','hold','confirmed','completed','cancelled']);
const profileInput=z.object({company:clean(70).min(1),phone:clean(35)});
const bookingInput=z.object({
 id, product:id, name:clean(55).min(1), phone:clean(28),
 people:z.number().int().min(1).max(999),unit_price:money,
 stage,paid:z.number().int().min(0).max(999_000_000_000),note:clean(600),
});
export const mutation=z.discriminatedUnion('action',[
 z.object({action:z.literal('product'),product:productSchema}),
 z.object({action:z.literal('profile'),profile:profileInput}),
 z.object({action:z.literal('booking'),booking:bookingInput}),
]);
const dataSchema=z.object({
 products:z.array(productSchema),bookings:z.array(bookingInput.extend({created:z.string()})),
 workspace:profileInput,
});
const extractedRow=z.object({
 day:z.number().int().min(1).max(30).describe('1부터 시작하는 여행 일차'),
 region:clean(28).optional(),transport:clean(30).optional().describe('항공편명, 버스·차량'),
 time:clean(26).optional().describe('출발·도착 시각, 필요한 경우 현지시각·익일 표기'),
 detail:clean(400).optional(),meal:clean(32).optional(),hotel:clean(48).optional(),
});
export const extractedProduct=z.object({
 name:clean(70).min(2).describe('문서의 상품명. 없으면 확인 가능한 목적지와 일정에 근거해 작성'),
 destination:clean(42).optional(),category:z.enum(types).optional(),
 start:clean(10).optional().describe('원문에서 확인한 출발일 YYYY-MM-DD'),
 end:clean(10).optional().describe('원문에서 확인한 귀국일 YYYY-MM-DD'),
 people:z.number().int().min(1).max(999).optional().describe('원문에서 확인한 여행 고객 총 인원'),
 price:money.optional().describe('원문에 명시된 1인 고객 판매가 원화 정수'),
 referencePrice:money.optional().describe('입금가·공급가·참고가로 표시된 1인 원화 가격'),
 cost:money.optional().describe('확인된 총 원가 원화 정수'),
 caption:clean(84).optional(),escort:clean(28).optional(),vehicle:clean(55).optional(),
 inclusions:clean(120).optional(),exclusions:clean(100).optional(),shopping:clean(45).optional(),remarks:clean(240).optional(),
 rows:z.array(extractedRow).max(30).optional(),
});
export type ExtractedProduct=z.infer<typeof extractedProduct>;

type State={workspace:Workspace;products:Product[];bookings:Booking[]};
const hash=(value:string)=>createHash('sha256').update(value).digest('hex').slice(0,32);

export class InputError extends Error {}

export function dataDirectory(){
 if(process.env.TOURBI_DATA_DIR)return resolve(process.env.TOURBI_DATA_DIR);
 if(process.platform==='win32')return join(process.env.LOCALAPPDATA||join(homedir(),'AppData','Local'),'Tourbi');
 if(process.platform==='darwin')return join(homedir(),'Library','Application Support','Tourbi');
 return join(process.env.XDG_DATA_HOME||join(homedir(),'.local','share'),'tourbi');
}

export function openStore(directory=dataDirectory()){
 mkdirSync(directory,{recursive:true,mode:0o700});
 const path=join(directory,'workspace.json'),lockPath=join(directory,'workspace.lock');
 function read():State{
   try{return dataSchema.parse(JSON.parse(readFileSync(path,'utf8')));}
   catch(error){
     if((error as NodeJS.ErrnoException).code==='ENOENT')return {workspace:{company:'여행사 투어비',phone:''},products:[],bookings:[]};
     throw new InputError('저장된 작업실 파일을 읽을 수 없습니다. 기존 파일을 보존했습니다.');
   }
 }
 function mutate<T>(edit:(state:State)=>T):T{
   try{writeFileSync(lockPath,String(process.pid),{flag:'wx',mode:0o600});}
   catch(error){
     if((error as NodeJS.ErrnoException).code!=='EEXIST')throw error;
     throw new InputError('다른 창에서 작업실을 저장 중입니다. 잠시 후 다시 시도하세요.');
   }
   const temp=join(directory,randomUUID()+'.tmp');
   try{
     const state=read(),result=edit(state);
     writeFileSync(temp,JSON.stringify(state,null,2),{mode:0o600,flag:'wx'});
     renameSync(temp,path);
     return result;
   }finally{
     rmSync(temp,{force:true});
     rmSync(lockPath,{force:true});
   }
 }
 function update(value:z.infer<typeof mutation>){
   return mutate(state=>{
     if(value.action==='profile'){state.workspace=value.profile;return;}
     if(value.action==='product'){
       const product={...value.product,published:false};
       const occupied=counts(product.id,state.bookings).confirmed;
       if(occupied>product.people)throw new InputError('모집 정원이 이미 확정된 인원보다 작습니다.');
       state.products=[product,...state.products.filter(p=>p.id!==product.id)];
       return;
     }
     const b=value.booking,p=state.products.find(p=>p.id===b.product);
     if(!p)throw new InputError('예약할 상품을 확인하세요.');
     if(b.paid>b.people*b.unit_price)throw new InputError('입금액이 예약 합계를 초과했습니다.');
     const previous=state.bookings.find(item=>item.id===b.id);
     if(previous&&previous.product!==b.product)throw new InputError('이미 저장된 예약의 상품은 바꿀 수 없습니다.');
     const other=state.bookings.filter(item=>item.id!==b.id);
     const occupied=counts(p.id,other).confirmed+b.people;
     if((b.stage==='confirmed'||b.stage==='completed')&&p.people&&occupied>p.people)throw new InputError('확정 인원이 상품 모집 정원을 초과했습니다.');
     state.bookings=[{...b,created:previous?.created||new Date().toISOString()},...other];
   });
 }
 function saveExtracted(input:ExtractedProduct){
   const values={
     name:input.name, destination:input.destination||'미정',category:input.category||'패키지' as const,
     start:input.start||'',end:input.end||'',people:input.people??0,price:input.price??0,cost:input.cost??0,
     referencePrice:input.referencePrice,caption:input.caption||'',escort:input.escort||'',vehicle:input.vehicle||'',
     inclusions:input.inclusions||'',exclusions:input.exclusions||'',shopping:input.shopping||'',remarks:input.remarks||'',
     published:false,
     rows:(input.rows||[]).map(r=>({day:r.day,region:r.region||'',transport:r.transport||'',time:r.time||'',detail:r.detail||'',meal:r.meal||'',hotel:r.hotel||''})).sort((a,b)=>a.day-b.day),
   };
   const id=hash(JSON.stringify(values));
   const parsed=productSchema.safeParse({...values,id,rows:values.rows.map((r,i)=>({...r,id:hash(id+':'+i)}))});
   if(!parsed.success)throw new InputError('날짜와 상품 항목을 확인하세요. '+(parsed.error.issues[0]?.path.join('.')||parsed.error.issues[0]?.message||''));
   return mutate(state=>{
     const previous=state.products.find(p=>p.id===id);
     if(previous)return {product:previous,created:false};
     state.products.unshift(parsed.data);
     return {product:parsed.data,created:true};
   });
 }
 return {read,update,saveExtracted};
}
