import {z} from 'zod';

export const types=['패키지','단체','인센티브'] as const;
export const stages={requested:'접수',hold:'상담 중',confirmed:'예약 확정',completed:'여행 완료',cancelled:'취소'} as const;
export type Stage=keyof typeof stages;
export const keyPattern=/^[0-9a-f]{32}$/;
export const currency=(n:number)=>new Intl.NumberFormat('ko-KR').format(n)+'원';
export const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date());
export const shortDate=(value:string)=>value?value.slice(5).replace('-','.'):'미정';
export const makeId=()=>crypto.randomUUID().replaceAll('-','');
const date=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(x=>{const d=new Date(x);return Number.isFinite(+d)&&d.toISOString().slice(0,10)===x;});
const str=(max:number)=>z.string().trim().max(max);
export const money=z.number().int().min(0).max(1_000_000_000);
export const itinerarySchema=z.object({
 id:z.string().regex(keyPattern),day:z.number().int().min(1).max(30),region:str(28),transport:str(30),time:str(26),detail:str(400),meal:str(32),hotel:str(48),
});
export const productSchema=z.object({
 id:z.string().regex(keyPattern),category:z.enum(types),name:str(70).min(2),destination:str(42).min(1),
 start:date.or(z.literal('')),end:date.or(z.literal('')),caption:str(84),people:z.number().int().min(0).max(999),escort:str(28),price:money,vehicle:str(55),inclusions:str(120),exclusions:str(100),shopping:str(45),remarks:str(240),
 published:z.boolean(),cost:money,referencePrice:money.optional(), rows:z.array(itinerarySchema).max(30),
}).refine(p=>!p.end||!p.start||p.end>=p.start,'귀국일은 출발일 이후로 입력하세요.');
export type Product=z.infer<typeof productSchema>;
export type Booking={id:string;product:string;name:string;phone:string;people:number;unit_price:number;stage:Stage;paid:number;note:string;created:string};
export type Workspace={company:string;phone:string};
export const counts=(id:string,bookings:Booking[])=>{
 const group=bookings.filter(b=>b.product===id&&b.stage!=='cancelled');
 const confirmed=group.filter(b=>b.stage==='confirmed'||b.stage==='completed');
 return {confirmed:confirmed.reduce((n,b)=>n+b.people,0),pending:group.length-confirmed.length,
  sales:confirmed.reduce((n,b)=>n+b.people*b.unit_price,0),paid:confirmed.reduce((n,b)=>n+b.paid,0)};
};
export const isActive=(p:Product)=>Boolean(p.start&&p.end>=today());
export const newRow=(day=1)=>({id:makeId(),day,region:'',transport:'',time:'',detail:'',meal:'',hotel:''});
export function newProduct():Product {
 return {id:makeId(),category:'패키지',name:'',destination:'',start:today(),end:today(),caption:'',people:20,escort:'',price:0,vehicle:'',inclusions:'',exclusions:'',shopping:'',remarks:'',published:false,cost:0,rows:[newRow()]};
}
