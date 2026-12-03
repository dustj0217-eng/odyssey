import {DATA as D} from '../config/data';
import {randomInt as rand} from '../../../engine/math';
import {chg} from './helpers';
import {takeJob} from '../systems/company';
import {workFactor} from '../systems/planning';
import {freelanceFactor} from '../systems/economy';
import {reserve} from '../systems/campaign';
import {performCheck,clamp as bound,send} from './voyage';
import type {GameState,ActionId,Slot,ActionResult,Ability,CheckResult} from '../types';
/** 개별 작업 한 칸을 처리한다. 월 진행이나 사건 선택은 rules.ts에서 조율한다. */
export function action(s:GameState,id:ActionId,slot:Slot,override?:CheckResult):ActionResult{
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
      const owner=s.phase==='voyage'&&s.economy.freelanceAccount==='company'?'company':'personal';const receive=(n:number)=>{if(owner==='company'){c.cash+=n;if(s.journey11)s.journey11.externalCompany=(s.journey11.externalCompany??0)+n;}else{p.savings+=n;if(s.journey11)s.journey11.externalPersonal=(s.journey11.externalPersonal??0)+n;}};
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
