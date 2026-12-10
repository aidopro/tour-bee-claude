import {today,type Product,type Booking,type Workspace} from './tourbi';
const date=(days:number)=>new Date(Date.parse(today()+'T00:00:00Z')+days*86400000).toISOString().slice(0,10);
const key=(n:number)=>String(n).padStart(32,'0');
const examples=[
 ['다낭·호이안 3박 5일','다낭','패키지',12,24,899000,14500000],
 ['오사카·교토 단독 3일','오사카','단체',19,28,1060000,18700000],
 ['방콕 기업 인센티브 5일','방콕','인센티브',26,36,1390000,33200000],
 ['삿포로 설경 4일','삿포로','패키지',38,20,1280000,17300000],
] as const;
const durations=[5,3,5,4];
const stops=['다낭 시내 및 호이안 구시가지','교토 기요미즈데라 및 기온','방콕 왕궁과 짜오프라야강','오타루 운하와 시내 산책'];
export const sampleProducts:Product[]=examples.map(([name,destination,category,days,people,price,cost],i)=>{
 const duration=durations[i];
 const arrival={id:key(10+i),day:1,region:'부산 / '+destination,transport:'국내 버스 / 항공: 추후 입력',time:'추후 입력',detail:'국내이동: 집결지에서 김해국제공항으로 이동\n출발·도착 항공편과 시간 추후 입력\n현지 도착 후 가이드 미팅 및 호텔 체크인',meal:'석: 현지식',hotel:'시내 4성급 호텔 또는 동급'};
 const tour={id:key(20+i),day:2,region:destination,transport:'전용차량',time:'전일',detail:'조식 후 '+stops[i]+' 방문\n중식 후 관광, 석식 후 호텔로 이동',meal:'조: 호텔식\n중·석: 현지식',hotel:'동일 호텔'};
 const program={id:key(30+i),day:3,region:destination,transport:'전용차량',time:'전일',detail:category==='인센티브'?'팀 프로그램과 현지 체험\n공식 만찬 진행':'지역 문화 체험 및 자유 일정\n저녁 식사 후 휴식',meal:'조: 호텔식\n중·석: 현지식',hotel:'동일 호텔'};
 const overnight=i===0;
 const returnFlight={id:key(40+i),day:overnight?4:duration,region:destination+(overnight?'':' / 부산'),transport:'전용차량 / 항공: 추후 입력',time:'추후 입력',detail:'호텔 체크아웃 후 시내 관광\n현지 공항으로 이동'+(overnight?' 및 귀국편 출발':' 후 귀국, 공항 도착 후 해산'),meal:'조: 호텔식',hotel:''};
 const landing={id:key(60+i),day:5,region:'부산',transport:'항공: 추후 입력',time:'추후 입력',detail:'김해국제공항 도착 후 해산',meal:'—',hotel:''};
 return {
   id:key(i+1),name,destination,category,start:date(days),end:date(days+duration-1),people,price,cost,published:true,
   caption:'왕복 항공 · 전용 차량 · 한국어 가이드',escort:'인솔자 1명',vehicle:'단독 전용버스',inclusions:'왕복항공, 숙박, 전용차량, 일정상 식사, 여행자보험',
   exclusions:'개인경비, 독실 추가 요금',shopping:'노쇼핑 · 선택관광 없음',remarks:'항공편과 호텔은 최종 확정 시 안내합니다.',
   rows:[arrival,tour,...(duration>3?[program]:[]),...(i===2?[{...program,id:key(70+i),day:4,detail:'호텔 조식 후 현지 기업 방문과 자유 일정'}]:[]),returnFlight,...(overnight?[landing]:[])],
 };
});
export const sampleBookings:Booking[]=[
  {id:key(51),product:key(1),name:'샘플 단체 A',people:16,unit_price:899000,stage:'confirmed',paid:9600000},
  {id:key(52),product:key(2),name:'샘플 단체 B',people:20,unit_price:1060000,stage:'confirmed',paid:14600000},
  {id:key(53),product:key(3),name:'샘플 기업 연수',people:24,unit_price:1390000,stage:'confirmed',paid:23800000},
  {id:key(54),product:key(1),name:'샘플 고객 C',people:4,unit_price:899000,stage:'requested',paid:0},
  {id:key(55),product:key(4),name:'샘플 고객 D',people:2,unit_price:1280000,stage:'hold',paid:0},
].map((b,i)=>({...b,stage:b.stage as Booking['stage'],phone:'',note:'',created:date(-i)+'T06:00:00Z'}));
export const sampleWorkspace:Workspace={company:'여행사 투어비',phone:''};
