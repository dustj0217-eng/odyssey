import {genreFactor} from './planning';
import type {GameState,StoryEvent} from './types';
import {bill,payBills,send,clamp} from './voyage';
import {reserve} from './campaign';
export const PRICES=[0,4900,7900,9900,14900,19900,24900,29900];
export const DISCOUNTS=[0,10,15,20];
export type Economy={safeRoute:boolean;freelanceAccount:'personal'|'company';incidentSeen:string[];incidentCurrent:string|null;lastWeek:number;monthCompany:number;monthPersonal:number;monthIncome:number;living:'normal'|'saving'|'tight';marketUntil:number;marketFactor:number;outsourceUntil:number;outsourceFactor:number;settlementUntil:number;releaseBlockedUntil:number;officeIncrease:number;wageIncrease:number;wageAccrued:number;insuranceAccrued:number;homeIncrease:number;taxReserve:number;retirementReserve:number;receipts:{amount:number;due:number;title:string;tax?:number}[];lastCosts:Record<string,number>;poseidonSeen:string[];poseidonCurrent:string|null;lastMaintenance:number;lastSale:number;saleIndex:number;mythRevealed:boolean;actionTurns:Record<string,number>;lastActionChoice:number;recentScenes:Record<string,number>;lastCareer:number;freelanceLast:number};
export function freshEconomy():Economy{return {safeRoute:false,freelanceAccount:'personal',incidentSeen:[],incidentCurrent:null,lastWeek:-1,monthCompany:0,monthPersonal:0,monthIncome:0,living:'normal',marketUntil:0,marketFactor:1,outsourceUntil:0,outsourceFactor:1,settlementUntil:0,releaseBlockedUntil:0,officeIncrease:0,wageIncrease:0,wageAccrued:0,insuranceAccrued:0,homeIncrease:0,taxReserve:0,retirementReserve:0,receipts:[],lastCosts:{},poseidonSeen:[],poseidonCurrent:null,lastMaintenance:-99,lastSale:-99,saleIndex:0,mythRevealed:false,actionTurns:{},lastActionChoice:-99,recentScenes:{},lastCareer:-1,freelanceLast:-99};}
const rnd=(a:number,b:number)=>Math.floor(Math.random()*(b-a+1))+a;
export function livingBudget(s:GameState){const e=s.economy;return (e.living==='normal'?150:e.living==='saving'?123:104)+e.homeIncrease;}
export function companyBudget(s:GameState){return s.phase!=='voyage'?0:(s.companyState.team.some(t=>t.active)?345+s.economy.wageIncrease:s.campaign.downsized?75:80)+s.economy.officeIncrease;}
function charge(s:GameState,label:string,owner:'company'|'personal',amount:number){if(amount<=0)return;bill(s,label,owner,amount);if(owner==='company')s.economy.monthCompany+=amount;else s.economy.monthPersonal+=amount;}
export function settlePayroll(s:GameState){const e=s.economy;charge(s,'도윤 · 급여','company',e.wageAccrued);charge(s,'사업주 부담 보험료','company',e.insuranceAccrued);e.wageAccrued=0;e.insuranceAccrued=0;}
export function freelanceFactor(s:GameState){const e=s.economy;return s.history.turns<e.outsourceUntil?e.outsourceFactor:1;}
export function marketFactor(s:GameState){return s.history.turns<s.economy.marketUntil?s.economy.marketFactor:1;}
// Prices in won; all cash and bills are in integer 만원. Round once per sales batch.
export function fairPrice(g:GameState['project']){return Math.max(4900,Math.min(24900,Math.round((3500+g.content*110+g.fun*60+g.expression*45+g.quality*45)/100)*100));}
export function priceDemand(price:number,fair:number){return price===0?2.5:Math.max(.08,Math.min(2.2,Math.pow(Math.max(.3,price/fair),-1.55)));}
export function salesBatch(s:GameState,g:GameState['catalogue'][number],base:number,discount:number){const price=g.price??9900,actual=Math.round(price*(1-discount/100));const units=Math.max(0,Math.round(base*priceDemand(actual,g.fairPrice??9900)*marketFactor(s)*genreFactor(s,g.genre??"")*(discount?1+discount/100*.45:1)));const refund=price===0?0:Math.min(units,Math.round(units*Math.min(.32,.045+(g.bugs??0)/500+Math.max(0,actual/(g.fairPrice??9900)-1)*.085)));const grossWon=units*actual;const netWon=Math.round((units-refund)*actual*.70*(1-(g.royalty??0)));const net=Math.round(netWon/10000);const tax=Math.round(net*.08);g.grossWon=(g.grossWon??0)+grossWon;g.refunds=(g.refunds??0)+refund;g.netRevenue=(g.netRevenue??0)+net;g.totalSales=(g.totalSales??0)+units;(g.salesHistory??=[]).push({turn:s.history.turns,units,net:net-tax});return {units,refund,grossWon,net,tax,actual};}
export function queueSales(s:GameState,title:string,net:number,tax:number){if(net<=0)return;s.economy.receipts.push({title,amount:net-tax,tax,due:s.history.turns+(4-s.week)+3});}
export function settleReceipts(s:GameState){const e=s.economy;if(s.history.turns<e.settlementUntil)return;const due=e.receipts.filter(r=>r.due<=s.history.turns);e.receipts=e.receipts.filter(r=>r.due>s.history.turns);for(const r of due){e.taxReserve+=r.tax??0;if(s.phase==='voyage')s.companyState.cash+=r.amount;else s.player.savings+=r.amount;e.monthIncome+=r.amount;send(s,'게임 스토어',`${r.title} 판매 정산금 ${r.amount}만 원이 입금되었습니다.`);}}
// Ordinary expenses: cooldowns, real preconditions, seasonal timing and owner account.
type Cost={id:string;label:string;owner:'company'|'personal';lo:number;hi:number;gap:number;ok?:(s:GameState)=>boolean};
const winter=(s:GameState)=>s.month<=2||s.month===12, summer=(s:GameState)=>s.month>=6&&s.month<=8, older=(s:GameState)=>s.history.turns>=24, studio=(s:GameState)=>s.phase==='voyage';
export const costs:Cost[]=[
{id:'dentist',label:'치과 · 충치 치료',owner:'personal',lo:12,hi:55,gap:44},
{id:'glasses',label:'안경 수리 및 교체',owner:'personal',lo:9,hi:24,gap:60},
{id:'phone',label:'휴대전화 수리',owner:'personal',lo:15,hi:45,gap:65,ok:older},
{id:'fridge',label:'냉장고 수리',owner:'personal',lo:18,hi:48,gap:80,ok:older},
{id:'washer',label:'세탁기 수리',owner:'personal',lo:12,hi:39,gap:72,ok:older},
{id:'wedding',label:'친구 결혼식 · 축의금 및 교통',owner:'personal',lo:10,hi:18,gap:20},
{id:'funeral',label:'지인 경조사',owner:'personal',lo:5,hi:12,gap:35},
{id:'birthday',label:'가족 생신 · 선물',owner:'personal',lo:8,hi:18,gap:44},
{id:'holiday',label:'명절 교통 및 가족 식사',owner:'personal',lo:8,hi:24,gap:20,ok:s=>s.month===1||s.month===2||s.month===9||s.month===10},
{id:'winter',label:'난방비 추가 고지',owner:'personal',lo:5,hi:14,gap:10,ok:winter},
{id:'summer',label:'냉방비 추가 고지',owner:'personal',lo:4,hi:12,gap:10,ok:summer},
{id:'clinic',label:'병원 검사 및 약값',owner:'personal',lo:6,hi:25,gap:12,ok:s=>s.player.health<65},
{id:'back',label:'물리치료 비용',owner:'personal',lo:7,hi:24,gap:16,ok:s=>s.player.fatigue>45},
{id:'shoes',label:'낡은 신발 교체',owner:'personal',lo:5,hi:12,gap:36},
{id:'plumbing',label:'집 배관 수리 분담금',owner:'personal',lo:8,hi:24,gap:65,ok:older},
{id:'insurance',label:'보험료 추가 정산',owner:'personal',lo:8,hi:28,gap:44,ok:older},
{id:'laundry',label:'세탁 및 생활용품 추가 구입',owner:'personal',lo:2,hi:7,gap:12},
{id:'transport',label:'막차를 놓쳐 택시비 지출',owner:'personal',lo:2,hi:5,gap:8},
{id:'charger',label:'충전기 및 케이블 교체',owner:'personal',lo:2,hi:7,gap:30},
{id:'house',label:'임대차 갱신 비용',owner:'personal',lo:12,hi:35,gap:96,ok:s=>s.history.turns>=88},
{id:'ssd',label:'작업용 SSD 교체',owner:'company',lo:12,hi:30,gap:52,ok:older},
{id:'monitor',label:'모니터 수리 및 교체',owner:'company',lo:15,hi:35,gap:65,ok:older},
{id:'chair',label:'작업용 의자 교체',owner:'company',lo:8,hi:22,gap:60},
{id:'keyboard',label:'키보드·마우스 교체',owner:'company',lo:4,hi:14,gap:36},
{id:'ups',label:'멀티탭 및 전원 장치 교체',owner:'company',lo:4,hi:12,gap:48},
{id:'plugin',label:'개발 플러그인 연간 갱신',owner:'company',lo:10,hi:35,gap:48},
{id:'backup',label:'백업 저장공간 추가 구입',owner:'company',lo:5,hi:18,gap:24},
{id:'tax',label:'세무 신고 추가 용역비',owner:'company',lo:12,hi:30,gap:40,ok:s=>s.catalogue.length>0},
{id:'officecool',label:'작업실 냉방비 추가 고지',owner:'company',lo:5,hi:15,gap:12,ok:summer},
{id:'officeheat',label:'작업실 난방비 추가 고지',owner:'company',lo:5,hi:15,gap:12,ok:winter},
{id:'asset',label:'상용 에셋 라이선스 추가 구입',owner:'company',lo:8,hi:25,gap:30,ok:s=>!s.project.released},
{id:'testdevice',label:'테스트 기기 대여',owner:'company',lo:8,hi:20,gap:32,ok:s=>s.project.progress>=65},
{id:'domain',label:'도메인 및 인증서 갱신',owner:'company',lo:3,hi:10,gap:48},
{id:'repair',label:'작업용 컴퓨터 수리',owner:'company',lo:20,hi:65,gap:65,ok:older},
{id:'delivery',label:'작업 장비 배송 및 운반',owner:'company',lo:3,hi:12,gap:28},
];
export function weeklyEconomy(s:GameState){const e=s.economy,t=s.history.turns;if(e.lastWeek===t)return;e.lastWeek=t;settleReceipts(s);const active=s.companyState.team.some(x=>x.active),company=studio(s);if(s.week===1){e.living=s.player.savings>=350?'normal':s.player.savings>=135?'saving':'tight';charge(s,'집주인','personal',63+e.homeIncrease);if(company)charge(s,'작업실 임대인','company',(s.campaign.downsized&&!active?35:45)+e.officeIncrease);}
 if(company&&active){e.wageAccrued+=60+e.wageIncrease/4;e.insuranceAccrued+=s.week===4?7:6;e.retirementReserve+=5;}
 const variable=e.living==='normal'?[16,16,16,17]:e.living==='saving'?[9,9,10,10]:[4,5,5,5];charge(s,'카드사 · 식비 및 생활비','personal',variable[Math.max(0,s.week-1)]??5);if(s.week===2)charge(s,'통신·보험료 등','personal',22);if(s.week===4){if(company){settlePayroll(s);charge(s,'작업실 공과금 및 운영비','company',companyBudget(s)-(active?265+e.wageIncrease:0)-(s.campaign.downsized&&!active?35:45)-e.officeIncrease);}else if(!s.voyage.support)charge(s,'개발 서비스','personal',12);if(s.campaign.loanBalance>0){const principal=Math.min(45,s.campaign.loanBalance);charge(s,'운영자금 대출 상환','company',principal+Math.ceil(s.campaign.loanBalance*.012));s.campaign.loanBalance-=principal;}}
 if(e.living==='tight'){s.player.stress=clamp(s.player.stress+2);if(s.week%2===0)s.player.health=clamp(s.player.health-1);}else if(e.living==='saving'&&s.week===4)s.player.stress=clamp(s.player.stress+2);
 if(t>=4&&Math.random()<(t>=48?.34:.23)){const pool=costs.filter(c=>(c.owner!=='company'||company)&&(!c.ok||c.ok(s))&&t-(e.lastCosts[c.id]??-999)>=c.gap);if(pool.length){const c=pool[rnd(0,pool.length-1)],amount=rnd(c.lo,c.hi);e.lastCosts[c.id]=t;charge(s,c.label,c.owner,amount);send(s,c.label,`${c.label} 비용 ${amount}만 원이 청구되었습니다.`,amount>=25);}}
 if(t>=96&&t-(e.lastCosts.lease??-999)>=96&&s.week===1&&Math.random()<.12){e.lastCosts.lease=t;e.homeIncrease+=5;send(s,'집주인','다음 계약부터 월세가 5만 원 인상됩니다.',true);}
 if(company&&s.catalogue.length&&t-e.lastMaintenance>=12&&Math.random()<Math.min(.23,.025*s.catalogue.length)){const g=s.catalogue[rnd(0,s.catalogue.length-1)];e.lastMaintenance=t;charge(s,`${g.title} · 유지보수`,'company',rnd(9,26));reserve(s,'oldPatch',`${g.title} 호환성 수정`,1,false,false,String(s.catalogue.indexOf(g)));send(s,'게임 스토어',`‘${g.title}’의 실행 환경 관련 문의가 들어왔습니다. 이전 작품의 수정 일정이 필요합니다.`,true);}
 payBills(s);
}
type Storm={id:string;title:string;body:string;ok:(s:GameState)=>boolean;apply:(s:GameState)=>string};
const all=()=>true, hasGames=(s:GameState)=>s.catalogue.length>0;
export const storms:Storm[]=[
{id:'echo',title:'돌아온 이름',body:'몇 달 전의 공개적인 논쟁이 새 게시물에 다시 인용되었다. 당시의 문장 일부가 신작 소개 영상과 함께 퍼지고 있었다. 당신은 그때와 달라진 상황을 설명해야 했다.',ok:s=>s.narrative.seeds.poseidon!==undefined&&s.history.turns-s.narrative.seeds.poseidon>=2,apply:s=>{s.project.buzz=clamp(s.project.buzz-8);s.economy.marketUntil=s.history.turns+6;s.economy.marketFactor=.8;return '오래전에 남겼던 이름이 새 작품의 홍보에 영향을 주었다. 앞으로 여섯 주 동안 시장 반응이 악화된다.';}},
{id:'wave',title:'해일',body:'상점의 추천 정책이 바뀌었다. 어제까지 유입되던 방문자가 하루아침에 줄었다. 광고가 잘못된 것도, 게임이 달라진 것도 아니었다.',ok:all,apply:s=>{s.project.buzz=clamp(s.project.buzz-15);for(const g of s.catalogue)g.buzz=clamp(g.buzz-12);s.economy.marketUntil=s.history.turns+12;s.economy.marketFactor=.65;return '노출이 줄어든 상점에서 다시 방문자를 기다리기로 했다. 향후 12주간 시장 수요가 감소한다.';}},
{id:'recession',title:'역풍',body:'업계의 채용 공고와 외주 게시판이 동시에 조용해졌다. 예전에 견적을 요청하던 업체도 이번 분기 예산이 없다고 했다.',ok:s=>s.history.turns>=20,apply:s=>{s.economy.outsourceUntil=s.history.turns+12;s.economy.outsourceFactor=.55;s.economy.marketUntil=s.history.turns+12;s.economy.marketFactor=.72;return '앞으로 석 달 동안 외주와 게임 판매 모두 어려워졌다.';}},
{id:'leak',title:'지진',body:'밤새 내린 비가 작업실 천장을 타고 내려왔다. 바닥에 놓아 둔 장비 일부가 물에 젖어 있었다. 임대인과 수리 일정을 협의해야 했다.',ok:all,apply:s=>{charge(s,'침수 장비 교체','company',rnd(75,135));reserve(s,'moving','침수 복구 및 장비 정리',2,true);return '수리와 장비 교체에 돈을 썼다. 다음 주의 개발 일정도 사라졌다.';}},
{id:'engine',title:'폭풍',body:'개발 엔진의 업데이트 이후 프로젝트를 열자 오류 메시지가 쏟아졌다. 이전 버전으로 돌아가도 일부 라이브러리는 더 이상 지원되지 않았다.',ok:s=>!s.project.released&&s.project.progress>=25,apply:s=>{s.project.progress=clamp(s.project.progress-12);s.project.bugs=clamp(s.project.bugs+15);s.project.debt=clamp(s.project.debt+12);reserve(s,'release','엔진 호환성 수정',1,true);return '작동하던 기능을 다시 만들어야 했다. 작업 목록이 늘어났다.';}},
{id:'settlement',title:'검은 바다',body:'판매 정산을 확인하자 지급 보류 공지가 표시됐다. 계좌 검증에 시간이 더 걸린다는 내용이었다. 급여일은 바뀌지 않았다.',ok:s=>s.economy.receipts.length>0,apply:s=>{s.economy.settlementUntil=s.history.turns+8;return '이미 발생한 판매대금이 최소 여덟 주까지 지급되지 않는다. 정산 예정액은 사라지지 않았다.';}},
{id:'client',title:'침몰한 항구',body:'외주 거래처의 전화가 연결되지 않았다. 뒤늦게 받은 안내에는 사업 중단과 미지급 대금에 대한 내용만 있었다.',ok:s=>s.voyage.receivables.length>0,apply:s=>{const loss=s.voyage.receivables.reduce((a,r)=>a+r.amount,0);s.voyage.receivables=[];s.economy.outsourceUntil=s.history.turns+8;s.economy.outsourceFactor=.5;return `미수금 ${loss}만 원을 회수하지 못했다. 새로운 거래처를 찾아야 한다.`;}},
{id:'service',title:'부서진 돛',body:'사용하던 외부 개발 서비스가 종료된다는 공지가 올라왔다. 데이터는 내보낼 수 있었지만 이전 작업을 자동으로 옮길 방법은 없었다.',ok:s=>s.history.turns>=12,apply:s=>{charge(s,'대체 서비스 도입','company',55);s.project.debt=clamp(s.project.debt+15);reserve(s,'release','대체 서비스 이전',1,true);return '새 도구를 구입하고 작업을 옮기기로 했다.';}},
{id:'review',title:'닫힌 항로',body:'상점 심사에서 추가 자료 제출을 요청했다. 이미 공개한 출시 일정은 그대로인데 새 검토 일정은 알려주지 않았다.',ok:s=>!s.project.released&&s.project.progress>=70,apply:s=>{s.economy.releaseBlockedUntil=s.history.turns+4;if(s.campaign.releaseDue!==null){s.campaign.releaseDue=Math.max(s.campaign.releaseDue,s.history.turns+5);s.campaign.delays++;}return '최소 네 주 동안 출시할 수 없다. 심사를 다시 기다린다.';}},
{id:'publisher',title:'사라진 등대',body:'퍼블리셔의 담당자가 퇴사했다. 뒤이어 온 메일에는 조직 개편으로 예정된 홍보 지원을 진행하기 어렵다는 말이 적혀 있었다.',ok:s=>s.flags.publisherProject!==undefined,apply:s=>{s.project.buzz=clamp(s.project.buzz-22);s.project.expectation=clamp(s.project.expectation-10);return '지원받기로 했던 홍보가 사라졌다. 기존 수익 배분 계약은 남았다.';}},
{id:'rival',title:'거대한 그림자',body:'유명 스튜디오가 비슷한 장르의 신작을 발표했다. 커뮤니티와 영상 채널의 관심이 그쪽으로 쏠렸다.',ok:s=>s.project.progress>=55||hasGames(s),apply:s=>{s.economy.marketUntil=s.history.turns+8;s.economy.marketFactor=.55;s.project.buzz=clamp(s.project.buzz-10);return '비교적 조용한 시장에서 출시할 기회가 사라졌다.';}},
{id:'capital',title:'깊어지는 바다',body:'투자 업계가 얼어붙었다는 소식이 들렸다. 제작비를 논의하던 업체들은 새 프로젝트 검토를 미룬다고 했다.',ok:s=>s.history.turns>=24,apply:s=>{s.economy.outsourceUntil=s.history.turns+10;s.economy.outsourceFactor=.65;return '당분간 외부 자금과 일감을 구하기 어렵다.';}},
{id:'license',title:'신들의 변덕',body:'개발 도구의 가격 정책이 변경됐다. 지금 쓰는 기능을 유지하려면 새로운 라이선스를 구매해야 한다.',ok:all,apply:s=>{charge(s,'개발 라이선스 변경','company',85);s.economy.officeIncrease+=5;return '도구 비용이 늘었다. 앞으로도 매달 추가 비용을 감당해야 한다.';}}
];
export function prepareStorm(s:GameState){const pool=storms.filter(x=>!s.economy.poseidonSeen.includes(x.id)&&x.ok(s));if(!pool.length)return false;s.economy.poseidonCurrent=pool.find(x=>x.id==='echo')?.id??pool[rnd(0,pool.length-1)].id;return true;}
export function stormEvent(s:GameState):StoryEvent{const x=storms.find(x=>x.id===s.economy.poseidonCurrent)??storms.find(x=>x.id==='wave')!;return {title:`포세이돈 · ${x.title}`,kind:'myth',image:'poseidon',body:x.body,choices:[{id:'endure',text:'남은 계획을 다시 세운다.'}]};}
export function resolveStorm(s:GameState){const x=storms.find(x=>x.id===s.economy.poseidonCurrent)??storms.find(x=>x.id==='wave')!;if(!s.economy.poseidonSeen.includes(x.id))s.economy.poseidonSeen.push(x.id);s.economy.poseidonCurrent=null;s.player.stress=clamp(s.player.stress+8);const text=x.apply(s);payBills(s);return text;}
export function saleEvent(s:GameState):StoryEvent{const g=s.catalogue[s.economy.saleIndex];return {kind:'normal',title:'계절 할인 행사',body:`‘${g?.title??'이전 작품'}’의 할인 행사 참가 안내가 도착했다. 정가 ${g?.price??9900}원. 할인은 다음 월말 판매 집계 한 번에 적용된다.`,choices:[20,30,50,70].map(d=>({id:String(d),text:`${d}% 할인`})).concat([{id:'skip',text:'이번 행사에는 참여하지 않는다.'}])};}

// Additional one-shot situations. Their causes, choices and outcomes are stored separately from myths.
type Incident={id:string;title:string;body:string;ok:(s:GameState)=>boolean;care:string;safe:string;run:(s:GameState,care:boolean)=>string};
const developing=(s:GameState)=>!s.project.released, later=(s:GameState)=>s.catalogue.length>=2, third=(s:GameState)=>s.catalogue.length>=3;
export const incidents:Incident[]=[
{id:'gpu',title:'특정 그래픽카드',body:'윤지의 컴퓨터에서만 화면이 깨진다. 여기서는 아무리 실행해도 정상이다. 장비를 빌려야 원인을 좁힐 수 있을 것 같다.',ok:s=>developing(s)&&s.project.progress>=50,care:'테스트 장비를 빌린다.',safe:'문제가 생기는 환경을 공지한다.',run:(s,c)=>{if(c){charge(s,'테스트 장비 대여','company',25);reserve(s,'patch','그래픽 호환성 점검',1,false);return '장비를 빌리고 호환성 검수를 예약했다.';}s.project.bugs=clamp(s.project.bugs+8);return '일부 환경에서 문제가 남아 있다.';}},
{id:'backup',title:'복구할 수 없는 파일',body:'마지막 백업을 열었지만 저장된 자료 중 일부가 깨져 있었다. 며칠 전 파일까지 거슬러 올라가야 했다.',ok:s=>developing(s)&&s.project.progress>=30,care:'복구 업체에 의뢰한다.',safe:'남은 백업으로 다시 만든다.',run:(s,c)=>{if(c){charge(s,'데이터 복구','company',55);s.project.progress=clamp(s.project.progress-3);return '일부 파일을 복구했다.';}s.project.progress=clamp(s.project.progress-9);return '지워진 부분을 다시 만들기로 했다.';}},
{id:'scope',title:'기획의 무게',body:'작업량을 다시 계산했다. 초기에 약속한 기능까지 전부 넣으면 출시까지 몇 달은 더 걸릴 것이다.',ok:s=>developing(s)&&s.project.progress>=45,care:'기능 하나를 포기한다.',safe:'원래 기획을 유지한다.',run:(s,c)=>{if(c){s.project.progress=clamp(s.project.progress+8);s.project.content=clamp(s.project.content-10);s.project.autonomy=clamp(s.project.autonomy-5);return '기획서 한 페이지를 지웠다. 출시가 가까워졌다.';}s.player.stress=clamp(s.player.stress+6);return '남은 기능도 직접 만들기로 했다.';}},
{id:'translate',title:'번역을 해보고 싶습니다',body:'외국인 이용자가 팬 번역을 제안했다. 직접 검수하는 데에도 시간이 들지만 언어 장벽을 낮출 수 있을 것이다.',ok:s=>hasGames(s)&&s.catalogue.some(g=>(g.totalSales??0)>=100),care:'번역 검수와 적용을 진행한다.',safe:'고맙지만 이번에는 거절한다.',run:(s,c)=>{if(c){charge(s,'번역 검수 및 적용','company',18);s.catalogue.at(-1)!.buzz=clamp(s.catalogue.at(-1)!.buzz+10);reserve(s,'oldPatch','번역 적용 및 검수',1,false,false,String(s.catalogue.length-1));return '새 언어를 지원하기 위한 작업을 시작했다.';}return '다음 기회에 다시 연락하기로 했다.';}},
{id:'key',title:'게임 키 요청',body:'구독자가 많다는 채널에서 무료 키를 여러 개 요청했다. 계정을 살펴보니 최근에 만든 채널처럼 보였다.',ok:s=>hasGames(s),care:'계정을 확인하고 한 개만 제공한다.',safe:'이번 제안은 거절한다.',run:(s,c)=>{if(c){s.player.stress=clamp(s.player.stress+2);return '확인된 계정에 한 개만 전달했다.';}return '메일을 보관하고 작업으로 돌아갔다.';}},
{id:'misquote',title:'잘린 문장',body:'개발 일지에서 한 문장만 잘라 올린 게시물이 퍼졌다. 원래 의도와는 다른 주장처럼 읽혔다. 이미 여러 사람이 댓글을 달았다.',ok:s=>s.project.buzz>=22,care:'원문을 공개하고 짧게 설명한다.',safe:'댓글을 닫고 작업을 이어간다.',run:(s,c)=>{s.player.stress=clamp(s.player.stress+(c?6:9));s.player.publicRep=clamp(s.player.publicRep-(c?2:5));return c?'원문 링크를 남겼다. 논쟁이 전부 끝난 것은 아니었다.':'휴대전화에서 게시판을 닫았다.';}},
{id:'similar',title:'먼저 나온 게임',body:'비슷한 핵심 규칙을 가진 작품이 출시되었다. 기획을 적어 둔 날짜는 한참 전이지만 이용자들은 그 사실을 알지 못한다.',ok:s=>developing(s)&&s.project.progress>=30,care:'차별점을 더 명확하게 만든다.',safe:'현재 기획을 지킨다.',run:(s,c)=>{if(c){s.project.progress=clamp(s.project.progress-5);s.project.originality=clamp(s.project.originality+6);return '기획의 차이를 분명히 하는 데 시간을 쓰기로 했다.';}s.project.buzz=clamp(s.project.buzz-6);return '처음 만들고 싶었던 경험을 지키기로 했다.';}},
{id:'sequel',title:'전작처럼 해 주세요',body:'새 게임의 개발 화면을 올렸다. 반응의 대부분은 전작의 기능을 다시 넣어 달라는 것이었다. 새 작품의 이야기는 거의 없었다.',ok:s=>later(s)&&developing(s),care:'새로운 방향을 설명한다.',safe:'전작에서 인기 있던 기능을 넣는다.',run:(s,c)=>{if(c){s.project.autonomy=clamp(s.project.autonomy+3);s.project.buzz=clamp(s.project.buzz-3);return '이번 작품은 이전 작품과 다르다고 공지했다.';}s.project.progress=clamp(s.project.progress-5);s.project.autonomy=clamp(s.project.autonomy-12);s.project.buzz=clamp(s.project.buzz+8);return '이전 기능을 다시 작업 목록에 올렸다.';}},
{id:'raise',title:'연봉에 관한 이야기',body:'동료가 급여에 관한 이야기를 꺼냈다. 다른 회사에서 받는 제안과 비교해도 이곳에서 계속 일할 이유가 필요하다고 했다.',ok:s=>s.history.turns>=36&&s.companyState.team.some(t=>t.active),care:'월 급여를 20만 원 인상한다.',safe:'지금은 어렵다고 설명한다.',run:(s,c)=>{if(c){s.economy.wageIncrease+=20;s.companyState.trust=clamp(s.companyState.trust+10);return '다음 달부터 운영비가 증가한다.';}s.companyState.trust=clamp(s.companyState.trust-12);return '동료는 이해한다고 했지만 표정은 밝지 않았다.';}},
{id:'holiday',title:'서로 다른 사정',body:'동료의 가족에게 급한 일이 생겼다. 이번 주에는 예정한 개발을 같이 하기 어려울 것 같다.',ok:s=>developing(s)&&s.companyState.team.some(t=>t.active)&&s.history.turns>=12,care:'일정을 미뤄도 괜찮다고 답한다.',safe:'최소한의 인수인계를 부탁한다.',run:(s,c)=>{s.project.progress=clamp(s.project.progress-(c?4:2));s.companyState.trust=clamp(s.companyState.trust+(c?7:-3));return c?'작업 목록에서 이번 주 목표 일부를 지웠다.':'남은 작업을 혼자 맡았다.';}},
{id:'creative',title:'만드는 법은 아는데',body:'네 번째 작업 폴더를 열었다. 필요한 도구와 파일은 모두 익숙했다. 정작 무엇을 만들고 싶은지 쉽게 떠오르지 않았다.',ok:s=>third(s)&&developing(s),care:'기획을 비우고 다시 생각할 시간을 갖는다.',safe:'일정을 따라 작업한다.',run:(s,c)=>{if(c){reserve(s,'moving','기획 재검토',1,false);s.player.motivation=clamp(s.player.motivation+10);return '다음 주에 새 기획을 검토하기로 했다.';}s.player.motivation=clamp(s.player.motivation-10);return '익숙한 방식대로 작업을 시작했다.';}},
{id:'refund',title:'짧다는 이유',body:'긍정적인 리뷰도 달렸지만 환불 문의가 이어졌다. 분량에 관한 기대와 실제 플레이 시간이 달랐던 모양이다.',ok:s=>s.catalogue.some(g=>(g.refunds??0)>=5),care:'상점 소개에 실제 분량을 명확히 적는다.',safe:'기존 소개를 유지한다.',run:(s,c)=>{s.player.stress=clamp(s.player.stress+(c?3:7));if(c){const g=s.catalogue.at(-1)!;g.buzz=clamp(g.buzz-3);}return c?'분량에 대한 기대를 조정했다.':'리뷰를 읽고 창을 닫았다.';}},
{id:'clientchange',title:'담당자가 바뀌었습니다',body:'외주 담당자가 바뀌었다. 이전 협의 내용을 모른다는 답장이 왔다. 확인이 끝날 때까지 잔금은 보류한다고 한다.',ok:s=>s.voyage.receivables.length>0,care:'이전 계약과 납품 자료를 전달한다.',safe:'새 담당자의 답을 기다린다.',run:(s,c)=>{for(const r of s.voyage.receivables)r.due+=c?1:3;return '정산 예정일이 뒤로 밀렸다.';}},
{id:'oldfans',title:'오래된 게임의 문의',body:'첫 작품의 새로운 이용자가 저장 오류를 알려왔다. 그 프로젝트를 열지 않은 지 꽤 오래됐다.',ok:s=>later(s)&&s.catalogue[0].age>=6,care:'옛 빌드를 고친다.',safe:'알려진 문제로 공지한다.',run:(s,c)=>{if(c){reserve(s,'oldPatch',`${s.catalogue[0].title} 긴급 수정`,1,false,false,'0');return '신작 일정 일부를 이전 작품에 쓰기로 했다.';}s.catalogue[0].buzz=clamp(s.catalogue[0].buzz-9);return '지원할 수 있는 범위를 공지했다.';}},
{id:'art',title:'작은 선물',body:'팬이 첫 작품의 등장인물을 그려 보내왔다. 생각지도 못했던 장면이었다. 자신이 만든 것을 다른 누군가가 기억하고 있었다.',ok:s=>hasGames(s)&&(s.catalogue[0].totalSales??0)>=20,care:'고맙다는 답장을 쓴다.',safe:'그림을 보관한다.',run:(s,c)=>{s.player.motivation=clamp(s.player.motivation+(c?8:5));s.voyage.hope=clamp(s.voyage.hope+6);return '그 그림을 작업실의 한쪽에 남겨 두었다.';}},
{id:'portfolio',title:'옛 작품으로 들어온 제안',body:'예전에 출시한 게임을 보고 작은 외주를 맡기고 싶다는 연락이 왔다. 최신 작품의 매출은 별로였지만 과거의 작업이 경력이 된 것 같다.',ok:s=>hasGames(s)&&s.catalogue[0].age>=4,care:'회사 계약으로 수락한다.',safe:'이번에는 개발을 계속한다.',run:(s,c)=>{if(c){reserve(s,'contract','소개받은 외주 납품',2,false,true);return '다음 달의 낮 일정 두 칸을 외주에 남겨 두었다.';}return '감사 인사를 하고 기존 계획을 유지했다.';}}
];
export function prepareIncident(s:GameState){const pool=incidents.filter(i=>!s.economy.incidentSeen.includes(i.id)&&i.ok(s));if(!pool.length)return false;s.economy.incidentCurrent=pool[rnd(0,pool.length-1)].id;return true;}
export function incidentEvent(s:GameState):StoryEvent{const i=incidents.find(i=>i.id===s.economy.incidentCurrent)??incidents[0];return {kind:'normal',title:i.title,body:i.body,choices:[{id:'care',text:i.care},{id:'safe',text:i.safe}]};}
export function resolveIncident(s:GameState,choice:string){const i=incidents.find(i=>i.id===s.economy.incidentCurrent)??incidents[0];s.economy.incidentSeen.push(i.id);s.economy.incidentCurrent=null;const result=i.run(s,choice==='care');payBills(s);return result;}
