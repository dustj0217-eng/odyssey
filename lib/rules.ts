import {active,company,person,weeklyCrew,depart,offerHire,candidates as hireCandidates,moveOffice,offices,workNames,takeJob,capacity,type Work,type Office} from './company';
import {ideas,shiftMarket,workFactor,trend} from './planning';
import {afterChoice,delayed,followText,mythMemory,names,remember,seedText,midText} from './mythos';
import type {CardId} from './types';
import {choiceScene} from './choice-scenes';
import {weeklyEconomy,settlePayroll,companyBudget,livingBudget,freelanceFactor,marketFactor,fairPrice,priceDemand,salesBatch,queueSales,prepareStorm,resolveStorm,prepareIncident,resolveIncident,PRICES,DISCOUNTS} from './economy';
import {choiceTexts,socialWeek,characterWeek,sendEventMessage,season} from './daily';
import {fixedSlot,reserve,completeAppointment,settleApplications,offerFor,decideOffer,forceRecovery,crisisDue,finalWreckDue,rescue} from './campaign';
import {epilogue} from './epilogue';
import {DATA} from "./data";
import {Story} from "./story";
import {resolveExtra} from "./events";
import {actionEvent,choicesFor,performCheck,clamp as bound,weekPressure,bill,payBills,send,critical} from './voyage';
import {clone} from "./state";
import type {GameState,EventId,ActionId,Slot,ActionResult,Ability,CheckResult} from "./types";

/* 판정/스탯 변화/사건 발생. 문장은 story.js에 두고, 수치와 조건만 여기서 처리합니다. */
export const Rules = (()=>{
  const T=Story, D=DATA;
  const clamp=(v:number,a=0,b=100)=>Math.max(a,Math.min(b,v));
  const rand=(a:number,b:number)=>Math.floor(Math.random()*(b-a+1))+a;
  function roll(s:GameState){s.history.rollCount++;return rand(1,20)}
  function livingTeam(s:GameState){return s.companyState.team.filter(t=>t.active)}
  function chg<T extends object,K extends keyof T>(_s:GameState,where:T,key:K,amount:number,min=0,max=100){
    const old=where[key]; if(typeof old==='number')where[key]=clamp(old+amount,min,max) as T[K];
  }
  function isReady(s:GameState){return !s.pending && !s.ending && !s.narrative.postCard && !s.planning}
  function action(s:GameState,id:ActionId,slot:Slot,override?:CheckResult):ActionResult{
    const p=s.player,c=s.companyState,q=s.project;
    const night=slot==='night';
    const before={...q};
    const checked=id!=='rest'&&id!=='job';
    const skillKey:Ability=id==='marketing'?'speech':id==='study'?'insight':id==='freelance'?'experience':id==='polish'?'creativity':'skill';
    const difficulty=id==='freelance'?13:id==='develop'?12:id==='polish'?11:id==='fix'?12:id==='marketing'?14:11;
    const check=override??(checked?performCheck(s,skillKey,difficulty,slot):{success:true,die:0,total:0,difficulty:0,bonus:0,fatigue:0,nightPenalty:0,label:'',checked:false});
    const {success}=check;const conservative=!!override&&!override.checked&&id!=='rest';
    const oldP={...p},oldC={...c};
    
    const scale=(night?.64:1)*(s.phase==='voyage'?1:.85)*(s.voyage.burnout>65?.78:1);
    if(id==='develop'){
      const inc=q.released?(success?rand(2,5):0):(success?(conservative?rand(2,5):rand(6,11)):rand(1,3));
      const progress=Math.round(inc*scale*workFactor(s)*(q.debt>60?.75:1));
      if(!q.released)chg(s,q,'progress',progress);
      const qualityChange=success?(conservative?1:rand(1,2)):-rand(1,3);
      chg(s,q,'quality',qualityChange);
      chg(s,q,'bugs',success? -rand(0,2):rand(1,4));
      chg(s,p,'stress',night?8:6);chg(s,p,'health',night?-5:-3);

    }else if(id==='polish'){
      if(!q.released)chg(s,q,'progress',Math.round((success&&!conservative?3:1)*scale*workFactor(s)));
      chg(s,q,'quality',success&&!conservative?Math.max(1,Math.round(rand(4,7)*scale)):1);
      chg(s,q,'bugs',success?0:rand(1,2));
      chg(s,p,'stress',night?7:5);chg(s,p,'health',night?-4:-2);
    }else if(id==='fix'){
      chg(s,q,'bugs',-Math.max(1,Math.round((success&&!conservative?rand(5,9):rand(1,2))*scale)));
      if(success)chg(s,q,'quality',Math.max(1,Math.round(2*scale)));
      chg(s,p,'stress',night?7:4);chg(s,p,'health',night?-4:-2);
    }else if(id==='freelance'){
      if(!takeJob(s)){chg(s,p,'stress',2);return {...check,checked:false,delta:'이번 달 신규 외주 일감 없음',before,after:{...q}};}
      const contract=Math.max(15,Math.round((D.FREELANCE_BASE+Math.floor(p[skillKey]/3)+rand(-20,25))*scale*freelanceFactor(s)*(conservative?.7:1)));
      const amt=Math.max(10,Math.round(contract*(check.die===1?.75:success?check.die===20?1.12:1:1)));
      const owner=s.phase==='voyage'&&s.economy.freelanceAccount==='company'?'company':'personal';const receive=(n:number)=>{if(owner==='company')c.cash+=n;else p.savings+=n;};
      const revise=!success&&Math.random()<(check.die===1?.8:.45);const delayed=revise?Math.ceil(amt*.55):Math.random()<.18?Math.ceil(amt*.6):0;receive(amt-delayed);if(delayed){s.voyage.receivables.push({amount:delayed,due:s.history.turns+(revise?2:3),owner});send(s,'외주 담당자',`선금 및 중간 정산 ${amt-delayed}만 원을 보냈습니다. 잔금 ${delayed}만 원은 ${revise?'수정 확인':'내부 결재'} 후 지급하겠습니다.`);}if(revise){reserve(s,'revision','외주 수정 요청',1,false);}
      chg(s,p,'stress',night?11:7);chg(s,p,'health',night?-6:-3);
      chg(s,c,'reputation',success?1:-1);

    }else if(id==='marketing'){
      const cost=night?13:26;if(s.phase==='voyage')c.cash-=cost;else p.savings-=cost;
      const growth=success?rand(5,12):rand(0,2);chg(s,q,'buzz',growth);
      chg(s,p,'stress',3);
    }else if(id==='study'){
      const gain=success?rand(2,4):1;chg(s,p,skillKey,gain);chg(s,p,'stress',night?3:1);

    }else if(id==='rest'){
      const recovery=s.voyage.burnout>65?.55:1;chg(s,p,'health',Math.round((night?9:8)*recovery));chg(s,p,'stress',-Math.round((night?10:9)*recovery));chg(s,p,'bonds',night?2:4);

    }else if(id==='job'){
      chg(s,p,'health',-2);chg(s,p,'stress',2);
    }
    if(id!=='rest' && id!=='job' && night && p.stress>=75){chg(s,p,'health',-4)}
    if(id==='rest'){p.fatigue=bound(p.fatigue-(s.voyage.burnout>65?12:19));p.motivation=bound(p.motivation+4);p.isolation=bound(p.isolation-4);p.family=bound(p.family+1);p.friends=bound(p.friends+1);s.voyage.hope=bound(s.voyage.hope+2);}
    else{p.fatigue=bound(p.fatigue+(night?9:6));p.confidence=bound(p.confidence+(success?2:-3));p.motivation=bound(p.motivation+(id==='develop'&&success?2:p.stress>65?-4:-1));p.isolation=bound(p.isolation+(night?2:0));if(checked&&check.checked&&success)p.experience=bound(p.experience+1);}
    if(id==='develop'){q.fun=bound(q.fun+(success&&!conservative?2:0));q.content=bound(q.content+(success&&!conservative?4:1));q.originality=bound(q.originality+(success?1:0));q.debt=bound(q.debt+(success?1:4));}
    if(id==='polish'){q.expression=bound(q.expression+(success?5:1));q.fun=bound(q.fun+(success?3:1));}
    if(id==='fix'){q.optimization=bound(q.optimization+(success?4:1));q.debt=bound(q.debt-(success?5:1));}
    if(id==='marketing'){q.expectation=bound(q.expectation+(success?5:1));p.publicRep=bound(p.publicRep+(success?2:-1));}
    if(id==='study'&&success){p.skill=bound(p.skill+1);p.creativity=bound(p.creativity+1);p.will=bound(p.will+1);}
    if(checked&&check.die===20){p.confidence=bound(p.confidence+3);if(id==='develop'&&!q.released)q.progress=bound(q.progress+2);}
    if(checked&&check.die===1){p.stress=bound(p.stress+3);p.confidence=bound(p.confidence-2);}
    q.stability=100-q.bugs;
    // 표시값은 실제 적용된 변화량(상한/하한 포함)으로 계산합니다.
    const actual:string[]=[];
    function diff(label:string,a:number,b:number){const v=b-a;if(v)actual.push(`${label} ${v>0?'+':'−'}${Math.abs(v)}`)}
    diff('개발 진척(%)',before.progress,q.progress);diff('품질',before.quality,q.quality);diff('버그 위험',before.bugs,q.bugs);diff('인지도',before.buzz,q.buzz);
    diff('건강',oldP.health,p.health);diff('스트레스',oldP.stress,p.stress);diff('인간관계',oldP.bonds,p.bonds);diff('개발 실력',oldP.skill,p.skill);diff('피로',oldP.fatigue,p.fatigue);diff('의욕',oldP.motivation,p.motivation);diff('자신감',oldP.confidence,p.confidence);diff('기술 부채',before.debt,q.debt);diff('재미',before.fun,q.fun);diff('독창성',before.originality,q.originality);diff('표현 완성도',before.expression,q.expression);diff('안정성',before.stability,q.stability);diff('콘텐츠',before.content,q.content);diff('최적화',before.optimization,q.optimization);diff('기대도',before.expectation,q.expectation);diff('숙련도',oldP.experience,p.experience);diff('개인 저축(만원)',oldP.savings,p.savings);diff('회사 자금(만원)',oldC.cash,c.cash);diff('평판',oldC.reputation,c.reputation);
    if(q.released && s.catalogue.length){const current=s.catalogue[s.catalogue.length-1];current.quality=q.quality;current.buzz=q.buzz;current.bugs=q.bugs;}
    return {...check,delta:actual.join(' · '),before,after:{...q}};
  }
  function openEvent(s:GameState,id:EventId){
    if(s.pending||s.ending||s.narrative.postCard||s.planning||(s.cursor&&id!=='actionChoice')) return false;
    if(id==='calypsoThreat'||id==='jobDoubt')return false; if(id==='hireReview'&&company(s).hiring?.stage!=='review'||id==='officeMove'&&!company(s).move||id==='staffExit'&&!company(s).target)return false;
    if(id==='calypso'&&(s.campaign.gate||(!s.economy.safeRoute&&(s.phase!=='drift'||s.campaign.driftStart===null||s.history.turns-s.campaign.driftStart<4))))return false;
    if(id==='shipwreck'&&!finalWreckDue(s))return false;
    if(id==='grant'&&!s.campaign.offer)return false;if(id==='launch'&&!canRelease(s))return false;if(id==='sale'&&!s.catalogue[s.economy.saleIndex])return false;
    if(['finalRoute','jobSearch','nausicaa'].includes(id)&&!s.voyage.rejectedCalypso)return false;
    if(id==='poseidon'&&!prepareStorm(s))return false;if(id==='incident'&&!prepareIncident(s))return false;
    if(id==='leaving'){const a=company(s);if(!livingTeam(s).length)return false;if(!livingTeam(s).some(c=>c.id===a.target))a.target=livingTeam(s)[0].id;}
    const e=T.eventFor(s,id);if(!e) return false;
    if(id==='actionChoice'&&!s.cursor)return false;
    s.cardReady85=false;s.pending=id;s.myth=e.kind==='myth'&&!afterChoice.has(id)?id:null;s.economy.mythRevealed=false;
    if(e.kind==='myth')s.voyage.lastMyth=s.history.turns;
    if(e.kind==='myth'&&!afterChoice.has(id)&&!delayed.has(id)){T.add(s,{kind:'event',title:'정체불명의 카드',body:['당신의 항해에 무언가가 찾아왔다.'],myth:true});}
    else{if(e.sender)sendEventMessage(s,id,e.sender,e.body);T.add(s,{kind:'event',title:e.title,body:e.body.split('\n\n'),speaker:e.sender});if(delayed.has(id)&&!afterChoice.has(id))T.add(s,{kind:'note',body:['지나온 일을 돌아보았다.'],myth:true});}
    (s.flags.eventTurns??={})[id]=s.history.turns;
    return true;
  }
  function acknowledgeCard(s:GameState){if(s.cardReady85||(!s.narrative.postCard&&(!s.myth||s.economy.mythRevealed)))return false;s.cardReady85=true;return true;}
  function revealMyth(s:GameState){s.cardReady85=false;const post=s.narrative.postCard;if(post){s.narrative.postCard=null;if(!s.voyage.discovered.includes(post))s.voyage.discovered.push(post);T.add(s,{kind:'note',title:names[post],body:['그 일은 항해의 한 장면으로 남았다.']});const next=s.afterReveal85;delete s.afterReveal85;if(next)openEvent(s,next);else if(!s.ending)maybeCloseMonth(s);else{const endingEntry=s.log.slice().reverse().find(e=>e.title==='항해의 끝 · 에필로그');if(endingEntry)endingEntry.body=epilogue(s);}return true;}if(!s.pending||s.myth!==s.pending||s.economy.mythRevealed)return false;const id=s.pending,e=T.eventFor(s,id);if(e.kind!=='myth')return false;s.economy.mythRevealed=true;if(!s.voyage.discovered.includes(id))s.voyage.discovered.push(id);if(!delayed.has(id)||s.narrative.legacyReveal){s.narrative.legacyReveal=false;if(e.sender)sendEventMessage(s,id,e.sender,e.body);T.add(s,{kind:'chapter',title:e.title,body:e.body.split('\n\n'),speaker:e.sender});}else T.add(s,{kind:'note',title:names[e.image!],body:['지나온 시간이 다른 의미로 읽혔다.']});return true;}
  function narrativeWeek(s:GameState,cur:NonNullable<GameState['cursor']>){const n=s.narrative,t=s.history.turns;if(n.lastTick===t||s.phase!=='voyage')return;n.lastTick=t;const p=s.player,c=s.companyState,q=s.project;const actions=s.log.filter(e=>e.when===s.log.at(-1)?.when&&e.action).map(e=>e.action!.id);const developing=actions.some(a=>['develop','polish','fix'].includes(a))||active(s).some(c=>['develop','qa','planning'].includes(person(c).task));if(developing&&n.resolved.lotus==='recover')remember(s,'lotus-return','다시 열린 프로젝트','당신은 쉬어 갈 곳에 머무르려다가도 다시 자신의 프로젝트를 열었다.',5);n.idle=developing?0:actions.includes('freelance')||active(s).some(c=>person(c).task==='outsource')?n.idle+1:Math.max(0,n.idle-1);
    const org=company(s);const realize=(card:CardId,choice:string,text:string)=>{T.add(s,{kind:'chapter',title:'지난 결정의 결과',body:[text]});mythMemory(s,card,choice,text);if(!s.voyage.discovered.includes(card)){s.narrative.postCard=card;s.cardReady85=false;}};
    if(org.circe&&org.circe.turn<=t){const a=org.circe;delete org.circe;if(a.project===s.history.projects.length&&q.autonomy<75){realize('circe','accept','수정된 기획서를 따라 작업하는 것이 이제 일상이 되었다. 계약 이전에 만들던 게임과 회사의 모습은 달라져 있었다.');return;}}
    if(org.lotus&&org.lotus.turn<=t){const a=org.lotus;delete org.lotus;if(!developing&&!q.released&&q.progress<=a.progress+2&&s.player.savings>=100&&c.cash>=0){realize('lotus','avoid','다음 외주 일정을 다시 채웠다. 자체 게임의 마지막 수정 날짜는 여전히 그대로였다.');return;}}
    if(org.risk&&org.risk.turn<=t){const a=org.risk;delete org.risk;if(companyBudget(s)>=a.cost*.75&&c.cash<companyBudget(s)&&s.voyage.bills.some(b=>b.owner==='company')){realize('charybdis','risk','더 많은 자원을 투입했지만 다음 달의 비용도 지급하기 어려웠다. 이전의 선택이 또 다른 투입을 요구하고 있었다.');return;}}
    const due=n.followups.find(x=>x.due<=t);if(due){n.followups=n.followups.filter(x=>x!==due);const body=followText(due.card,due.choice,s);const work=s.history.projects[due.project-1]?.title;T.add(s,{kind:'note',title:'지난 선택의 여운',body:[...(work&&work!==s.game?[`‘${work}’을 만들던 시절의 기록이 다시 눈에 들어왔다.`]:[]),body]});remember(s,`echo-${due.card}-${due.due}`,'지난 선택의 여운',body,2);if(due.card==='polyphemus'&&due.choice==='push'){q.buzz=bound(q.buzz-5);p.stress=bound(p.stress+7);n.seeds.poseidon=t;}if(due.card==='helios'&&due.choice==='take'){bill(s,'리소스 교체 비용','company',45);q.progress=bound(q.progress-5);payBills(s);}return;}
    for(const a of s.campaign.applications.filter(x=>x.status==='won'))remember(s,`award-${a.key}`,'좋은 소식',`${a.name}에 선정되었다. 준비에 보낸 시간이 새로운 기회를 만들었다.`,4);
    if(t===4)remember(s,'early-crew','첫 달',s.companyState.team.some(x=>x.id==='doyun'&&x.active)?'당신은 도윤과 함께 첫 달의 작업을 마쳤다. 아직 모든 것이 낯설었다.':'당신은 첫 달의 작업을 마쳤다.',3);
    if(t%12===0&&p.health>=65&&p.stress<=35&&s.voyage.bills.length===0)remember(s,`quiet-${t}`,'별일 없는 한 주','당신은 밀린 비용 없이 한 주를 보냈다. 그저 일하고, 밥을 먹고, 쉬었다.',2);
    const mid=(Object.keys(midText) as CardId[]).find(id=>n.seeds[id]!==undefined&&t-n.seeds[id]!>=1&&n.beats?.[id]===undefined&&!s.voyage.discovered.includes(id)&&!n.resolved[id]);if(mid){(n.beats??={})[mid]=t;T.add(s,{kind:'note',title:'계속되는 일',body:midText[mid]??[]});return;}
    if(t-n.lastSeed<3||t<5)return;const candidates:[CardId,boolean][]=[['lotus',n.idle>=6&&!q.released&&p.savings>=120],['sirens',!q.released&&q.buzz>=10&&q.progress>=15],['circe',!q.released&&q.progress>=25&&c.cash<650],['polyphemus',q.buzz>=22&&t>=16],['aeolus',t>=12&&c.cash<900&&c.reputation>=15],['helios',c.cash<250&&!q.released],['scylla',c.cash<200&&q.progress>50&&!q.released],['charybdis',c.cash<150&&p.savings>=30]];
    const item=candidates.find(([id,ok])=>ok&&!s.voyage.discovered.includes(id)&&n.seeds[id]===undefined);if(item){const id=item[0];n.seeds[id]=t;n.lastSeed=t;T.add(s,{kind:'note',title:'이번 주의 기록',body:seedText[id]??[]});}
  }
  function eligible(s:GameState,id:EventId,gap=8){return s.history.turns-(s.flags.eventTurns?.[id]??-999)>=gap;}
  function maybeRandomEvent(s:GameState){
    if(s.pending||s.ending||s.narrative.postCard||s.planning)return;
    const c=s.companyState,p=s.player;
    if(s.phase==='drift'){if(s.campaign.driftStart!==null&&s.history.turns-s.campaign.driftStart>=4)openEvent(s,'calypso');return;}
    if(finalWreckDue(s)){openEvent(s,'shipwreck');return;}
    if(crisisDue(s)){openEvent(s,'crisis');return;}
    if(s.campaign.releaseDue!==null&&s.history.turns>=s.campaign.releaseDue&&!s.project.released){if(s.history.turns<s.economy.releaseBlockedUntil)return;if(s.project.progress>=100){requestRelease(s);return;}openEvent(s,'deadline');return;}
    if(s.week===2&&s.history.turns>=12&&s.history.turns%12===2&&s.player.experience>=45&&eligible(s,'contract',16)){openEvent(s,'contract');return;}
    const opportunity=offerFor(s);if(opportunity){s.campaign.offer=opportunity.id;send(s,'게임산업지원센터',`${opportunity.name} 모집을 시작합니다. 다음 달 초까지 서류와 빌드를 준비해 주세요.`);openEvent(s,'grant');return;}
    if(s.narrative.seeds.poseidon!==undefined&&s.history.turns-s.narrative.seeds.poseidon>=2&&s.history.turns-s.voyage.lastMyth>=6&&!s.economy.poseidonSeen.includes('echo')){if(openEvent(s,'poseidon'))return;}
    if(s.history.turns-s.voyage.lastMyth>=6){const n=s.narrative,t=s.history.turns;const pool=(['lotus','sirens','circe','polyphemus','aeolus','helios','scylla','charybdis'] as CardId[]).filter(id=>n.seeds[id]!==undefined&&t-n.seeds[id]!>=3&&n.beats?.[id]!==undefined&&!s.voyage.discovered.includes(id)&&!n.resolved[id]&&eligible(s,id as EventId,32)&&(id==='lotus'?!s.project.released&&n.idle>=6:id==='circe'||id==='helios'||id==='scylla'?!s.project.released:id==='charybdis'?p.savings>=30:true));if(pool.length&&Math.random()<.55){openEvent(s,pool[0] as EventId);return;}}
    const org=company(s);if(org.hiring?.stage==='waiting'&&org.hiring.due<=s.history.turns){org.hiring.candidates=hireCandidates(s);org.hiring.stage='review';openEvent(s,'hireReview');return;}
    const member=livingTeam(s).sort((a,b)=>a.morale-b.morale)[0];
    if(member&&s.year===1&&s.month===3&&s.week===2&&!s.flags.teamConcern){s.flags.teamConcern=true;openEvent(s,'teamConcern');return}
    if(p.health<40&&eligible(s,'hospital',8)){openEvent(s,'hospital');return}
    if(p.health<34 && !s.flags.illnessRecent && Math.random()<.58){s.flags.illnessRecent=3;openEvent(s,'illness');return}
    if(member && (member.morale<27 || person(member).trust<24) && eligible(s,'leaving',8) && Math.random()<.55){s.flags.leaving=true;company(s).target=member.id;openEvent(s,'leaving');return}
    if(s.year===1&&s.month===3&&s.week===4&&!s.flags.kindness){s.flags.kindness=true;openEvent(s,'kindness');return}
    if((s.year>1||s.month>=5)&&s.history.turns-s.voyage.lastMyth>=6&&Math.random()<(s.history.turns>=48?.20:s.history.turns>=20?.13:.08)){if(openEvent(s,'poseidon'))return}
    if(!s.flags.kindness&&!s.flags.letter && s.project.buzz<25 && s.history.turns>=11 && Math.random()<.09){s.flags.letter=true;openEvent(s,'kindness');return}
    if(s.week===2&&[3,6,9,12].includes(s.month)&&s.history.turns-s.economy.lastSale>=12){const ix=s.catalogue.findIndex(g=>(g.price??9900)>0&&g.age>=3&&s.history.turns-(g.lastSale??-99)>=20);if(ix>=0){s.economy.saleIndex=ix;s.economy.lastSale=s.history.turns;openEvent(s,'sale');return;}}
    if(s.history.turns>=8&&eligible(s,'incident',6)&&Math.random()<(s.catalogue.length>=2?.32:.20)&&openEvent(s,'incident'))return;
    const candidates: [EventId,boolean,number][]=[
      ['firstImpression',!s.project.released&&s.project.progress>=20&&s.project.progress<65,5],
      
      ['qaWarning',s.project.progress>=55&&s.project.bugs>=12,6],
      ['reviewPreview',!s.project.released&&s.project.progress>=65&&s.flags.previewProject!==s.history.projects.length&&s.flags.previewBugs===undefined,4],
      ['previewEcho',s.flags.previewBugs!==undefined&&s.history.turns-(s.flags.eventTurns?.reviewPreview??0)>=2,8],
      ['burnout',p.stress>=75,5],
      ['community',s.project.buzz>=12,5],['review',s.project.released,5],['fan',s.project.buzz>=15,2],['publisher',c.cash<350&&s.flags.publisherProject!==s.history.projects.length,3],['resurgence',s.catalogue.some(g=>g.age>=3&&!g.boost&&!g.revived),1],
      ['latePayment',s.voyage.receivables.length>0,4],['rent',s.phase==='voyage'&&company(s).office!=='home'&&s.history.turns>=48&&s.week===1,2],
    ];
    const pool=candidates.filter(([id,ok])=>ok&&(T.events[id].kind!=='myth'||s.history.turns-s.voyage.lastMyth>=6)&&eligible(s,id,id==='resurgence'?40:['fan','review','community','firstImpression','sirens','qaWarning'].includes(id)?24:16)&&(T.events[id].kind!=='myth'||!s.voyage.discovered.includes(id)));
    if(pool.length&&Math.random()<.58){let r=Math.random()*pool.reduce((sum,x)=>sum+x[2],0);for(const [id,,weight] of pool){r-=weight;if(r<0){openEvent(s,id);return}}}
  }
  function advanceWeek(s:GameState){
    if(!isReady(s))return false;
    if(s.cursor){if(s.cursor.waiting)return false;return runSlot(s);}
    if(s.week>=4)return false;
    s.week++;s.history.turns++;
    const w=s.schedule[s.week-1],forced=(s.flags.hospitalWeeks??0)>0||s.player.health<=15;
    const day=forced?'rest':s.phase==='employed'?'job':w.day==='job'?'develop':w.day;
    s.cursor={slot:'day',action:day,forced,startProgress:s.project.progress,day,waiting:false};return runSlot(s);
  }
  function runSlot(s:GameState){const cur=s.cursor!;
    const appointment=fixedSlot(s,s.week-1,cur.slot);if(appointment){finishAppointment(s,appointment);return true;}
    const forced=cur.forced||s.player.health<=15; if(forced)cur.action='rest';
    if(!forced&&cur.action==='freelance'&&s.phase==='voyage'&&capacity(s).used>=capacity(s).capacity){T.add(s,{kind:'chapter',title:'일감을 찾지 못했다',body:['이번 달에 확보할 수 있는 신규 외주 일감을 모두 소화했다. 거래처에 문의했지만 당장 시작할 작업은 없었다.'],action:{id:'freelance',slot:cur.slot,stage:''}});afterSlot(s,cur);return true;}
    if(s.phase==='drift'){finishAppointment(s,{turn:s.history.turns,slot:cur.slot,kind:'drift',label:cur.slot==='day'?'폐업 후 정리':'생활 정리',forced:true});return true;}
    if(!forced&&s.history.turns-s.economy.lastActionChoice>=2&&s.history.turns-(s.economy.actionTurns[cur.action]??-99)>=8&&Math.random()<(s.catalogue.length>=3?.13:.28)){s.economy.lastActionChoice=s.history.turns;s.economy.actionTurns[cur.action]=s.history.turns;cur.waiting=true;openEvent(s,'actionChoice');return true;}
    finishSlot(s);return true;
  }
  function finishAppointment(s:GameState,appointment:GameState['campaign']['appointments'][number]){const cur=s.cursor!;const p=s.player,q=s.project;let text='';
    if(appointment.kind==='recovery'){p.health=bound(p.health+9);p.stress=bound(p.stress-10);p.fatigue=bound(p.fatigue-15);s.voyage.burnout=bound(s.voyage.burnout-8);text='예정했던 작업은 하지 못했다. 이번 주는 치료와 생활을 정리하는 데 보냈다. 작업 목록은 그대로 남아 있었다.';}
    else if(appointment.kind==='application'){p.fatigue=bound(p.fatigue+5);p.stress=bound(p.stress+3);text='소개 자료와 시연용 빌드를 정리했다. 제출 양식에 맞춰 파일을 다시 만들었다. 게임 자체의 작업은 다음으로 미뤘다.';}
    else if(appointment.kind==='moving'){p.stress=bound(p.stress+6);text='장비를 옮기고 계약을 정리했다. 이번 주의 작업은 코드를 작성하는 일이 아니었다.';}
    else if(appointment.kind==='release'){q.progress=bound(q.progress+8);q.bugs=bound(q.bugs-4);p.fatigue=bound(p.fatigue+10);p.stress=bound(p.stress+5);text='출시 후보 빌드와 상점 페이지를 확인했다. 남은 작업을 하나씩 지웠다.';}
    else if(appointment.kind==='patch'){q.bugs=bound(q.bugs-10);q.quality=bound(q.quality+3);p.fatigue=bound(p.fatigue+7);text='오류 보고를 재현하고 수정 빌드를 배포했다. 예정했던 새 콘텐츠는 미뤘다.';}
    else if(appointment.kind==='oldPatch'){const g=s.catalogue[Number(appointment.ref)];if(g){g.bugs=Math.max(0,(g.bugs??0)-8);if(s.project.released&&g===s.catalogue.at(-1))q.bugs=g.bugs;}p.fatigue=bound(p.fatigue+7);text='이전 작품의 호환성 문제를 확인하고 수정 빌드를 배포했다. 이번 주에는 신작을 만들지 못했다.';}
    else if(appointment.kind==='revision'){p.fatigue=bound(p.fatigue+6);p.stress=bound(p.stress+4);text='의뢰인이 요청한 수정 사항을 반영했다. 기존 계약의 잔금 지급 예정일은 유지된다. 자신의 게임에 쓸 시간이 줄었다.';}
    else if(appointment.kind==='contract'){s.companyState.cash+=Math.round(110*freelanceFactor(s));p.fatigue=bound(p.fatigue+8);p.stress=bound(p.stress+5);text='계약한 작업을 납품했다. 회사 통장에 보수가 들어왔다. 자신의 프로젝트는 이번 주에 거의 열지 못했다.';}
    else {const age=s.history.turns-(s.campaign.driftStart??s.history.turns);if(cur.slot==='day'){text=age<=2?'정산 서류와 남은 계약을 확인했다. 출근할 곳이 없어도 해야 할 일은 줄지 않았다.':'집에서 구인 공고와 남은 생활비를 확인했다. 아직 다음 행선지는 정해지지 않았다.';p.stress=bound(p.stress+(s.voyage.bills.length?3:-2));}else{text='한때 작업실에서 보내던 시간이 이제는 비어 있었다. 늦은 저녁을 먹고 내일의 생활을 생각했다.';p.fatigue=bound(p.fatigue-4);p.health=bound(p.health+2);}}
    completeAppointment(s,appointment);T.add(s,{kind:'chapter',title:appointment.label,body:[text]});afterSlot(s,cur);}
  function finishSlot(s:GameState,choice?:string,check?:CheckResult){const cur=s.cursor!,p=s.player,q=s.project;const neutral={success:true,die:0,total:0,difficulty:0,bonus:0,fatigue:0,nightPenalty:0,label:'',checked:false};
    const beforeSavings=p.savings,beforeCash=s.companyState.cash;const a=action(s,cur.action,cur.slot,choice?(check??neutral):undefined);if(!choice){T.seedAction(s,cur.action,cur.slot,a,cur.forced);}else{const success=check?.success??true;const texts=choiceTexts[cur.action];const variant=choiceScene(s,cur.action,a.before.progress);let text=variant?(choice==='safe'?variant.simple:success?variant.success:variant.fail):texts[choice==='safe'?2:success?0:1];
      if(choice==='help'){text=success?(variant?.help??'도윤과 오류가 나는 조건을 하나씩 대조했다. 혼자서는 놓쳤던 부분을 찾아 함께 수정했다.'):(variant?.helpFail??'도윤도 원인을 찾지 못했다. 두 사람이 작성한 코드의 경계부터 다시 확인하기로 했다.');if(success)s.companyState.trust=bound(s.companyState.trust+3);}
      if(livingTeam(s).length)text=text.replaceAll('도윤',livingTeam(s)[0].name);
      if(cur.action==='rest'){if(choice==='careful'){p.bonds=bound(p.bonds+3);p.isolation=bound(p.isolation-3);send(s,'친구','연락 줘서 고마워. 다음에 시간 되면 밥 먹자.');}else p.fatigue=bound(p.fatigue-4);}
      if(cur.action==='freelance'&&choice==='careful'&&success&&a.checked){if(s.economy.freelanceAccount==='company'&&s.phase==='voyage')s.companyState.cash+=15;else p.savings+=15;}
      if(cur.action==='develop'&&choice==='safe')q.debt=bound(q.debt+3);if(success&&choice!=='safe'&&['develop','fix'].includes(cur.action))q.debt=bound(q.debt-4);
      T.add(s,{kind:'chapter',title:variant?`${variant.title} · 결과`:cur.action==='rest'?'비워 둔 시간 · 결과':'선택의 결과',body:[text],delta:cur.action==='freelance'?a.delta.split(' · ').filter(d=>!d.startsWith('개인 저축')&&!d.startsWith('회사 자금')).concat(p.savings!==beforeSavings?`개인 저축(만원) ${p.savings-beforeSavings>0?'+':''}${p.savings-beforeSavings}`:[],s.companyState.cash!==beforeCash?`회사 자금(만원) ${s.companyState.cash-beforeCash>0?'+':''}${s.companyState.cash-beforeCash}`:[]).join(' · '):a.delta,check:check,action:{id:cur.action,slot:cur.slot,stage:''}});}
    afterSlot(s,cur);}
  function afterSlot(s:GameState,cur:NonNullable<GameState['cursor']>){qsync(s);
    if(cur.slot==='day'){s.cursor={...cur,slot:'night',action:s.schedule[s.week-1].night,waiting:false};return;}
    s.cursor=null;if(s.flags.hospitalWeeks)s.flags.hospitalWeeks--;
    weeklyCrew(s);qsync(s);
    T.milestones(s,cur.startProgress,s.project.progress);weeklyEconomy(s);weekPressure(s);socialWeek(s);characterWeek(s);settleApplications(s);narrativeWeek(s,cur);forceRecovery(s);T.chapterEcho(s);maybeRandomEvent(s);if(!s.pending&&!s.narrative.postCard)maybeCloseMonth(s);
  }
  function qsync(s:GameState){s.project.stability=100-s.project.bugs;if(s.project.released&&s.catalogue.length){const g=s.catalogue.at(-1)!;g.quality=s.project.quality;g.buzz=s.project.buzz;g.bugs=s.project.bugs;}}
  function maybeCloseMonth(s:GameState){if(!s.cursor&&s.week===4&&!s.flags.monthSettled&&!s.pending&&!s.ending&&!s.narrative.postCard) closeMonth(s)}
  function closeMonth(s:GameState){
    s.flags.monthSettled=true;
    const p=s.player,c=s.companyState,proj=s.project;
    const active=livingTeam(s).length;
    const e=s.economy;let income=0;
    for(const [index,g] of s.catalogue.entries()){
      const elapsed=g.releasedTurn===undefined?4:Math.min(4,Math.max(0,s.history.turns-g.releasedTurn));if(elapsed===0)continue;const base=Math.max(0,Math.floor((g.quality*1.2+g.buzz*1.6)*(g.pattern==='word'?(g.age<4?.35+g.age*.17:Math.pow(.64,g.age-3)):g.pattern==='slow'?Math.pow(.78,g.age)*.30:Math.pow(.52,g.age))+rand(-8,9)*Math.pow(.8,g.age)+(g.boost??0)));
      g.boost=Math.floor((g.boost??0)*.35);g.age++;const batch=salesBatch(s,g,Math.round(base*elapsed/4),g.saleDiscount??0);g.saleDiscount=0;queueSales(s,g.title,batch.net,batch.tax);income+=batch.net-batch.tax;
      if(index===s.catalogue.length-1&&proj.released){proj.totalSales=g.totalSales??0;proj.monthsSinceRelease=g.age-1;}
      if(batch.units>0)T.add(s,{kind:'note',title:`판매 보고 · ${g.title}`,body:[`${batch.units}장 ${g.price===0?'다운로드':'판매'} · 환불 ${batch.refund}장. 다음 달 정산 예정 ${batch.net-batch.tax}만 원.`]});
    }
    if(c.cash<0){bill(s,'회사 운영 미납','company',-c.cash);c.cash=0;}if(p.savings<0){bill(s,'개인 생활 미납','personal',-p.savings);p.savings=0;}payBills(s);
    s.voyage.stableMonths=s.voyage.bills.length===0&&p.health>=45&&p.savings>=150&&c.cash>=companyBudget(s)*3+s.economy.retirementReserve&&s.campaign.loanBalance===0?s.voyage.stableMonths+1:0;if(s.voyage.stableMonths>=2&&s.wreck85&&!s.wreck85.confirmed)delete s.wreck85;
    if(s.voyage.bills.length)T.add(s,{kind:'note',title:'납부하지 못한 비용',body:[s.voyage.bills.map(b=>`${b.label}: ${b.amount}만 원`).join('\n')],delta:'미납 내역은 다음 주에도 남습니다.'});
    const lines=s.voyage.bills.length?['청구서의 납부 기한이 지났다. 지워지지 않은 금액을 다음 달로 옮겼다.','이번 달 장부에는 납부하지 못한 비용이 남았다. 전화가 울릴 때마다 화면부터 확인했다.']:c.cash<companyBudget(s)?['다음 달 임대료를 내고 나면 남는 돈이 많지 않았다.','장부를 닫기 전에 다음 달에 나갈 돈부터 적었다.']:['청구서와 입금 내역을 대조했다. 이번 달의 비용은 모두 처리했다.','장부의 마지막 줄에 날짜를 적었다. 다음 달에도 불을 켤 수 있을 것 같았다.','이번 달을 지나왔다. 통장에 남은 돈을 보고 새 일정표를 펼쳤다.'];
    T.add(s,{kind:'chapter',title:'월말 정산',body:[lines[(s.year*12+s.month)%lines.length]],delta:`회사 비용 ${e.monthCompany}만 원 · 개인 비용 ${e.monthPersonal}만 원 · 판매 정산 입금 ${e.monthIncome}만 원 · 신규 판매 정산 예정 ${income}만 원`});e.monthCompany=0;e.monthPersonal=0;e.monthIncome=0;
    if(!proj.released && s.flags.promiseMonth && !s.flags.promiseEcho && s.year*12+s.month>=s.flags.promiseMonth+2){
      s.flags.promiseEcho=true;
      T.add(s,{kind:'dialogue',speaker:active?livingTeam(s)[0].name:'오래된 기억',body:[active?`“대표님, 전에 올해 안에 출시한다고 하셨죠.” ${livingTeam(s)[0].name}은 말을 아꼈다. 그 약속이 아직 공중에 떠 있었다.`:'문득 예전에 했던 말이 떠올랐다. “올해 안에는 꼭 출시하자.” 그 말은 아직 이뤄지지 않았다.']});
    }
    if(s.flags.illnessRecent) s.flags.illnessRecent--;
    if(s.flags.poseidonRecent) s.flags.poseidonRecent--;
    if(p.savings<0){chg(s,p,'stress',8);T.add(s,{kind:'note',body:['개인 통장이 마이너스가 되었다. 다음 달에는 어떻게든 생활비를 마련해야 한다.'],delta:'스트레스 +8'});}
    if(finalWreckDue(s))openEvent(s,'shipwreck');else if(crisisDue(s))openEvent(s,'crisis');
  }
  function nextMonth(s:GameState){
    if(!isReady(s)||s.cursor||s.week!==4||!s.flags.monthSettled)return false;
    s.week=0;s.month++;if(s.month>12){s.month=1;s.year++}
    s.flags.monthSettled=false;
    s.schedule=clone(s.phase==='employed'?[{day:'job',night:'rest'},{day:'job',night:'rest'},{day:'job',night:'study'},{day:'job',night:'rest'}]:D.DEFAULT_SCHEDULE);
    capacity(s);const oldMarket=s.campaign.market;s.campaign.market=shiftMarket(s);if(oldMarket!==s.campaign.market)send(s,'인디게임 업계 소식',`최근 ${s.campaign.market} 장르의 수요가 높습니다. 경쟁작도 늘고 있습니다.`);
    s.campaign.appointments=s.campaign.appointments.filter(a=>a.turn>s.history.turns);forceRecovery(s);
    T.add(s,{kind:'chapter',title:`${T.date(s)} · 새로운 달`,body:[season(s)]});
    return true;
  }
  function choose(s:GameState,choice:string){
    const id=s.pending;if(!id)return false;
    if(id==='launch'){const [price,discount='0']=choice.split(':').map(String);if(!/^\d+$/.test(price)||!/^\d+$/.test(discount)||!PRICES.includes(Number(price))||!DISCOUNTS.includes(Number(discount)))return false;s.pending=null;const ok=release(s,Number(price),Number(discount));if(!ok)s.pending=id;else maybeCloseMonth(s);return ok;}
    const p=s.player,c=s.companyState,q=s.project;
    const e=T.eventFor(s,id),stormDetail=s.economy.poseidonCurrent??undefined,option=choicesFor(s,e,id).find(x=>x.id===choice);if(!option||option.lock)return false;if(s.myth&&!s.economy.mythRevealed&&!revealMyth(s))return false;
    const check=option.check?performCheck(s,option.check.ability,option.check.difficulty,id==='actionChoice'?s.cursor?.slot:undefined):undefined;
    s.pending=null;s.myth=null;s.economy.mythRevealed=false;delete s.narrative.refusal85;
    let text='',delta='';
    if(check&&!check.success&&['circe','lotus','sirens','helios'].includes(id)&&['refuse','recover','stay'].includes(choice)){T.add(s,{kind:'chapter',title:'결정을 내리지 못했다',body:['다른 길을 택하려 했지만 지금의 상황에서는 결정을 실행하기 어려웠다. 제안을 다시 검토해야 했다.'],check});s.pending=id;s.narrative.refusal85=id;return true;}
    if(id==='actionChoice'){finishSlot(s,choice,check);return true;}
    if(id==='hireReview'||id==='officeMove'||id==='staffExit'){const a=company(s);if(id==='hireReview'&&a.hiring){if(choice==='review'){a.hiring.stage='choose';s.pending=id;return true;}const candidate=a.hiring.candidates.find(x=>x.id===choice);if(candidate){c.cash-=100;person(candidate).joined=s.history.turns;c.team.push(candidate);if(livingTeam(s).length>=3&&c.cash<companyBudget(s)*3)company(s).risk={turn:s.history.turns+8,cost:companyBudget(s)};text=`${candidate.name}의 첫 출근이었다. 새로운 자리와 계정을 준비했다. 월 급여 ${person(candidate).salary}만 원을 약속했다.`;}else text='이번에는 채용하지 않기로 했다.';delete a.hiring;}else if(id==='officeMove'&&a.move){if(choice==='move'&&moveOffice(s,a.move)){text=`${offices[a.office].name}에서 다음 작업을 시작하기로 했다. 회사 이름과 작품은 그대로 남았다.`;}else text='기존 작업 공간을 유지하기로 했다.';delete a.move;}else if(id==='staffExit'){const member=livingTeam(s).find(x=>x.id===a.target);if(choice==='exit'&&member){depart(s,member,'layoff');text=`${member.name}과 마지막 정산을 마쳤다. ${livingTeam(s).length?'남은 사람들과 업무를 다시 나눴다.':'이제 대표 혼자 회사를 운영한다. 자택 개발로 전환할 수 있다.'}`;}else text='고용 관계를 유지하기로 했다.';delete a.target;}T.add(s,{kind:'chapter',title:'회사의 결정',body:[text]});remember(s,`company-${id}-${s.storyIndex}`,'회사의 결정',text,3);maybeCloseMonth(s);return true;}

    if(check&&!check.success&&!['calypso','shipwreck','jobSearch','finalRoute','leaving','scylla','charybdis','polyphemus','aeolus','circe','sirens','lotus','helios'].includes(id)){p.stress=bound(p.stress+4);T.add(s,{kind:'chapter',title:'뜻대로 되지 않았다',body:[id==='publisher'?'계약 조건을 조정해 달라고 요청했지만 상대는 원안을 고수했다. 이번에는 계약하지 않기로 했다.':id==='rent'?'임대인은 비용을 낮추기 어렵다고 답했다. 기존 조건이 그대로 남았다.':id==='latePayment'?'담당자는 지급일을 확답하지 않았다. 생활비 계획을 다시 확인했다.':id==='teamConcern'?'도윤에게 상황을 설명하려 했지만 대화가 엇갈렸다. 다음에 작업 목록을 함께 살펴보기로 했다.':'원했던 답변을 얻지 못했다. 이번 대화에서 합의할 수 있는 것은 많지 않았다.'],check,delta:'스트레스 증가'});maybeCloseMonth(s);return true;}
    if(id==='teamConcern'){
      if(choice==='promise'){chg(s,c,'trust',6);s.flags.promiseMonth=s.year*12+s.month;text='“올해 안에는 반드시.” 당신은 그렇게 대답했다. 도윤은 고개를 끄덕였다. 이제 그 말은 둘 사이의 약속이 되었다.';delta='팀 신뢰 +6'}
      if(choice==='truth'){chg(s,c,'trust',9);text='“솔직히 나도 장담 못 해.” 당신이 말하자 도윤은 잠시 침묵했다. 그러더니 의자를 당겨 앉았다. “그럼 어디가 제일 문제인지 같이 봐요.”';delta='팀 신뢰 +9'}
      if(choice==='rest'){chg(s,p,'health',9);chg(s,c,'trust',7);text='“그럼 내일은 쉬자.” 도윤은 눈을 크게 떴다. “대표님, 그거 녹음해도 돼요?” 오랜만에 둘 다 웃었다.';delta='건강 +9 · 팀 신뢰 +7'}
    } else if(id==='illness'){
      if(choice==='rest'){chg(s,p,'health',22);chg(s,p,'stress',-17);text='당신은 며칠 동안 연락을 줄이고 치료와 회복에 집중했다. 일정은 늦어졌지만, 돌아온 뒤에는 전보다 화면을 오래 바라볼 수 있었다.';delta='건강 +22 · 스트레스 −17'}
      if(choice==='delegate'){chg(s,p,'health',12);if(livingTeam(s).length)chg(s,c,'trust',7);text=livingTeam(s).length?'동료에게 일을 맡겼다. 혼자만의 항해가 아니었다.':'맡길 사람이 없었다. 작업을 멈추고 치료를 받았다.';delta='건강 +12'}
      if(choice==='push'){chg(s,p,'health',-9);chg(s,p,'stress',14);chg(s,q,'progress',3);text='당신은 몸을 조금 더 혹사하며 일을 이어갔다. 몇 줄의 코드가 늘었지만, 이 선택을 계속할 수는 없을 것 같았다.';delta='건강 −9 · 스트레스 +14 · 진척 +3'}
    } else if(id==='leaving'){
      const t=livingTeam(s).find(x=>x.id===company(s).target)??livingTeam(s)[0];
      if(choice==='ask'&&t&&check?.success&&c.cash>=120){chg(s,c,'trust',3);chg(s,t,'morale',22);person(t).trust=bound(person(t).trust+8);text=`${t.name}은 오래 생각한 끝에 조금 더 함께하기로 했다.`;delta='퇴사 보류 · 팀 사기 +12'}
      else{if(t){depart(s,t,'quit');text=`${t.name}은 마지막 작업 파일을 정리하고 인사를 건넸다. ${livingTeam(s).length?'남은 동료들과 일정을 다시 짜야 했다.':'이제 혼자였다. 작업실을 정리해도 회사는 계속 운영할 수 있다.'}`;delta='팀원 1명 퇴사';}delete company(s).target;}
    } else if(id==='kindness'){
      if(choice==='reply'){chg(s,p,'bonds',5);chg(s,q,'buzz',3);text='당신은 길게 답장을 썼다. 다음 날, 그 사람은 친구에게도 게임을 소개하겠다고 했다. 세상은 아직 전부 등을 돌린 것은 아니었다.';delta='인간관계 +5 · 인지도 +3'}
      else{chg(s,p,'stress',-4);text='당신은 그 메시지를 별표 표시했다. 마음이 무너지는 날에 다시 읽어보려고.';delta='스트레스 −4'}
    } else if(id==='poseidon'){text=resolveStorm(s);
    } else if(id==='incident'){text=resolveIncident(s,choice);
    } else if(id==='sale'){const g=s.catalogue[s.economy.saleIndex];if(g){g.lastSale=s.history.turns;g.saleDiscount=choice==='skip'?0:Number(choice);}text=choice==='skip'?'이번 할인 행사는 넘기기로 했다.':`할인율 ${choice}%로 참가 신청했다.`;
    } else if(id==='crisis'){text=rescue(s,choice);}
    else if(id==='grant'){text=decideOffer(s,choice==='apply');}
    else if(id==='contract'){if(choice==='accept'){const n=reserve(s,'contract','계약 외주 납품',2,false,true);text=n===2?'다음 달 두 주의 낮을 외주에 쓰기로 했다. 납품하면 약속한 보수를 받는다.':'확보할 수 있는 일정만큼 계약했다.';}else text='이번 계약은 받지 않기로 했다.';}
    else if(id==='deadline'){if(choice==='delay'){s.campaign.delays++;s.campaign.releaseDue=s.history.turns+4;q.expectation=bound(q.expectation-8);send(s,'게임 스토어','출시 일정이 변경되었습니다.');text='출시 연기를 공지했다. 기다리는 사람들에게 사과했다.';}else if(choice==='cut'){q.content=bound(q.content-15);q.autonomy=bound(q.autonomy-8);q.progress=100;s.campaign.releaseDue=null;text='남은 콘텐츠를 줄였다. 출시할 수 있는 범위는 이제 완성되었다.';}else{reserve(s,'release','출시 준비',1,false);s.campaign.releaseDue=s.history.turns+2;text='다음 주는 출시 후보 빌드를 준비하기로 했다.';}}
    else if(id==='shipwreck'){if(choice==='shrink'){s.wreck85={attempts:s.wreck85?.attempts??0,until:s.history.turns+4};T.add(s,{kind:'chapter',title:'작은 배',body:['회사를 닫는 대신 규모를 줄일 방법을 다시 확인하기로 했다.']});if(livingTeam(s).length)openEvent(s,'scylla');else{company(s).move='home';openEvent(s,'officeMove');}return true;}if(choice==='continue'&&check?.success){const attempts=(s.wreck85?.attempts??0)+1;s.wreck85={attempts,until:s.history.turns+4};p.motivation=bound(p.motivation+12);remember(s,`wreck-reprieve-${s.history.turns}`,'한 번 더 항해한다','폐업을 유예했다. 빚은 남았지만 다시 일을 구하고 작품을 완성할 시간을 얻었다.',4);T.add(s,{kind:'chapter',title:'한 번 더',body:['정리 서류를 다시 서랍에 넣었다. 아직 돈이 들어온 것은 아니었다. 앞으로 네 주 동안 할 수 있는 일을 다시 적었다.'],check});maybeCloseMonth(s);return true;}if(choice!=='end'){s.wreck85={attempts:s.wreck85?.attempts??0,until:0,confirmed:true};s.pending='shipwreck';T.add(s,{kind:'chapter',title:'마지막 정리',body:['정산해야 할 비용과 남은 파일을 확인했다. 더 이상 작성할 일정표는 없었다. 이제 결정을 실행할 때였다.'],check});return true;}delete s.wreck85;closeStudio(s);s.phase='drift';s.campaign.driftStart=s.history.turns;s.campaign.appointments=[];for(const a of s.campaign.applications)if(a.status==='preparing'||a.status==='submitted')a.status='cancelled';s.campaign.releaseDue=null;text=company(s).office==='home'?'집에서 마지막 사업 정리 서류를 작성했다. 사업은 끝났지만 프로젝트 파일은 남아 있었다. 앞으로 몇 주는 남은 계약과 생활을 정리해야 한다.':'작업실 열쇠를 돌려주었다. 회사의 문은 닫혔지만 프로젝트 파일은 남아 있었다. 앞으로 몇 주는 남은 계약과 생활을 정리해야 한다.';}
    else if(id==='calypso'){s.campaign.gate=true;
      if(choice==='stay'||check&&!check.success){if(s.economy.safeRoute)closeStudio(s);s.phase='calypso';s.ending='calypso';text='제12조를 다시 읽었다. 독립 게임 제작과 배포를 금지한다는 문구였다. 계약서에 이름을 적었다. 바다는 이제 조용했다.';s.voyage.messages.forEach(m=>m.read=true);}
      else{s.voyage.rejectedCalypso=true;if(s.economy.safeRoute){text='거절의 답장을 보냈다. 내일도 자신의 게임을 만들 것이다. 지켜 온 배는 여전히 바다 위에 있었다.';}else{text='거절의 답장을 보냈다. 손이 떨렸다. 아직 어디로 갈지는 정하지 못했다.';}}}
    else if(id==='finalRoute'){if(choice==='job'){text='부업을 허용하는 채용 공고를 찾아보기로 했다.';}else if(choice==='end'){s.ending='shipwreck';text='당분간 개발을 멈추기로 했다. 이제 생활을 정리할 시간이다.';}else if(check&&!check.success){text='지금 가진 자원으로는 그 계획을 실행하기 어려웠다. 다른 길을 생각해 보기로 했다.';}else{s.phase=choice==='studio'?'voyage':choice==='freelance'?'freelancer':'solo';s.ending=choice==='studio'?(q.autonomy<45?'golden':'ithaca'):'harbor';text=choice==='studio'?'새로운 팀을 준비한다. 이번에는 이전과 다른 방식으로 시작할 것이다.':'작은 규모로 창작을 이어가기로 했다. 회사가 없다고 해서 게임을 만들지 못하는 것은 아니었다.';}}
    else if(id==='jobSearch'){if(choice==='back'){text='다른 삶을 다시 생각하기로 했다.';}else{s.campaign.jobAttempts.push(choice);if(check?.success){s.phase='employed';s.voyage.salary=choice==='high'?300:choice==='part'?125:220;s.voyage.employer=choice==='high'?'블루픽셀':choice==='part'?'스튜디오 노을':'모노소프트';s.ending='night';text='개인 프로젝트를 계속해도 된다는 조건을 서면으로 확인했다. 낮에는 회사에서 일하고 밤에는 자신의 게임을 만들 것이다.';}else{text='채용 결과 메일을 받았다. 이번에는 함께하지 못한다는 내용이었다.';p.confidence=bound(p.confidence-4);}}}
    else if(id==='penelope'){p.motivation=bound(p.motivation+18);p.confidence=bound(p.confidence+10);p.isolation=bound(p.isolation-12);s.voyage.hope=bound(s.voyage.hope+20);text=choice==='reply'?'오래된 이유 옆에 지금의 자신이 하고 싶은 말을 적었다.':'최초의 문장을 그대로 남겨 두었다. 이제는 그때와 다른 의미로 읽혔다.';delta='의욕 · 희망 회복';}
    else if(id==='nausicaa'){if(choice==='accept'){s.voyage.support=true;p.savings+=45;s.voyage.hope=bound(s.voyage.hope+12);text='빈 책상과 단기 작업을 소개받았다. 빚이 사라진 것은 아니었다. 그래도 잠시 숨을 돌릴 공간이 생겼다.';delta='개인 저축 +45만 원 · 개인 개발 고정비 지원';}else text='고맙다고 답했다. 그 연락을 잊지 않기로 했다.';}
    else if(id==='scylla'){if(choice==='assist'){if(check?.success){q.progress=bound(q.progress+6);c.trust=bound(c.trust+4);text='동료의 제안을 적용했다. 기능도 고용도 유지한 채 작업을 이어갈 수 있었다.';}else{text='다른 해결책을 찾으려 했으나 일정 단축에 실패했다. 다시 남길 것을 검토해야 했다.';s.pending='scylla';s.narrative.refusal85='scylla';T.add(s,{kind:'chapter',title:'다른 방법',body:[text],check});return true;}}else if(choice.startsWith('crew:')){const member=livingTeam(s).find(x=>x.id===choice.slice(5));if(!member)return false;depart(s,member,'layoff');text=`${member.name}과 고용 관계를 정리했다. 남은 회사의 운영비를 다시 계산했다.`;}else if(choice==='cut'){q.progress=bound(q.progress+8);q.content=bound(q.content-12);q.autonomy=bound(q.autonomy-8);text='작업 목록에서 오래 기다렸던 기능을 지웠다. 나머지 부분은 끝낼 수 있을지도 몰랐다.';}else{const amount=Math.min(60,p.savings);p.savings-=amount;c.cash+=amount;q.progress=bound(q.progress+(check?.success?8:1));p.stress=bound(p.stress+8);text=check?.success?'남은 자금을 투입하고 범위를 유지했다. 이번에는 작업을 조금 더 진행할 수 있었다.':'남은 자금을 투입했지만 예상했던 만큼 개발을 진행하지 못했다.';}}
    else if(id==='charybdis'){if(choice==='reduce'){const before=q.content;text=rescue(s,'reduce');if(q.content<before)s.narrative.resolved.scylla='cut';}else{const amount=Math.min(60,Math.max(0,p.savings));p.savings-=amount;c.cash+=amount;q.progress=bound(q.progress+(check?.success?8:1));p.stress=bound(p.stress+8);text='남은 자금을 투입했다. 그 돈이 시간을 조금 더 사 주기를 바랐다.';}}
    else if(id==='lotus'){if(choice==='recover'){s.voyage.avoidance=bound(s.voyage.avoidance-10);text='장기 계약을 연장하지 않기로 했다. 다음 달에 확보할 수 있었던 보수는 포기했다. 오래된 프로젝트를 다시 열 시간을 마련했다.';}else{const booked=reserve(s,'contract','정기 외주 계약',4,false,true);s.voyage.avoidance=bound(s.voyage.avoidance+8);p.stress=bound(p.stress-10);text=`장기 외주를 받아들였다. 다음 달 낮 ${booked}회는 확정된 계약에 쓰기로 했다. 보수는 납품할 때마다 지급된다.`;}}
    else if(id==='circe'){if(choice==='accept'||choice==='negotiate'&&check?.success){const amount=choice==='accept'?1100:650;c.cash+=amount;q.autonomy=bound(q.autonomy-(choice==='accept'?32:12));q.progress=bound(q.progress-(choice==='accept'?8:4));p.stress=bound(p.stress-15);s.flags.publisherProject=s.history.projects.length;s.flags.publisherRate=choice==='accept'?.30:.20;text=`제작비 ${amount}만 원이 입금되었다. 당장 밀린 비용을 지급할 수 있게 됐다. 수정할 기획서와 수익 배분 조건은 남아 있었다.`;payBills(s);}else{text='계약서에 서명하지 않았다. 기존 기획은 남았지만 다음 달의 비용은 여전히 마련해야 했다.';}}
    else if(id==='polyphemus'){if(choice==='scale'){c.reputation=bound(c.reputation+2);text='사실을 확인할 자료만 공개했다. 모든 사람이 납득하지는 않았지만 더 강한 말을 보태지는 않았다.';}else{q.buzz=bound(q.buzz+(check?.success?12:3));p.stress=bound(p.stress+8);text=check?.success?'반박 글에 지지가 쌓였다. 자신의 이름으로 마지막 댓글을 남겼다.':'논쟁은 길어졌고 의도한 설명보다 이름이 더 널리 퍼졌다.';}}
    else if(id==='sirens'&&choice==='limit'){q.buzz=bound(q.buzz+5);p.stress=bound(p.stress-2);text='조사할 시간을 정하고 그 기간이 지나면 현재 기획으로 돌아오기로 했다. 새 기능은 한 가지까지만 검토한다.';}
    else if(id==='aeolus'){if(choice==='repair'&&check?.success){c.cash+=750;c.trust=bound(c.trust+8);payBills(s);text='최종 검토를 통과했다. 계약금 750만 원이 입금되었다. 아직 바람은 우리 편이었다.';remember(s,`wind-${s.history.turns}`,'좋은 바람',text,4);s.narrative.resolved.aeolus='secured';}else if(choice==='accept'){text='현재 조건으로는 책임 있게 납품하기 어렵다고 판단했다. 계약 전에 협의를 종료했다.';}else{p.stress=bound(p.stress+9);text='최종 계약을 진행하지 않겠다는 메일이 왔다. 지급받을 줄 알았던 750만 원은 입금되지 않았다. 예산표에서 밀린 급여를 지급할 계획부터 지웠다.';}}
    else {
      const outcome=resolveExtra(s,id,choice);if(outcome){text=outcome.text;delta=outcome.delta;}
    }
    if(id==='latePayment'&&s.voyage.receivables.length){const r=s.voyage.receivables[0];if(choice==='wait')r.due+=2;else{const n=Math.min(8,r.amount);if(r.owner==='company'&&s.phase==='voyage')c.cash+=n;else p.savings+=n;r.amount-=n;s.voyage.receivables=s.voyage.receivables.filter(r=>r.amount>0);text=`잔금 중 ${n}만 원을 먼저 지급받았다. 남은 돈은 예정일에 받기로 했다.`;}}
    if(id==='hospital'&&choice==='admit')reserve(s,'recovery','입원 및 요양',2,true);if(id==='burnout'&&choice==='rest')reserve(s,'recovery','업무 중단 / 요양',2,true);if(id==='lotus'&&choice==='recover'&&s.flags.hospitalWeeks)reserve(s,'recovery','요양',2,true);if(id==='qaWarning'&&choice==='self')reserve(s,'patch','긴급 오류 수정',1,false);if(id==='sirens'&&choice==='follow')reserve(s,'release','추가 기능 구현',1,false);
    if(check?.success&&check.label==='화술')p.speech=bound(p.speech+1);if(id==='family'){p.family=bound(p.family+(choice==='honest'?4:choice==='hide'?-3:-5));s.voyage.familyTrust=bound(s.voyage.familyTrust+(choice==='honest'?4:-3));}if(id==='friends')p.friends=bound(p.friends+(choice==='talk'?3:choice==='leave'?-5:-2));if(id==='incident'&&s.project.released&&s.catalogue.length){const g=s.catalogue.at(-1)!;q.buzz=g.buzz;q.bugs=g.bugs??q.bugs;}qsync(s);

    if(['circe','lotus','helios','aeolus','sirens'].includes(id))for(const member of livingTeam(s)){const info=person(member);const commercial=id==='circe'&&choice==='accept'||id==='lotus'&&choice==='avoid'||id==='sirens'&&choice==='follow';const change=info.trait==='창작자형'?(commercial?-6:3):info.trait==='안정추구형'?(commercial?5:c.cash<companyBudget(s)?-4:1):0;member.morale=bound(member.morale+change);if(id==='aeolus')info.trust=bound(info.trust+(choice==='repair'&&check?.success?6:-5));if(id==='helios'&&choice==='take')info.trust=bound(info.trust-4);}
    if(text) T.add(s,{kind:'chapter',title:'당신의 선택',body:[text],delta,speaker:e.sender,check});
    if(e.image){const card:CardId=id==='scylla'&&choice==='keep'?'charybdis':id==='charybdis'&&choice==='reduce'?'scylla':e.image;const actual=id==='scylla'&&choice==='keep'?'risk':id==='charybdis'&&choice==='reduce'?'cut':choice;
      const realized=id==='poseidon'||id==='shipwreck'||id==='penelope'||id==='calypso'&&s.ending==='calypso'||id==='nausicaa'&&choice==='accept'||id==='helios'&&choice==='take'||id==='sirens'&&choice==='follow'||id==='polyphemus'&&choice==='push'||id==='aeolus'&&choice==='repair'&&!check?.success||id==='scylla'&&(choice==='cut'||choice.startsWith('crew:'))||id==='charybdis'&&choice==='reduce'&&s.narrative.resolved.scylla==='cut';
      if(realized){mythMemory(s,card,actual,text,check?.success,stormDetail);if(afterChoice.has(id)&&!s.voyage.discovered.includes(card)){s.cardReady85=id==='shipwreck';s.narrative.postCard=card;}}
      else {s.narrative.resolved[e.image]=id==='aeolus'&&choice==='repair'&&check?.success?'secured':actual;remember(s,`choice-${id}-${s.history.turns}`,e.title,text,4,undefined,actual);if(id==='circe'&&choice==='accept')company(s).circe={turn:s.history.turns+2,project:s.history.projects.length};if(id==='lotus'&&choice!=='recover')company(s).lotus={turn:s.history.turns+4,progress:q.progress};if((id==='scylla'&&choice==='keep'||id==='charybdis'&&choice==='risk'))company(s).risk={turn:s.history.turns+4,cost:companyBudget(s)};}}
    else if(['leaving','kindness','grant','crisis','fan','resurgence','review','teamConcern','hospital','finalRoute','jobSearch'].includes(id)&&text)remember(s,`event-${id}-${s.history.turns}-${choice}`,e.title,text,id==='leaving'||id==='kindness'?4:2,undefined,choice);
    if(id==='calypso'&&!s.ending){const next=s.economy.safeRoute?'penelope':'nausicaa';if(s.economy.safeRoute)s.narrative.afterPenelope=true;if(s.narrative.postCard)s.afterReveal85=next;else openEvent(s,next);return true;}
    if(id==='nausicaa'){s.narrative.afterPenelope=true;if(s.narrative.postCard)s.afterReveal85='penelope';else openEvent(s,'penelope');return true;}
    if(id==='penelope'&&s.narrative.afterPenelope){s.narrative.afterPenelope=false;if(s.economy.safeRoute){s.ending='ithaca';text='지켜 온 회사에서 다음 작품을 준비하기로 했다.';}else{if(s.narrative.postCard)s.afterReveal85='finalRoute';else openEvent(s,'finalRoute');return true}}
    if(id==='finalRoute'&&!s.ending){if(check&&!check.success){s.campaign.jobAttempts.push('route-'+choice);}openEvent(s,choice==='job'?'jobSearch':'finalRoute');return true}
    if(id==='jobSearch'&&!s.ending){openEvent(s,choice==='back'?'finalRoute':'jobSearch');return true}
    if(s.ending){for(const member of s.companyState.team){const info=person(member);remember(s,`crew-history-${member.id}`,'함께했던 사람',`${member.name}과 ${(info.left??s.history.turns)-info.joined}주를 함께했다. ${info.works.length?`함께 작업한 작품은 ${info.works.join(', ')}이었다. `:''}${member.active?'마지막까지 같은 회사에서 일했다.':'각자의 길을 걷게 되었다.'}`,4);}s.ending85='intro';remember(s,'ending','마지막 행선지',text,6);T.add(s,{kind:'chapter',title:'항해의 끝 · 에필로그',body:epilogue(s)});return true}
    maybeCloseMonth(s);return true;
  }
  function transfer(s:GameState){if(!isReady(s)||s.cursor||s.phase!=='voyage'||s.player.savings<100)return false;s.player.savings-=100;s.companyState.cash+=100;T.add(s,{kind:'note',title:'당신의 결정',body:['당신은 개인 통장에서 회사 통장으로 100만 원을 옮겼다. 회사는 조금 더 버틸 수 있게 됐지만, 생활은 그만큼 불안해졌다.'],delta:'개인 저축 −100만 원 · 회사 자금 +100만 원'});return true}
  function recruit(s:GameState){if(!isReady(s)||s.cursor||s.phase!=='voyage'||!offerHire(s))return false;T.add(s,{kind:'chapter',title:'채용 공고',body:['채용 공고를 올렸다. 지원서가 도착하기까지는 시간이 필요하다.'],delta:'채용 공고 비용 −15만 원'});return true;}
  function requestMove(s:GameState,o:Office){if(!isReady(s)||s.cursor||s.phase!=='voyage'||!offices[o]||company(s).office===o||livingTeam(s).length>offices[o].max||(s.companyState.cash<offices[o].move&&offices[o].rent>=offices[company(s).office].rent))return false;company(s).move=o;return openEvent(s,'officeMove');}
  function requestExit(s:GameState,id:string){if(!isReady(s)||s.cursor||s.phase!=='voyage'||!livingTeam(s).some(x=>x.id===id))return false;company(s).target=id;return openEvent(s,'staffExit');}
  function assign(s:GameState,id:string,task:Work){const c=livingTeam(s).find(x=>x.id===id);if(!isReady(s)||s.cursor||s.phase!=='voyage'||!c||!workNames[task])return false;person(c).nextTask=task;return true;}
  function talk(s:GameState,id:string){const c=livingTeam(s).find(x=>x.id===id);if(!isReady(s)||s.cursor||s.phase!=='voyage'||!c||s.history.turns-person(c).lastTalk<4)return false;const p=person(c);p.lastTalk=s.history.turns;p.trust=bound(p.trust+5);c.morale=bound(c.morale+8);s.player.fatigue=bound(s.player.fatigue+3);T.add(s,{kind:'dialogue',speaker:c.name,body:[`업무에 관해 ${c.name}과 이야기했다. ${c.morale<45?'지금처럼 계속 일하기는 어렵다는 말을 들었다.':'서로 다음 달의 계획을 확인했다.'}`]});return true;}
  function raise(s:GameState,id:string){const c=livingTeam(s).find(x=>x.id===id);if(!isReady(s)||s.cursor||s.phase!=='voyage'||!c||s.history.turns-person(c).lastRaise<12||s.companyState.cash<companyBudget(s)+20)return false;const p=person(c);p.lastRaise=s.history.turns;p.salary+=20;p.trust=bound(p.trust+5);c.morale=bound(c.morale+12);T.add(s,{kind:'note',title:'급여 조정',body:[`${c.name}의 월 급여를 ${p.salary}만 원으로 조정했다.`]});return true;}
  function canRelease(s:GameState){return isReady(s)&&!s.cursor&&s.phase==='voyage'&&!s.project.released&&s.project.progress>=100&&s.history.turns>=s.economy.releaseBlockedUntil;}
  function requestRelease(s:GameState){return canRelease(s)&&openEvent(s,'launch');}
  function release(s:GameState,price=9900,discount=0){
    if(!canRelease(s)||!PRICES.includes(price)||!DISCOUNTS.includes(discount))return false;if(price===0)discount=0;
    const q=s.project,c=s.companyState,die=roll(s);
    const score=die+Math.floor(q.quality/20)+Math.floor(q.buzz/20)-Math.floor(q.bugs/25);
    const base=Math.max(0,Math.round((q.buzz*.7+(q.quality+q.fun+q.expression+q.originality+q.optimization)/5*.65+s.campaign.wishlist*.12)*(.25+score/25)+rand(-25,35)));
    const royalty=s.flags.publisherProject===s.history.projects.length?(s.flags.publisherRate??.25):0;
    const g:GameState['catalogue'][number]={title:s.game,idea:q.idea,genre:q.genre,autonomy:q.autonomy,quality:q.quality,buzz:q.buzz,age:1,totalSales:0,bugs:q.bugs,royalty,pattern:Math.random()<.18?'word':'normal',price,fairPrice:fairPrice(q),launchDiscount:discount,releasedTurn:s.history.turns};
    const appeal=(q.quality+q.fun+q.originality+q.expression+q.stability)/5;const breakout=Math.random()<Math.min(.14,Math.max(.008,(appeal-42)/450+q.buzz/2000+s.campaign.wishlist/30000));if(breakout){g.pattern='word';g.boost=Math.round((appeal+q.buzz)*rand(4,9));}const batch=salesBatch(s,g,Math.round(base*(breakout?rand(4,12):1)),discount),copies=batch.units,revenue=batch.net-batch.tax;queueSales(s,s.game,batch.net,batch.tax);
    c.reputation=clamp(c.reputation+Math.min(15,Math.floor(copies/30)));c.releasedGames++;s.campaign.releaseDue=null;q.released=true;q.weeklySales=copies;q.totalSales=copies;s.catalogue.push(g);s.flags.promiseEcho=true;
    const current=s.history.projects.at(-1);if(current){current.released=true;current.genre=q.genre;current.autonomy=q.autonomy;}
    T.add(s,{kind:'chapter',title:'출시일 · 마침내 세상으로',body:[
      `오전 열 시, ‘${s.game}’의 출시 버튼을 눌렀다. 모니터에는 익숙한 화면이 떴다. 아무 일도 일어나지 않은 듯했다.`,
      `정가 ${price.toLocaleString('ko-KR')}원${discount?` · 출시 할인 ${discount}%`:''}. 첫 주 ${copies}장 ${price===0?'다운로드':'판매'}, 환불 ${batch.refund}장. ${copies<15?'통계를 닫고 다시 열었다. 숫자는 거의 움직이지 않았다.':breakout?'통계가 계속 바뀌었다. 처음 보는 영상과 리뷰가 이어졌다.':'누군가가 당신의 게임을 실행했다.'}`,
      q.autonomy<70?'완성된 게임을 보며 최초의 기획서를 떠올렸다. 이름은 같았지만, 그때 만들고 싶었던 게임과 얼마나 닮아 있을까.':'처음 적어 둔 기획서와 지금의 게임을 나란히 보았다. 많은 것이 달라졌지만, 당신이 지키고 싶었던 방향은 여전히 남아 있었다.',
      '완성은 도착이 아니었다. 이제 리뷰와 패치, 다음 달의 운영비가 기다리고 있다.'
    ],delta:`출시 판매 ${copies}장 · 정산 예정 ${revenue}만 원 · 아직 미입금`});
    remember(s,`release-${s.catalogue.length}`,'출시',`당신은 ‘${s.game}’을 세상에 내놓았다. 첫 주 ${copies}장 ${price===0?'다운로드':'판매'}, 정가 ${price.toLocaleString('ko-KR')}원.`,4);
    return true;
  }
  function newProject(s:GameState,name:string,genre=s.project.genre){
    if(!isReady(s)||s.cursor||s.phase!=='voyage'||!s.project.released)return false;
    s.game=(name||'이름 없는 두 번째 항해').trim().slice(0,28)||'다음 게임';
    s.project={genre,autonomy:100,fun:42,originality:50,expression:40,stability:94,content:0,optimization:45,expectation:8,debt:6,progress:0,quality:44,buzz:Math.floor(s.companyState.reputation/3),bugs:6,released:false,weeklySales:0,totalSales:0,monthsSinceRelease:0};
    s.history.projects.push({title:s.game,genre,released:false});s.campaign.releaseDue=null;s.campaign.wishlist=0;
    T.add(s,{kind:'chapter',title:'다음 작품',body:[`‘${s.game}’ — ${s.history.projects.length}번째 프로젝트를 만들었다.`,s.catalogue.length===1?'첫 작품을 구매한 사람들이 이번에도 기다려 줄까. 전작의 리뷰를 다시 읽었다.':s.catalogue.length===2?'이전 게임과 비슷한 것을 원하는 사람과 새로운 것을 원하는 사람이 있었다. 어느 쪽이 자신의 이야기일까.':'개발 환경을 설정하는 데 두 시간도 걸리지 않았다. 만드는 방법은 익숙해졌는데, 무엇을 만들고 싶은지는 쉽게 떠오르지 않았다.']});return true;
  }
  function requestPlanning(s:GameState,first=false){if(s.planning||s.pending||s.ending||s.cursor||s.narrative.postCard||(!first&&(!s.project.released||s.phase!=='voyage')))return false;s.planning={phase:'intro',first,ideas:ideas(s),rerolls:0};T.add(s,{kind:'chapter',title:first?'첫 번째 기획 회의':'새로운 기획 회의',body:[first?'작업실의 인터넷을 연결했다. 도윤은 의자를 당겨 앉았다. “그래서 대표님, 이제 무슨 게임 만들어요?”':'전작의 기록을 보관하고 새 프로젝트를 생각했다. 시장도 자신의 생활도 이전과 달라져 있었다.','생각해 둔 기획서 세 장이 있었다. 책상 위에 펼쳐 볼 차례였다.']});return true;}
  function planningOpen(s:GameState){if(s.planning?.phase!=='intro')return false;s.planning.phase='choose';return true;}
  function planningReroll(s:GameState){if(s.planning?.phase!=='choose'||s.planning.rerolls>=1)return false;s.planning.ideas=ideas(s);s.planning.rerolls++;return true;}
  function selectIdea(s:GameState,index:number,title:string){const p=s.planning;if(!p||p.phase!=='choose'||!p.ideas[index])return false;const idea={...p.ideas[index],title:title.trim().slice(0,28)||p.ideas[index].title};delete s.planning;if(p.first){s.game=idea.title;s.project.genre=idea.genre;s.history.projects[0]={title:idea.title,genre:idea.genre,released:false,idea};const m=s.narrative.memories.find(m=>m.id==='start');if(m)m.text=`당신은 ‘${idea.title}’을 만들고 싶었다. ${s.narrative.reason}`;}else if(!newProject(s,idea.title,idea.genre)){s.planning=p;return false;}s.project.idea=idea;s.history.projects.at(-1)!.idea=idea;s.planning={...p,phase:'start'};T.add(s,{kind:'chapter',title:'결정한 기획',body:[`‘${idea.title}’. ${idea.description}`,s.companyState.team.some(t=>t.active)?'동료는 기획서를 끝까지 읽었다. “일단 한번 만들어 보죠.”':'새 프로젝트 폴더에 기획서를 저장했다. 이제부터 만들어야 할 세계였다.']});return true;}
  function planningStart(s:GameState){if(s.planning?.phase!=='start')return false;delete s.planning;return true;}
  function leaveCalypso(s:GameState){if(!isReady(s)||!s.voyage.rejectedCalypso||s.phase!=='employed'||s.cursor)return false;s.phase='solo';s.voyage.salary=0;s.voyage.employer='';return true}
  function closeStudio(s:GameState){if(s.phase!=='voyage')return;for(const member of livingTeam(s))depart(s,member,'close');delete company(s).hiring;payBills(s);if(s.companyState.cash<0){bill(s,'폐업 정산','company',-s.companyState.cash);}s.companyState.cash=Math.max(0,s.companyState.cash);s.player.savings+=s.companyState.cash;s.companyState.cash=0;s.phase='solo';payBills(s);}
  function goSolo(_s:GameState){return false;}
  function searchJob(s:GameState){if(!isReady(s)||s.cursor||!s.voyage.rejectedCalypso||s.phase==='employed'||s.history.turns<4||!eligible(s,'jobSearch',2))return false;return openEvent(s,'jobSearch');}
  function finishVoyage(s:GameState){if(!isReady(s)||s.cursor||!s.project.released||s.voyage.bills.length||s.history.turns<144||s.catalogue.length<4||s.voyage.stableMonths<6||s.phase!=='voyage')return false;s.economy.safeRoute=true;T.add(s,{kind:'chapter',title:'마지막 항로',body:['수년간 여러 차례의 위기를 넘겼다. 회사는 아직 살아 있다. 어느 날 좋은 조건의 채용 제안이 도착했다. 이제는 자신의 의지로 다음 행선지를 정할 수 있다.']});return openEvent(s,'calypso');}
  function drawOwner(s:GameState){if(!isReady(s)||s.cursor||s.phase!=='voyage'||s.companyState.cash<companyBudget(s)+100||s.voyage.bills.some(b=>b.owner==='company'))return false;s.companyState.cash-=100;s.player.savings+=100;T.add(s,{kind:'note',title:'대표 생활비',body:['회사에서 개인 통장으로 생활비를 옮겼다. 다음 달 운영비만큼은 남겨 두었다.'],delta:'회사 자금 −100만 원 · 개인 저축 +100만 원'});return true;}
  function announce(s:GameState){if(!isReady(s)||s.cursor||s.phase!=='voyage'||s.project.released||s.project.progress<60||s.campaign.releaseDue!==null)return false;s.campaign.releaseDue=s.history.turns+8;s.project.buzz=bound(s.project.buzz+8);T.add(s,{kind:'note',title:'출시 예정일 공개',body:['8주 뒤 출시하기로 공지했다. 이제 기다리는 사람들과 약속한 시간이 생겼다.']});return true;}
  return {requestMove,requestExit,assign,talk,raise,requestPlanning,planningOpen,planningReroll,selectIdea,planningStart,acknowledgeCard,canRelease,drawOwner,requestRelease,revealMyth,announce,goSolo,searchJob,finishVoyage,advanceWeek,nextMonth,choose,release,newProject,transfer,recruit,leaveCalypso,openEvent,maybeCloseMonth};
})();
