import {choiceTexts,socialWeek,sendEventMessage,season} from './daily';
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
  function isReady(s:GameState){return !s.pending && !s.ending}
  function action(s:GameState,id:ActionId,slot:Slot,override?:CheckResult):ActionResult{
    const p=s.player,c=s.companyState,q=s.project;
    const night=slot==='night';
    const before={...q};
    const checked=id!=='rest'&&id!=='job';
    const skillKey:Ability=id==='marketing'?'speech':id==='study'?'insight':id==='freelance'?'experience':id==='polish'?'creativity':'skill';
    const difficulty=id==='freelance'?13:id==='develop'?12:id==='polish'?11:id==='fix'?12:id==='marketing'?14:11;
    const check=override??(checked?performCheck(s,skillKey,difficulty,slot):{success:true,die:0,total:0,difficulty:0,bonus:0,fatigue:0,nightPenalty:0,label:'',checked:false});
    const {success}=check;
    const oldP={...p},oldC={...c};
    
    const scale=(night?.64:1)*(s.phase==='voyage'?1:.85);
    if(id==='develop'){
      const inc=q.released?(success?rand(2,5):0):(success?rand(6,11):rand(1,3));
      const progress=Math.round(inc*scale);
      if(!q.released)chg(s,q,'progress',progress);
      const qualityChange=success?rand(1,2):-rand(1,3);
      chg(s,q,'quality',qualityChange);
      chg(s,q,'bugs',success? -rand(0,2):rand(1,4));
      chg(s,p,'stress',night?8:6);chg(s,p,'health',night?-5:-3);

    }else if(id==='polish'){
      if(!q.released)chg(s,q,'progress',Math.round((success?3:1)*scale));
      chg(s,q,'quality',success?Math.max(1,Math.round(rand(4,7)*scale)):1);
      chg(s,q,'bugs',success?0:rand(1,2));
      chg(s,p,'stress',night?7:5);chg(s,p,'health',night?-4:-2);
    }else if(id==='fix'){
      chg(s,q,'bugs',-Math.max(1,Math.round((success?rand(5,9):rand(1,2))*scale)));
      if(success)chg(s,q,'quality',Math.max(1,Math.round(2*scale)));
      chg(s,p,'stress',night?7:4);chg(s,p,'health',night?-4:-2);
    }else if(id==='freelance'){
      const amt=success?Math.round((D.FREELANCE_BASE+Math.floor(p[skillKey]/5)+rand(-8,12))*scale):rand(-8,6);
      if(amt>0&&Math.random()<.18){const delayed=Math.ceil(amt*.6);p.savings+=amt-delayed;s.voyage.receivables.push({amount:delayed,due:s.history.turns+3});send(s,'외주 담당자',`잔금 ${delayed}만 원은 내부 결재 이후 송금하겠습니다.`);}else p.savings+=amt;chg(s,p,'stress',night?11:7);chg(s,p,'health',night?-6:-3);
      chg(s,c,'reputation',success?1:-1);

    }else if(id==='marketing'){
      const cost=night?13:26;if(s.phase==='voyage')c.cash-=cost;else p.savings-=cost;
      const growth=success?rand(5,12):rand(0,2);chg(s,q,'buzz',growth);
      chg(s,p,'stress',3);
    }else if(id==='study'){
      const gain=success?rand(2,4):1;chg(s,p,skillKey,gain);chg(s,p,'stress',night?3:1);

    }else if(id==='rest'){
      chg(s,p,'health',night?11:8);chg(s,p,'stress',night?-12:-10);chg(s,p,'bonds',night?2:4);

    }else if(id==='job'){
      chg(s,p,'health',-2);chg(s,p,'stress',2);
    }
    if(id!=='rest' && id!=='job' && night && p.stress>=75){chg(s,p,'health',-4)}
    if(id==='rest'){p.fatigue=bound(p.fatigue-22);p.motivation=bound(p.motivation+4);p.isolation=bound(p.isolation-4);p.family=bound(p.family+1);p.friends=bound(p.friends+1);s.voyage.hope=bound(s.voyage.hope+2);}
    else{p.fatigue=bound(p.fatigue+(night?9:6));p.confidence=bound(p.confidence+(success?2:-3));p.motivation=bound(p.motivation+(id==='develop'&&success?2:p.stress>65?-4:-1));p.isolation=bound(p.isolation+(night?2:0));if(checked&&success)p.experience=bound(p.experience+1);}
    if(id==='develop'){q.fun=bound(q.fun+(success?2:0));q.content=bound(q.content+(success?4:1));q.originality=bound(q.originality+(success?1:0));q.debt=bound(q.debt+(success?1:4));}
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
    if(s.pending||s.ending||(s.cursor&&id!=='actionChoice')) return false;
    if(id==='calypsoThreat'||id==='jobDoubt')return false;
    if(id==='calypso'&&(s.phase!=='drift'||s.campaign.driftStart===null||s.history.turns-s.campaign.driftStart<4||s.campaign.gate))return false;
    if(id==='shipwreck'&&!finalWreckDue(s))return false;
    if(id==='grant'&&!s.campaign.offer)return false;
    if(['finalRoute','jobSearch','nausicaa'].includes(id)&&!s.voyage.rejectedCalypso)return false;
    const e=T.eventFor(s,id);if(!e) return false;
    if(id==='actionChoice'&&!s.cursor)return false;
    s.pending=id;s.myth=e.kind==='myth'?id:null;if(e.kind==='myth'){s.voyage.lastMyth=s.history.turns;if(!s.voyage.discovered.includes(id))s.voyage.discovered.push(id);}if(e.sender)sendEventMessage(s,id,e.sender,e.body);(s.flags.eventTurns??={})[id]=s.history.turns;
    T.add(s,{kind:'event',title:e.title,body:[e.kind==='myth'?'당신의 항해에 새로운 시련이 찾아왔다.':id==='firstImpression'?'윤지에게 테스트 빌드를 보냈다. 처음 플레이하는 사람이 조작법을 이해하기 어렵다는 피드백이 도착했다. 다음 빌드에 반영할지 결정해야 한다.':e.body],speaker:e.sender,myth:e.kind==='myth'});
    return true;
  }
  function eligible(s:GameState,id:EventId,gap=8){return s.history.turns-(s.flags.eventTurns?.[id]??-999)>=gap;}
  function maybeRandomEvent(s:GameState){
    if(s.pending||s.ending)return;
    const c=s.companyState,p=s.player;
    if(s.phase==='drift'){if(s.campaign.driftStart!==null&&s.history.turns-s.campaign.driftStart>=4)openEvent(s,'calypso');return;}
    if(finalWreckDue(s)){openEvent(s,'shipwreck');return;}
    if(crisisDue(s)){openEvent(s,'crisis');return;}
    if(s.campaign.releaseDue!==null&&s.history.turns>=s.campaign.releaseDue&&!s.project.released){if(s.project.progress>=100){release(s);return;}openEvent(s,'deadline');return;}
    if(s.week===2&&s.history.turns>=12&&s.history.turns%12===2&&s.player.experience>=45&&eligible(s,'contract',16)){openEvent(s,'contract');return;}
    const opportunity=offerFor(s);if(opportunity){s.campaign.offer=opportunity.id;send(s,'게임산업지원센터',`${opportunity.name} 모집을 시작합니다. 다음 달 초까지 서류와 빌드를 준비해 주세요.`);openEvent(s,'grant');return;}
    if(s.history.turns-s.voyage.lastMyth>=6){const myths:[EventId,boolean][]=[['penelope',s.history.turns>=24&&p.motivation<55&&p.bonds>=40&&!s.voyage.discovered.includes('penelope')],['lotus',s.voyage.burnout>40],['scylla',s.phase==='voyage'&&c.cash<120&&s.project.progress>50],['charybdis',s.phase==='voyage'&&c.cash<80&&p.savings>=30],['polyphemus',s.catalogue.some(g=>(g.totalSales??0)>400)&&p.confidence>85],['aeolus',p.fatigue>70&&s.history.turns>12]];const pool=myths.filter(([id,ok])=>ok&&eligible(s,id,24));if(pool.length&&Math.random()<.3){openEvent(s,pool[rand(0,pool.length-1)][0]);return;}}
    const member=livingTeam(s).find(t=>t.id==='doyun');
    if(member&&s.year===1&&s.month===3&&s.week===2&&!s.flags.teamConcern){s.flags.teamConcern=true;openEvent(s,'teamConcern');return}
    if(p.health<40&&eligible(s,'hospital',8)){openEvent(s,'hospital');return}
    if(p.health<34 && !s.flags.illnessRecent && Math.random()<.58){s.flags.illnessRecent=3;openEvent(s,'illness');return}
    if(member && (member.morale<27 || c.trust<24) && eligible(s,'leaving',8) && Math.random()<.55){s.flags.leaving=true;openEvent(s,'leaving');return}
    if(s.year===1&&s.month===3&&s.week===4&&!s.flags.kindness){s.flags.kindness=true;openEvent(s,'kindness');return}
    if((s.year>1||s.month>=5)&&!s.flags.poseidonRecent&&s.history.turns-s.voyage.lastMyth>=6&&Math.random()<.065){s.flags.poseidonRecent=3;openEvent(s,'poseidon');return}
    if(!s.flags.letter && s.project.buzz<25 && s.history.turns>=11 && Math.random()<.09){s.flags.letter=true;openEvent(s,'kindness');return}
    const candidates: [EventId,boolean,number][]=[
      ['firstImpression',!s.project.released&&s.project.progress>=20&&s.project.progress<65,5],
      ['sirens',!s.project.released&&s.project.progress>=15&&s.project.buzz>=10,4],
      ['qaWarning',s.project.progress>=55&&s.project.bugs>=12,6],
      ['reviewPreview',!s.project.released&&s.project.progress>=65&&s.flags.previewProject!==s.history.projects.length&&s.flags.previewBugs===undefined,4],
      ['previewEcho',s.flags.previewBugs!==undefined&&s.history.turns-(s.flags.eventTurns?.reviewPreview??0)>=2,8],
      ['burnout',p.stress>=75,5],
      ['community',s.project.buzz>=12,5],['review',s.project.released,5],['fan',s.project.buzz>=15,2],['publisher',c.cash<350&&s.flags.publisherProject!==s.history.projects.length,3],['resurgence',s.catalogue.some(g=>g.age>=3&&!g.boost),1],
      ['helios',c.cash<220,2],['circe',s.project.progress>=25&&!s.project.released,2],['latePayment',s.schedule[s.week-1]?.day==='freelance'||s.schedule[s.week-1]?.night==='freelance',4],['rent',s.phase==='voyage'&&c.cash<300,3],
    ];
    const pool=candidates.filter(([id,ok])=>ok&&(T.events[id].kind!=='myth'||s.history.turns-s.voyage.lastMyth>=6)&&eligible(s,id,id==='resurgence'?24:id==='firstImpression'||id==='sirens'?12:8));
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
    if(s.phase==='drift'){finishAppointment(s,{turn:s.history.turns,slot:cur.slot,kind:'drift',label:cur.slot==='day'?'폐업 후 정리':'생활 정리',forced:true});return true;}
    if(!forced&&Math.random()<(s.player.stress>=75?.55:cur.action==='develop'?.35:cur.action==='rest'?.25:.30)){cur.waiting=true;openEvent(s,'actionChoice');return true;}
    finishSlot(s);return true;
  }
  function finishAppointment(s:GameState,appointment:GameState['campaign']['appointments'][number]){const cur=s.cursor!;const p=s.player,q=s.project;let text='';
    if(appointment.kind==='recovery'){p.health=bound(p.health+9);p.stress=bound(p.stress-10);p.fatigue=bound(p.fatigue-15);s.voyage.burnout=bound(s.voyage.burnout-8);text='예정했던 작업은 하지 못했다. 이번 주는 치료와 생활을 정리하는 데 보냈다. 작업 목록은 그대로 남아 있었다.';}
    else if(appointment.kind==='application'){p.fatigue=bound(p.fatigue+5);p.stress=bound(p.stress+3);text='소개 자료와 시연용 빌드를 정리했다. 제출 양식에 맞춰 파일을 다시 만들었다. 게임 자체의 작업은 다음으로 미뤘다.';}
    else if(appointment.kind==='moving'){p.stress=bound(p.stress+6);text='장비를 옮기고 계약을 정리했다. 이번 주의 작업은 코드를 작성하는 일이 아니었다.';}
    else if(appointment.kind==='release'){q.progress=bound(q.progress+8);q.bugs=bound(q.bugs-4);p.fatigue=bound(p.fatigue+10);p.stress=bound(p.stress+5);text='출시 후보 빌드와 상점 페이지를 확인했다. 남은 작업을 하나씩 지웠다.';}
    else if(appointment.kind==='patch'){q.bugs=bound(q.bugs-10);q.quality=bound(q.quality+3);p.fatigue=bound(p.fatigue+7);text='오류 보고를 재현하고 수정 빌드를 배포했다. 예정했던 새 콘텐츠는 미뤘다.';}
    else if(appointment.kind==='contract'){p.savings+=75;p.fatigue=bound(p.fatigue+8);p.stress=bound(p.stress+5);text='계약한 작업을 납품했다. 약속된 보수가 들어왔다. 자신의 프로젝트는 이번 주에 거의 열지 못했다.';}
    else {const age=s.history.turns-(s.campaign.driftStart??s.history.turns);if(cur.slot==='day'){text=age<=2?'정산 서류와 남은 계약을 확인했다. 출근할 곳이 없어도 해야 할 일은 줄지 않았다.':'집에서 구인 공고와 남은 생활비를 확인했다. 아직 다음 행선지는 정해지지 않았다.';p.stress=bound(p.stress+(s.voyage.bills.length?3:-2));}else{text='한때 작업실에서 보내던 시간이 이제는 비어 있었다. 늦은 저녁을 먹고 내일의 생활을 생각했다.';p.fatigue=bound(p.fatigue-4);p.health=bound(p.health+2);}}
    completeAppointment(s,appointment);T.add(s,{kind:'chapter',title:appointment.label,body:[text]});afterSlot(s,cur);}
  function finishSlot(s:GameState,choice?:string,check?:CheckResult){const cur=s.cursor!,p=s.player,q=s.project;const neutral={success:true,die:0,total:0,difficulty:0,bonus:0,fatigue:0,nightPenalty:0,label:'',checked:false};
    const beforeSavings=p.savings;const a=action(s,cur.action,cur.slot,choice?(check??neutral):undefined);if(!choice){T.seedAction(s,cur.action,cur.slot,a,cur.forced);}else{const success=check?.success??true;const texts=choiceTexts[cur.action];let text=texts[choice==='safe'?2:success?0:1];
      if(choice==='help'){text=success?'도윤과 오류가 나는 조건을 하나씩 대조했다. 혼자서는 놓쳤던 부분을 찾아 함께 수정했다.':'도윤도 원인을 찾지 못했다. 두 사람이 작성한 코드의 경계부터 다시 확인하기로 했다.';if(success)s.companyState.trust=bound(s.companyState.trust+3);}
      if(cur.action==='rest'){if(choice==='careful'){p.bonds=bound(p.bonds+3);p.isolation=bound(p.isolation-3);send(s,'친구','연락 줘서 고마워. 다음에 시간 되면 밥 먹자.');}else p.fatigue=bound(p.fatigue-4);}
      if(cur.action==='freelance'&&choice==='careful'&&success)p.savings+=15;
      if(cur.action==='develop'&&choice==='safe')q.debt=bound(q.debt+3);if(success&&choice!=='safe'&&['develop','fix'].includes(cur.action))q.debt=bound(q.debt-4);
      T.add(s,{kind:'chapter',title:cur.action==='rest'?'비워 둔 시간 · 결과':'선택의 결과',body:[text],delta:cur.action==='freelance'?a.delta.split(' · ').filter(d=>!d.startsWith('개인 저축')).concat(p.savings!==beforeSavings?`개인 저축(만원) ${p.savings-beforeSavings>0?'+':''}${p.savings-beforeSavings}`:[]).join(' · '):a.delta,check:check,action:{id:cur.action,slot:cur.slot,stage:''}});}
    afterSlot(s,cur);}
  function afterSlot(s:GameState,cur:NonNullable<GameState['cursor']>){qsync(s);
    if(cur.slot==='day'){s.cursor={...cur,slot:'night',action:s.schedule[s.week-1].night,waiting:false};return;}
    s.cursor=null;if(s.flags.hospitalWeeks)s.flags.hospitalWeeks--;
    const team=livingTeam(s)[0];if(team&&s.phase==='voyage'){if(!s.project.released)chg(s,s.project,'progress',s.player.stress>=83?1:rand(1,3));chg(s,team,'morale',s.player.stress>75?-4:s.companyState.cash<150?-5:rand(-1,1));}
    T.milestones(s,cur.startProgress,s.project.progress);weekPressure(s);socialWeek(s);settleApplications(s);forceRecovery(s);T.chapterEcho(s);maybeRandomEvent(s);if(!s.pending)maybeCloseMonth(s);
  }
  function qsync(s:GameState){s.project.stability=100-s.project.bugs;if(s.project.released&&s.catalogue.length){const g=s.catalogue.at(-1)!;g.quality=s.project.quality;g.buzz=s.project.buzz;g.bugs=s.project.bugs;}}
  function maybeCloseMonth(s:GameState){if(!s.cursor&&s.week===4&&!s.flags.monthSettled&&!s.pending&&!s.ending) closeMonth(s)}
  function closeMonth(s:GameState){
    s.flags.monthSettled=true;
    const p=s.player,c=s.companyState,proj=s.project;
    const active=livingTeam(s).length;
    const overhead=s.phase==='voyage'?(active?D.MONTHLY_COMPANY_OVERHEAD:s.campaign.downsized?35:65):s.voyage.support?0:12;
    if(s.phase==='employed'){p.savings+=s.voyage.salary;send(s,s.voyage.employer,`이번 달 급여 ${s.voyage.salary}만 원이 지급되었습니다.`);}
    if(s.phase==='voyage'){bill(s,'도윤 · 급여','company',active?120:0);bill(s,'작업실 임대인','company',overhead-(active?120:0));}else bill(s,'개발 서비스','personal',overhead);
    if(s.campaign.loanBalance>0){const installment=Math.min(45,s.campaign.loanBalance);bill(s,'운영자금 대출 상환','company',installment);s.campaign.loanBalance-=installment;}
    bill(s,'집주인','personal',28);bill(s,'카드사 · 생활비','personal',D.MONTHLY_PERSONAL_COST-28);
    let income=0;
    for(const [index,game] of (s.catalogue||[]).entries()){
      const units=Math.max(0,Math.floor((game.quality*1.7+game.buzz*2.5)*(game.pattern==='word'?(game.age<4?.4+game.age*.20:Math.pow(.75,game.age-3)):game.pattern==='slow'?Math.pow(.84,game.age)*.35:Math.pow(.57,game.age))+rand(-15,22)+(game.boost??0)));
      game.boost=Math.floor((game.boost??0)*.45);game.age++;game.totalSales=(game.totalSales??0)+units;const net=Math.round(units*.75*(1-(game.royalty??0)));income+=net;
      if(index===s.catalogue.length-1&&proj.released){proj.totalSales=game.totalSales;proj.monthsSinceRelease=game.age-1;}
      if(units>0)T.add(s,{kind:'note',title:`판매 보고 · ${game.title}`,body:[`이번 달 ${units}장 판매. 누적 판매 ${game.totalSales}장.`],delta:`${s.phase==='voyage'?'회사':'개인'} 매출 +${net}만 원`});
    }
    if(s.phase==='voyage')c.cash+=income;else p.savings+=income;
    if(c.cash<0){bill(s,'회사 운영 미납','company',-c.cash);c.cash=0;}if(p.savings<0){bill(s,'개인 생활 미납','personal',-p.savings);p.savings=0;}
    payBills(s);
    s.voyage.stableMonths=s.voyage.bills.length===0&&p.health>=45&&p.savings>=60?s.voyage.stableMonths+1:0;
    if(s.voyage.bills.length)T.add(s,{kind:'note',title:'납부하지 못한 비용',body:[s.voyage.bills.map(b=>`${b.label}: ${b.amount}만 원`).join('\n')],delta:'미납 내역은 다음 주에도 남습니다.'});
    const balance=`${s.phase==='voyage'?'회사 고정비':'개인 개발 비용'} 청구 ${overhead}만 원 · 생활비 청구 ${D.MONTHLY_PERSONAL_COST}만 원${income?' · 출시작 매출 +'+income+'만 원':''}`;
    let message=s.phase==='drift'?'남은 채무와 생활비를 정리했다. 회사의 급여일은 사라졌지만 납부일은 그대로였다.':'급여와 사무실 비용을 정산했다. 통장 잔고는 지난달과 다른 숫자가 되었다. 사업을 한다는 것은, 가끔은 꿈보다 숫자를 먼저 보는 일이었다.';
    if(proj.released)message='출시 이후에도 일은 끝나지 않았다. 판매 통계와 리뷰를 확인하고, 다음 업데이트를 고민했다. 완성된 게임조차 계속 시간을 요구하고 있었다.';
    if(c.cash<180)message+=' 다음 달의 회사 운영비가 마음에 걸렸다.';
    T.add(s,{kind:'chapter',title:'월말 정산',body:[message],delta:balance});
    if(!proj.released && s.flags.promiseMonth && !s.flags.promiseEcho && s.year*12+s.month>=s.flags.promiseMonth+2){
      s.flags.promiseEcho=true;
      T.add(s,{kind:'dialogue',speaker:active?'도윤 · 프로그래머':'오래된 기억',body:[active?'“대표님, 전에 올해 안에 출시한다고 하셨죠.” 도윤은 말을 아꼈다. 그 약속이 아직 공중에 떠 있었다.':'문득 예전에 했던 말이 떠올랐다. “올해 안에는 꼭 출시하자.” 그 말은 아직 이뤄지지 않았다.']});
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
    if(s.month===1||s.month===7){const genres=['스토리 게임','액션','퍼즐','시뮬레이션'];s.campaign.market=genres[rand(0,genres.length-1)];send(s,'인디게임 업계 소식',`최근 ${s.campaign.market} 장르에 대한 관심이 늘었습니다.`);if(s.project.genre.includes(s.campaign.market))s.project.buzz=bound(s.project.buzz+4);}
    s.campaign.appointments=s.campaign.appointments.filter(a=>a.turn>s.history.turns);forceRecovery(s);
    T.add(s,{kind:'chapter',title:`${T.date(s)} · 새로운 달`,body:[season(s)]});
    return true;
  }
  function choose(s:GameState,choice:string){
    const id=s.pending;if(!id)return false;
    const p=s.player,c=s.companyState,q=s.project;
    const e=T.eventFor(s,id),option=choicesFor(s,e,id).find(x=>x.id===choice);if(!option||option.lock)return false;
    const check=option.check?performCheck(s,option.check.ability,option.check.difficulty,id==='actionChoice'?s.cursor?.slot:undefined):undefined;
    s.pending=null;s.myth=null;
    let text='',delta='';
    if(id==='actionChoice'){finishSlot(s,choice,check);return true;}
    if(check&&!check.success&&!['calypso','shipwreck','jobSearch','finalRoute','leaving','scylla','charybdis','polyphemus','aeolus'].includes(id)){p.stress=bound(p.stress+4);T.add(s,{kind:'chapter',title:'뜻대로 되지 않았다',body:[id==='publisher'?'계약 조건을 조정해 달라고 요청했지만 상대는 원안을 고수했다. 이번에는 계약하지 않기로 했다.':id==='rent'?'임대인은 비용을 낮추기 어렵다고 답했다. 기존 조건이 그대로 남았다.':id==='latePayment'?'담당자는 지급일을 확답하지 않았다. 생활비 계획을 다시 확인했다.':id==='teamConcern'?'도윤에게 상황을 설명하려 했지만 대화가 엇갈렸다. 다음에 작업 목록을 함께 살펴보기로 했다.':'원했던 답변을 얻지 못했다. 이번 대화에서 합의할 수 있는 것은 많지 않았다.'],check,delta:'스트레스 증가'});maybeCloseMonth(s);return true;}
    if(id==='teamConcern'){
      if(choice==='promise'){chg(s,c,'trust',6);s.flags.promiseMonth=s.year*12+s.month;text='“올해 안에는 반드시.” 당신은 그렇게 대답했다. 도윤은 고개를 끄덕였다. 이제 그 말은 둘 사이의 약속이 되었다.';delta='팀 신뢰 +6'}
      if(choice==='truth'){chg(s,c,'trust',9);text='“솔직히 나도 장담 못 해.” 당신이 말하자 도윤은 잠시 침묵했다. 그러더니 의자를 당겨 앉았다. “그럼 어디가 제일 문제인지 같이 봐요.”';delta='팀 신뢰 +9'}
      if(choice==='rest'){chg(s,p,'health',9);chg(s,c,'trust',7);text='“그럼 내일은 쉬자.” 도윤은 눈을 크게 떴다. “대표님, 그거 녹음해도 돼요?” 오랜만에 둘 다 웃었다.';delta='건강 +9 · 팀 신뢰 +7'}
    } else if(id==='illness'){
      if(choice==='rest'){chg(s,p,'health',22);chg(s,p,'stress',-17);text='당신은 며칠 동안 연락을 줄이고 치료와 회복에 집중했다. 일정은 늦어졌지만, 돌아온 뒤에는 전보다 화면을 오래 바라볼 수 있었다.';delta='건강 +22 · 스트레스 −17'}
      if(choice==='delegate'){chg(s,p,'health',12);if(livingTeam(s).length)chg(s,c,'trust',7);text=livingTeam(s).length?'동료에게 일을 맡겼다. 혼자만의 항해가 아니었다.':'맡길 사람이 없었다. 작업을 멈추고 치료를 받았다.';delta='건강 +12'}
      if(choice==='push'){chg(s,p,'health',-9);chg(s,p,'stress',14);chg(s,q,'progress',3);text='당신은 몸을 조금 더 혹사하며 일을 이어갔다. 몇 줄의 코드가 늘었지만, 이 선택을 계속할 수는 없을 것 같았다.';delta='건강 −9 · 스트레스 +14 · 진척 +3'}
    } else if(id==='leaving'){
      const t=livingTeam(s)[0];
      if(choice==='ask'&&t&&check?.success&&c.cash>=120){chg(s,c,'trust',-5);chg(s,t,'morale',12);text='도윤은 오래 생각한 끝에 고개를 끄덕였다. “정말 이번이 마지막이에요.” 그 말이 고마우면서도 무거웠다.';delta='퇴사 보류 · 팀 사기 +12'}
      else{if(t)t.active=false;s.flags.crewLeft=true;text='동료는 조용히 책상을 정리했다. 문이 닫힌 뒤에야 사무실이 생각보다 넓다는 사실을 알았다.';delta='팀원 1명 퇴사'}
    } else if(id==='kindness'){
      if(choice==='reply'){chg(s,p,'bonds',5);chg(s,q,'buzz',3);text='당신은 길게 답장을 썼다. 다음 날, 그 사람은 친구에게도 게임을 소개하겠다고 했다. 세상은 아직 전부 등을 돌린 것은 아니었다.';delta='인간관계 +5 · 인지도 +3'}
      else{chg(s,p,'stress',-4);text='당신은 그 메시지를 별표 표시했다. 마음이 무너지는 날에 다시 읽어보려고.';delta='스트레스 −4'}
    } else if(id==='poseidon'){
      if(s.phase==='voyage')c.cash-=rand(35,65);else p.savings-=rand(35,65);chg(s,q,'buzz',-rand(5,12));text='계획은 틀어졌고, 광고에 들인 돈 일부는 돌아오지 않았다. 며칠 동안 원망할 대상을 찾아보았지만, 바다는 아무런 대답도 하지 않았다.';delta='회사 자금 감소 · 인지도 하락';
    } else if(id==='crisis'){text=rescue(s,choice);}
    else if(id==='grant'){text=decideOffer(s,choice==='apply');}
    else if(id==='contract'){if(choice==='accept'){const n=reserve(s,'contract','계약 외주 납품',2,false,true);text=n===2?'다음 달 두 주의 낮을 외주에 쓰기로 했다. 납품하면 약속한 보수를 받는다.':'확보할 수 있는 일정만큼 계약했다.';}else text='이번 계약은 받지 않기로 했다.';}
    else if(id==='deadline'){if(choice==='delay'){s.campaign.delays++;s.campaign.releaseDue=s.history.turns+4;q.expectation=bound(q.expectation-8);send(s,'게임 스토어','출시 일정이 변경되었습니다.');text='출시 연기를 공지했다. 기다리는 사람들에게 사과했다.';}else if(choice==='cut'){q.content=bound(q.content-15);q.autonomy=bound(q.autonomy-8);q.progress=100;s.campaign.releaseDue=null;text='남은 콘텐츠를 줄였다. 출시할 수 있는 범위는 이제 완성되었다.';}else{reserve(s,'release','출시 준비',1,false);s.campaign.releaseDue=s.history.turns+2;text='다음 주는 출시 후보 빌드를 준비하기로 했다.';}}
    else if(id==='shipwreck'){closeStudio(s);s.phase='drift';s.campaign.driftStart=s.history.turns;s.campaign.appointments=[];for(const a of s.campaign.applications)if(a.status==='preparing'||a.status==='submitted')a.status='cancelled';s.campaign.releaseDue=null;text='작업실 열쇠를 돌려주었다. 회사의 문은 닫혔지만 프로젝트 파일은 남아 있었다. 앞으로 몇 주는 남은 계약과 생활을 정리해야 한다.';}
    else if(id==='calypso'){s.campaign.gate=true;
      if(choice==='stay'||check&&!check.success){s.phase='calypso';s.ending='calypso';text='제12조를 다시 읽었다. 독립 게임 제작과 배포를 금지한다는 문구였다. 계약서에 이름을 적었다. 바다는 이제 조용했다.';s.voyage.messages.forEach(m=>m.read=true);}
      else{s.voyage.rejectedCalypso=true;text='거절의 답장을 보냈다. 손이 떨렸다. 아직 어디로 갈지는 정하지 못했다.';}}
    else if(id==='finalRoute'){if(choice==='job'){text='부업을 허용하는 채용 공고를 찾아보기로 했다.';}else if(choice==='end'){s.ending='shipwreck';text='당분간 개발을 멈추기로 했다. 이제 생활을 정리할 시간이다.';}else if(check&&!check.success){text='지금 가진 자원으로는 그 계획을 실행하기 어려웠다. 다른 길을 생각해 보기로 했다.';}else{s.phase=choice==='studio'?'voyage':choice==='freelance'?'freelancer':'solo';s.ending=choice==='studio'?(q.autonomy<45?'golden':'ithaca'):'harbor';text=choice==='studio'?'새로운 팀을 준비한다. 이번에는 이전과 다른 방식으로 시작할 것이다.':'작은 규모로 창작을 이어가기로 했다. 회사가 없다고 해서 게임을 만들지 못하는 것은 아니었다.';}}
    else if(id==='jobSearch'){if(choice==='back'){text='다른 삶을 다시 생각하기로 했다.';}else{s.campaign.jobAttempts.push(choice);if(check?.success){s.phase='employed';s.voyage.salary=choice==='high'?300:choice==='part'?125:220;s.voyage.employer=choice==='high'?'블루픽셀':choice==='part'?'스튜디오 노을':'모노소프트';s.ending='night';text='개인 프로젝트를 계속해도 된다는 조건을 서면으로 확인했다. 낮에는 회사에서 일하고 밤에는 자신의 게임을 만들 것이다.';}else{text='채용 결과 메일을 받았다. 이번에는 함께하지 못한다는 내용이었다.';p.confidence=bound(p.confidence-4);}}}
    else if(id==='penelope'){p.motivation=bound(p.motivation+18);p.confidence=bound(p.confidence+10);p.isolation=bound(p.isolation-12);s.voyage.hope=bound(s.voyage.hope+20);text='편지를 따로 저장했다. 누군가의 기다림이 이번 주의 숫자를 바꾸지는 못했지만, 내일을 생각할 이유는 조금 생겼다.';delta='의욕 · 희망 회복';}
    else if(id==='nausicaa'){if(choice==='accept'){s.voyage.support=true;p.savings+=45;s.voyage.hope=bound(s.voyage.hope+12);text='빈 책상과 단기 작업을 소개받았다. 빚이 사라진 것은 아니었다. 그래도 잠시 숨을 돌릴 공간이 생겼다.';delta='개인 저축 +45만 원 · 개인 개발 고정비 지원';}else text='고맙다고 답했다. 그 연락을 잊지 않기로 했다.';}
    else if(id==='scylla'){if(choice==='cut'||!check?.success){q.progress=bound(q.progress+8);q.content=bound(q.content-12);q.autonomy=bound(q.autonomy-8);text='작업 목록에서 오래 기다렸던 기능을 지웠다. 나머지 부분은 끝낼 수 있을지도 몰랐다.';}else{text='범위를 유지하기로 했다. 그만큼 더 긴 시간이 필요하다.';p.stress=bound(p.stress+6);}}
    else if(id==='charybdis'){if(choice==='reduce'){text=rescue(s,'reduce');}else{const amount=Math.min(60,Math.max(0,p.savings));p.savings-=amount;c.cash+=amount;q.progress=bound(q.progress+(check?.success?8:1));p.stress=bound(p.stress+8);text='남은 자금을 투입했다. 그 돈이 시간을 조금 더 사 주기를 바랐다.';}}
    else if(id==='lotus'){if(choice==='recover'){p.fatigue=bound(p.fatigue-20);p.stress=bound(p.stress-15);s.voyage.burnout=bound(s.voyage.burnout-15);s.flags.hospitalWeeks=1;text='하루의 일정을 비우고 가까운 사람에게 연락했다. 회복은 일정표 바깥의 일이 아니었다.';}else{s.voyage.avoidance=bound(s.voyage.avoidance+8);text='연락은 내일 확인하기로 했다. 미뤄 둔 일은 여전히 남아 있었다.';}}
    else if(id==='polyphemus'){q.progress=bound(q.progress+(choice==='scale'?4:check?.success?2:-6));text='지난 작품과 이번 작품은 다른 항해였다. 그 사실을 작업 목록에서 다시 확인했다.';}
    else if(id==='aeolus'){if(check?.success){p.savings+=35;text='기한을 다시 협의했다. 다행히 작은 일감이 남아 있었다.';}else{text='기회는 돌아오지 않았다. 다음에는 연락을 놓치지 않기로 했다.';p.stress=bound(p.stress+5);}}
    else {
      const outcome=resolveExtra(s,id,choice);if(outcome){text=outcome.text;delta=outcome.delta;}
    }
    if(id==='hospital'&&choice==='admit')reserve(s,'recovery','입원 및 요양',2,true);if(id==='burnout'&&choice==='rest')reserve(s,'recovery','업무 중단 / 요양',2,true);if(id==='lotus'&&choice==='recover')reserve(s,'recovery','요양',2,true);if(id==='qaWarning'&&choice==='self')reserve(s,'patch','긴급 오류 수정',1,false);if(id==='sirens'&&choice==='follow')reserve(s,'release','추가 기능 구현',1,false);
    if(check?.success&&check.label==='화술')p.speech=bound(p.speech+1);if(id==='family'){p.family=bound(p.family+(choice==='honest'?4:choice==='hide'?-3:-5));s.voyage.familyTrust=bound(s.voyage.familyTrust+(choice==='honest'?4:-3));}if(id==='friends')p.friends=bound(p.friends+(choice==='talk'?3:choice==='leave'?-5:-2));qsync(s);
    if(e.kind==='myth')T.add(s,{kind:'chapter',title:e.title,body:[e.body]});
    if(text) T.add(s,{kind:'chapter',title:'당신의 선택',body:[text],delta,speaker:e.sender,check});
    if(id==='calypso'&&!s.ending){openEvent(s,'nausicaa');return true}
    if(id==='nausicaa'){openEvent(s,'finalRoute');return true}
    if(id==='finalRoute'&&!s.ending){if(check&&!check.success){s.campaign.jobAttempts.push('route-'+choice);}openEvent(s,choice==='job'?'jobSearch':'finalRoute');return true}
    if(id==='jobSearch'&&!s.ending){openEvent(s,choice==='back'?'finalRoute':'jobSearch');return true}
    if(s.ending){T.add(s,{kind:'chapter',title:'항해의 끝 · 에필로그',body:epilogue(s)});return true}
    maybeCloseMonth(s);return true;
  }
  function transfer(s:GameState){if(!isReady(s)||s.cursor||s.phase!=='voyage'||s.player.savings<100)return false;s.player.savings-=100;s.companyState.cash+=100;T.add(s,{kind:'note',title:'당신의 결정',body:['당신은 개인 통장에서 회사 통장으로 100만 원을 옮겼다. 회사는 조금 더 버틸 수 있게 됐지만, 생활은 그만큼 불안해졌다.'],delta:'개인 저축 −100만 원 · 회사 자금 +100만 원'});return true}
  function recruit(s:GameState){if(!isReady(s)||s.cursor||s.phase!=='voyage'||livingTeam(s).length||s.companyState.cash<220)return false;s.companyState.cash-=100;s.companyState.team.push({id:`crew${s.history.turns}`,name:'새 동료',role:'개발자',morale:65,active:true});T.add(s,{kind:'chapter',title:'새로운 선원',body:['채용 공고를 올리고 여러 사람을 만났다. 얼마 뒤 작은 작업실에 두 번째 의자가 다시 놓였다. 이전의 동료를 대신할 사람은 없지만, 새로운 항해는 시작될 수 있다.'],delta:'채용 비용 −100만 원 · 직원 1명 합류'});return true}
  function release(s:GameState){
    if(!isReady(s)||s.cursor||s.phase!=='voyage'||s.project.released||s.project.progress<100)return false;
    const q=s.project,c=s.companyState,die=roll(s);
    const score=die+Math.floor(q.quality/20)+Math.floor(q.buzz/20)-Math.floor(q.bugs/25);
    const copies=Math.max(4,Math.round((q.buzz*.9+(q.quality+q.fun+q.expression+q.originality+q.optimization)/5*.7)*(.35+score/25)+rand(-28,48)));
    const royalty=s.flags.publisherProject===s.history.projects.length?(s.flags.publisherRate??.25):0;
    const revenue=Math.round(copies*.75*(1-royalty));
    if(s.phase==='voyage')c.cash+=revenue;else s.player.savings+=revenue;c.reputation=clamp(c.reputation+Math.floor(copies/30));c.releasedGames++;
    s.campaign.releaseDue=null;q.released=true;q.weeklySales=copies;q.totalSales=copies;
    s.catalogue=s.catalogue||[];s.catalogue.push({title:s.game,genre:q.genre,autonomy:q.autonomy,quality:q.quality,buzz:q.buzz,age:1,totalSales:copies,bugs:q.bugs,royalty,pattern:copies<60?'slow':Math.random()<.25?'word':'normal'});s.flags.promiseEcho=true;
    const current=s.history.projects.at(-1);if(current){current.released=true;current.genre=q.genre;current.autonomy=q.autonomy;}
    T.add(s,{kind:'chapter',title:'출시일 · 마침내 세상으로',body:[
      `오전 열 시, ‘${s.game}’의 출시 버튼을 눌렀다. 모니터에는 익숙한 화면이 떴다. 아무 일도 일어나지 않은 듯했다.`,
      `첫 주 판매량은 ${copies}장이었다. ${copies<60?'그중 몇 장은 아마 주변 사람들이 구매했을 것이다.': '한 번도 만난 적 없는 사람들이 당신의 게임을 구매했다.'}`,
      q.autonomy<70?'완성된 게임을 보며 최초의 기획서를 떠올렸다. 이름은 같았지만, 그때 만들고 싶었던 게임과 얼마나 닮아 있을까.':'처음 적어 둔 기획서와 지금의 게임을 나란히 보았다. 많은 것이 달라졌지만, 당신이 지키고 싶었던 방향은 여전히 남아 있었다.',
      '완성은 도착이 아니었다. 이제 리뷰와 패치, 다음 달의 운영비가 기다리고 있다.'
    ],delta:`출시 판매 ${copies}장 · ${s.phase==='voyage'?'회사':'개인'} 수입 +${revenue}만 원 · 다음 달에도 운영 계속`});
    return true;
  }
  function newProject(s:GameState,name:string,genre=s.project.genre){
    if(!isReady(s)||s.cursor||s.phase!=='voyage'||!s.project.released)return false;
    s.game=(name||'이름 없는 두 번째 항해').trim().slice(0,28)||'다음 게임';
    s.project={genre,autonomy:100,fun:42,originality:50,expression:40,stability:94,content:0,optimization:45,expectation:8,debt:6,progress:0,quality:44,buzz:Math.floor(s.companyState.reputation/3),bugs:6,released:false,weeklySales:0,totalSales:0,monthsSinceRelease:0};
    s.history.projects.push({title:s.game,genre,released:false});s.campaign.releaseDue=null;s.campaign.wishlist=0;
    T.add(s,{kind:'chapter',title:'다음 작품',body:[`당신은 새 프로젝트의 빈 폴더에 ‘${s.game}’이라고 이름을 붙였다. 이전 작품의 성적이 무엇이었든, 빈 화면 앞에서는 다시 초심자가 되는 법이었다.`]});return true;
  }
  function leaveCalypso(s:GameState){if(!isReady(s)||!s.voyage.rejectedCalypso||s.phase!=='employed'||s.cursor)return false;s.phase='solo';s.voyage.salary=0;s.voyage.employer='';return true}
  function closeStudio(s:GameState){if(s.phase!=='voyage')return;for(const member of s.companyState.team)member.active=false;payBills(s);if(s.companyState.cash<0){bill(s,'폐업 정산','company',-s.companyState.cash);}s.companyState.cash=Math.max(0,s.companyState.cash);s.player.savings+=s.companyState.cash;s.companyState.cash=0;s.phase='solo';s.flags.crewLeft=true;payBills(s);}
  function goSolo(_s:GameState){return false;}
  function searchJob(s:GameState){if(!isReady(s)||s.cursor||!s.voyage.rejectedCalypso||s.phase==='employed'||s.history.turns<4||!eligible(s,'jobSearch',2))return false;return openEvent(s,'jobSearch');}
  function finishVoyage(s:GameState){if(!isReady(s)||s.cursor||!s.project.released||s.voyage.stableMonths<3||s.voyage.bills.length)return false;if(s.history.turns<48||s.phase!=='voyage')return false;closeStudio(s);s.phase='drift';s.campaign.driftStart=s.history.turns;s.campaign.appointments=[];for(const a of s.campaign.applications)if(a.status==='preparing'||a.status==='submitted')a.status='cancelled';s.campaign.releaseDue=null;T.add(s,{kind:'chapter',title:'마지막 항로',body:['회사를 안정적으로 운영해 왔다. 이제 스튜디오를 이어가는 것과 새로운 삶을 선택하는 것 사이에서 결정을 내릴 때가 되었다. 회사의 자산을 정리하고 다음 제안을 검토한다.']});return true;}
  function announce(s:GameState){if(!isReady(s)||s.cursor||s.phase!=='voyage'||s.project.released||s.project.progress<60||s.campaign.releaseDue!==null)return false;s.campaign.releaseDue=s.history.turns+8;s.project.buzz=bound(s.project.buzz+8);T.add(s,{kind:'note',title:'출시 예정일 공개',body:['8주 뒤 출시하기로 공지했다. 이제 기다리는 사람들과 약속한 시간이 생겼다.']});return true;}
  return {announce,goSolo,searchJob,finishVoyage,advanceWeek,nextMonth,choose,release,newProject,transfer,recruit,leaveCalypso,openEvent,maybeCloseMonth};
})();
