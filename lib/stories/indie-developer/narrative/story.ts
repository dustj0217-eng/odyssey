import {journeyEvent} from '../game/journey';
/** 일지 및 사건 본문 조립. */
import {active,company,person,companyEvent} from '../systems/company';
import {contextualScene} from './narrative-scenes';
import {enrichEvent,remember} from './mythos';
import {stormEvent,saleEvent,incidentEvent,PRICES} from '../systems/economy';
import {campaignEvents,offerEvent} from '../systems/campaign';
import {authoredScene} from './scenes';
import {narrate,stage} from "./narration";
import {newEvents,actionEvent,phaseTitle} from '../game/voyage';
import {extraEvents} from "../game/events";
import { DATA } from "../config/data";
import type {GameState,ActionId,Slot,DiaryEntry,EventId,StoryEvent,ActionResult} from "../types";

/* 서술 데이터: 게임 규칙에서 분리하여 문장과 대화를 마음껏 다듬을 수 있습니다. */
export const Story = (()=>{
  const D=DATA;
  const money = (n:number) => `${n<0?'−':''}${Math.abs(Math.round(n)).toLocaleString('ko-KR')}만 원`;
  const pick = (values: string[]): string => values[Math.floor(Math.random()*values.length)];
  const date = (s:GameState) => `제${s.year}년 ${D.MONTH_NAMES[s.month-1]}`;
  function add(s:GameState, entry:Omit<DiaryEntry,"id"|"when">) {
    s.storyIndex += 1;
    s.log.push({id:s.storyIndex,hud:{health:s.player.health,stress:s.player.stress,cash:s.companyState.cash,savings:s.player.savings,progress:s.project.progress,stage:stage(s.project)},when:`${date(s)} · ${s.week?s.week+'주차':'월초'}`,...entry});
  }
  function addPrologue(s:GameState) {
    remember(s,'start','출항',`당신은 ‘${s.game}’을 만들고 싶었다. ${s.narrative.reason}`,5);
    add(s,{kind:'chapter',title:'서막 · 출항',body:[
      '트로이에서 이타카로 돌아가는 데에는 십 년이 걸렸다고 한다. 누구는 파도를 탓하고, 누구는 신들을 탓한다. 항해를 시작할 때 그 끝을 아는 사람은 없었다.',
      `당신의 회사 이름은 ‘${s.company}’. 아직 완성된 작품은 없었다.`,
      '당신에게는 번듯한 사무실 대신 비좁은 작업실이, 거대한 선단 대신 오래된 컴퓨터 두 대가 있다. 그리고 아직은 미래를 믿어주는 동료 한 명이 있다.',
      `당신이 적어 둔 이유는 이랬다. ${s.narrative.reason}`,
      '이제 어떤 세계를 만들 것인지 결정할 차례였다.'
    ]});
    add(s,{kind:'dialogue',speaker:'도윤 · 프로그래머',body:['“대표님. 여기 와이파이는 잘 되죠?”','“……일단 그것부터 확인하고 시작합시다.”']});
  }
  function seedAction(s:GameState,action:ActionId,slot:Slot,r:ActionResult,forced=false){
    const {before,after,delta,...check}=r;
    add(s,{kind:'chapter',title:`${slot==='day'?'낮':'밤'} · ${D.ACTIONS[action].label}`,body:longScene(s,action,slot,r,forced),delta,check:check.checked?check:undefined,action:{id:action,slot,stage:['develop','polish','fix'].includes(action)?stage(before):''}});
  }
  function milestones(s:GameState,before:number,after:number){
    if(s.project.released)return;
    for(const [threshold,title,text] of [[15,'방향을 정하다','게임의 핵심 규칙이 조금씩 형태를 갖추었다.'],[35,'첫 번째 플레이','이제 종이 위가 아니라 화면 속에서 게임을 확인할 수 있다.'],[60,'돌아가기에는 너무 멀리','지금까지 쌓인 작업이 하나의 작품으로 묶이고 있었다.'],[85,'마지막 항로','출시를 준비할 때가 가까워졌다.'],[100,'이제 세상으로','필수 작업을 마쳤다. 이제 일지에서 게임을 출시하거나 더 다듬을 수 있다.']] as const){
      const project=s.history.projects.at(-1);const seen=project?(project.milestones??=[]):[];
      if(before<threshold&&after>=threshold&&!seen.includes(threshold)){seen.push(threshold);add(s,{kind:'note',title,body:[text]});}
    }
  }
  const events = {
    ...extraEvents,
    ...newEvents,
    ...campaignEvents,
    incident:{title:"일상의 사건",kind:"normal",body:"",choices:[{id:"care",text:"대응한다."},{id:"safe",text:"넘긴다."}]},
    launch:{title:"출시 준비 · 상점 등록",kind:"normal",body:"판매 가격을 정할 시간이다. 몇 달간의 작업에 가격을 매긴다는 일이 낯설었다.",choices:PRICES.map(p=>({id:String(p),text:p===0?"무료":`${p}원`}))},
    sale:{title:"계절 할인 행사",kind:"normal",body:"할인 행사 안내가 도착했다.",choices:[{id:"skip",text:"넘긴다."}]},
    actionChoice:{title:"행동 중 선택",kind:"normal",body:"",choices:[]},
    teamConcern:{title:'작은 균열',sender:'도윤 · 프로그래머',kind:'normal',body:'도윤은 식은 커피를 손에 쥔 채 조심스럽게 말을 꺼냈다.\n\n“대표님, 저희 올해 안에 게임 낼 수 있을까요? 사실 월급도 그렇고…… 좀 걱정이 돼요.”\n\n당신은 지난달에도 비슷한 약속을 했던 것 같았다.',choices:[
      {id:'promise',text:'“올해 안에는 꼭 출시하자.”'},
      {id:'truth',text:'“솔직히 나도 장담은 못 해.”'},
      {id:'rest',text:'“이번 주는 조금 쉬자.”'}]},
    illness:{title:'몸이 보내는 신호',kind:'normal',body:'아침부터 어지러움이 가시지 않았다. 병원에서는 무리한 작업을 줄이고 경과를 보자고 했다.\n\n게임은 기다려주지 않는 것 같았다. 하지만 몸 역시 당신의 말을 들어주지 않았다.',choices:[
      {id:'rest',text:'치료와 휴식에 시간을 쓴다.'},
      {id:'delegate',text:'도윤에게 한동안 개발을 맡긴다.'},
      {id:'push',text:'가능한 범위에서 계속 일한다.'}]},
    leaving:{title:'동료의 하선',kind:'normal',body:'“대표님, 죄송합니다.”\n\n도윤은 한참을 머뭇거리다 다른 회사에 합격했다고 털어놓았다.\n\n“여기서 만든 건 저도 소중해요. 그래도 저도 제 생활이 있잖아요.”\n\n당신이 아무 말도 하지 않자 도윤은 덧붙였다.\n\n“거긴 창문도 있더라고요.”',choices:[
      {id:'ask',text:'한 번만 더 같이 하자고 부탁한다.'},
      {id:'accept',text:'인수인계를 부탁하고 보내준다.'}]},
    kindness:{title:'누군가의 편지',sender:'게임을 기다리는 사람',kind:'normal',body:'메시지함에 처음 보는 사람이 글을 남겼다.\n\n“개발 일지 잘 보고 있습니다. 언젠가 꼭 플레이해 보고 싶어요.”\n\n사무실의 숫자는 여전히 어렵다. 그래도 화면 건너편에 누군가 있다.',choices:[
      {id:'reply',text:'정성껏 답장을 보낸다.'},
      {id:'keep',text:'조용히 저장해 둔다.'}]},
    poseidon:{title:'포세이돈의 해일',kind:'myth',image:'poseidon',body:'한밤중, 플랫폼의 정책이 갑작스럽게 바뀌었다. 작은 스튜디오의 홍보 노출이 급감했고, 준비했던 캠페인에도 차질이 생겼다.\n\n당신이 무엇을 잘못해서가 아니었다. 바다는 언제나 그랬다.',choices:[{id:'endure',text:'남은 계획을 다시 세운다.'}]},
    shipwreck:{title:'파괴된 배',kind:'myth',image:'shipwreck',body:'결국 지켜내지 못했다. 창업 계좌는 텅 비었고, 동료들은 떠났으며, 회사 문에는 더 이상 불이 켜지지 않았다.\n\n오래 믿었던 배가 파도 아래로 사라졌다.',choices:[{id:'drift',text:'작업실을 정리한다.'}]},
    calypso:{title:'주식회사 칼립소',kind:'myth',image:'calypso',body:'주식회사 칼립소의 채용 담당자에게서 연락이 왔다. 월급과 휴가, 입사 지원금은 좋은 조건이었다. 계약서 제12조에는 재직 중 독립 게임 제작과 판매를 금지한다는 문구가 있었다.\n\n“대표님 작품을 오래 눈여겨봤어요. 이제 혼자 모든 걸 감당하지 않아도 됩니다. 저희 회사로 오세요.”\n\n따뜻한 말이었다. 그 말이 더 무섭게 들릴 줄은 아직 몰랐다.',choices:[
      {id:'stay',text:'제안을 받아들여 안정된 직장으로 간다.'},
      {id:'leave',text:'“아니요. 아직 제가 할 일이 있습니다.”'}]},
    calypsoThreat:{title:'칼립소의 분노',kind:'myth',image:'calypso',body:'“다시 떠나시겠다고요?”\n\n그녀의 목소리가 낮아졌다.\n\n“당신이 모든 걸 잃었을 때 누가 도왔는지 잊으셨나요? 지원받았던 비용과 계약 조항부터 확인해야겠네요.”\n\n방금 전까지 안식처였던 곳이 낯선 섬처럼 느껴졌다.',choices:[
      {id:'negotiate',text:'서류를 검토하고 정식으로 독립을 준비한다.'},
      {id:'wait',text:'일단 남아 때를 기다린다.'}]}
  } as Record<EventId,StoryEvent>;
  function chapterEcho(s:GameState){const v=s.voyage;const n=v.chapter;if(v.motifs.includes('chapter'+n))return;v.motifs.push('chapter'+n);const member=s.companyState.team.find(t=>t.active);const active=!!member;const texts:Record<number,string[]>={1:['작업실의 창가에 작은 화분이 놓였다. '+(active?`${member!.name}은 편의점에서 사 온 케이크를 나누어 먹자고 했다.`:'당신은 창가에 작은 컵을 놓았다.'),'아직은 모든 일이 낯설었다. 그러나 내일 할 일을 생각하면 조금 설렜다.'],2:['처음 적어 둔 출시 예정일을 다시 확인했다. 그때는 왜 그렇게 확신할 수 있었을까.','창가의 화분에는 새잎이 하나 돋아 있었다. 작업 목록은 그보다 조금 느리게 줄어들고 있었다.'],3:['휴대전화에 새 알림이 떴다. 지난달에는 아무렇지 않게 열어 보던 것이었다. 요즘은 잠깐 숨을 고르게 된다.','작업 목록과 통장 잔액을 번갈아 확인했다. 처음에는 게임을 만들기 위해 회사를 차렸는데, 이제는 회사를 유지하기 위해 게임을 만들고 있는 것 같았다.'],4:['오래된 기획서의 마지막 수정 날짜는 창업 전이었다. 그때의 자신은 시간과 비용을 얼마나 낙관했을까.','화분의 잎이 조금 말라 있었다. 물을 줄 수 있는 사람이 아직 여기 있다는 사실을 떠올렸다. 내일의 일정은 조금 다르게 적어도 될 것이다.']};add(s,{kind:'chapter',title:['','출항','바람이 멎다','폭풍','폭풍의 한가운데'][n],body:texts[n]??texts[4]});}
  function longScene(s:GameState,a:ActionId,slot:Slot,r:ActionResult,forced:boolean){if(a==='freelance'&&!r.success)return ['납품한 파일을 확인한 담당자가 수정 사항을 보내 왔다. 완성도가 기대에 미치지 못했지만 이미 일한 시간까지 사라진 것은 아니었다.','계약에 따른 보수는 지급된다. 일부 잔금은 검수 이후 들어올 수 있다. 수정 요청이 일정에 들어왔다면 자신의 작품을 만들 시간이 그만큼 줄어들 것이다.'];const contextual=!forced&&contextualScene(s,a,slot,r);if(contextual)return contextual;const authored=!forced&&authoredScene(s,a,slot,r);if(authored)return authored;const line=narrate(s,a,slot,r,forced);const active=s.companyState.team.some(t=>t.active);const dark=s.player.stress>=70||s.voyage.chapter>=3;const night=slot==='night';const open=forced?'일정표를 확인했다. 오늘은 예정했던 일을 할 수 없었다.':night?(s.phase==='employed'?'회사에서 돌아와 저녁을 먹고 나니 시간이 많이 남지 않았다.':'창밖이 어두워질 때쯤, 오늘 남은 시간을 어떻게 쓸지 생각했다.'):(active?'작업실에 도착해 컴퓨터를 켰다. 책상에는 지난번에 정리하지 못한 메모가 남아 있었다.':'오늘도 자신의 자리에서 일과를 시작했다.');
    const endings:Record<ActionId,string[]>={develop:[r.success?'수정한 부분을 다시 실행했다. 처음 보는 사람도 의도한 대로 이해해 줄까.':'이전 버전과 지금의 화면을 나란히 띄웠다. 어디서부터 다시 확인해야 할지 작업 목록에 적었다.',dark?'개발 진척이라는 숫자는 조금씩 움직이고 있었다. 그런데 남은 시간에 관한 계산은 점점 자주 하게 되었다.':'아직 보여줄 수 없는 부분은 많았지만, 어제보다 게임에 가까워졌다는 사실만큼은 분명했다.'],polish:['같은 장면을 몇 번이나 반복해 보았다. 이용자는 이 차이를 알아차릴까.','완성도라는 것은 어디서 끝낼지 결정하는 일이기도 했다.'],fix:['수정한 내용을 목록에 적고 이전 빌드도 남겨 두었다. 오류가 다시 나타날 가능성을 완전히 배제할 수는 없었다.','오늘의 성과를 누군가 알아보지 못한다면 오히려 잘된 일일 것이다.'],freelance:['의뢰인에게 보낼 파일과 자신의 프로젝트는 서로 다른 폴더에 있었다.',dark?'입금 예정일을 달력에 표시했다. 그보다 먼저 나가야 하는 돈이 있는지 확인했다.':'작업을 마치면 자기 게임으로 돌아갈 수 있다는 생각으로 시간을 보냈다.'],marketing:['게시글을 확인하고 통계 페이지를 닫았다가 다시 열었다.','만든 사람에게 익숙한 장면이 누군가에게는 낯선 첫인상이라는 사실을 생각했다.'],study:['예제와 자신의 코드를 번갈아 보며 메모했다. 오늘 배운 것이 언제 쓰일지는 아직 알 수 없었다.','당장 진척도에는 표시되지 않는 시간이었다. 그래도 그것이 전부 헛된 시간은 아니었다.'],rest:[dark?'쉬기로 했지만 한동안 밀린 일의 목록이 머리에서 떠나지 않았다. 휴대전화를 내려놓고 잠시 창문을 열었다.':'게임과 무관한 일들을 하나씩 해냈다. 그런 시간이 있다는 사실을 잊고 있었다.','내일도 자신이 할 수 있는 만큼만 해 보기로 했다.'],job:['업무 메일을 닫고 출입증을 가방에 넣었다. 오늘 만든 것은 자신의 프로젝트가 아니었다.','그래도 퇴근 뒤의 시간만큼은 아직 자신에게 남아 있었다.']};return [open,line,...endings[a]];}
  function eventFor(s:GameState,id:EventId):StoryEvent{const extra=journeyEvent(s,id)??companyEvent(s,id);if(extra)return extra;const base=id==='incident'?incidentEvent(s):id==='poseidon'?stormEvent(s):id==='sale'?saleEvent(s):id==='actionChoice'?actionEvent(s):id==='grant'&&s.campaign.offer?offerEvent(s):enrichEvent(s,id,events[id as keyof typeof events]);const event={...base,choices:base.choices.map(x=>({...x}))};const members=active(s);const member=members.find(x=>x.id===company(s).target)??members[0];if(id==='shipwreck'&&s.journey11?.forcedWreck)return {...event,title:'더 이상 배를 유지할 수 없다',body:'유예 기간이 끝났다. 미납된 비용과 남은 계약을 정리해야 한다. 아직 만들고 싶은 게임이 남아 있었지만 회사는 더 이상 운영할 수 없었다.',choices:[{id:'end',text:'끝을 받아들인다.'}]};if(id==='shipwreck'&&!s.wreck85?.confirmed&&(members.length||company(s).office!=='home'))event.choices.splice(1,0,{id:'shrink',text:'회사를 닫기 전에 운영 규모를 줄일 방법을 찾는다.'});if(id==='leaving'&&member)return {...event,sender:member.name,body:`${member.name}은 다른 곳에서 일할 생각이라고 말했다. 함께 만든 것들은 소중하지만, 자신의 생활도 중요했다.\n\n함께한 ${s.history.turns-person(member).joined}주를 떠올렸다.`};if(id==='scylla'&&members.length)return {...event,body:event.body+`\n\n현재 함께 일하는 사람은 ${members.map(x=>x.name).join(', ')}. 작품을 줄이는 대신 고용을 정리할 수도 있다.`,choices:[...event.choices,...(members.some(x=>person(x).skill>=65&&person(x).trust>=60)&&s.narrative.refusal85!=='scylla'?[{id:'assist',text:'동료의 기술적 대안을 검토한다.',check:{ability:'insight' as const,difficulty:12}}]:[]),...members.map(x=>({id:`crew:${x.id}`,text:`${x.name}과 고용 관계를 정리한다. (월 ${person(x).salary}만 원 절감, 퇴직 정산 별도)`}))]};if(id==='aeolus'&&members.length){event.body+=`\n\n${members.map(x=>`${x.name} (${person(x).trust>=60?'대표를 신뢰하고 있다':'계약 조건에 불안함을 느낀다'})`).join(', ')}. 계약에는 핵심 인력 유지 조건이 있었다.`;event.choices=event.choices.map(x=>x.id==='repair'?{...x,text:'직원들과 계획을 공개적으로 검토하고 최종 협의를 마친다.',check:{ability:'speech',difficulty:members.every(m=>person(m).trust>=65)?11:members.some(m=>person(m).trust<35)?18:15}}:x);}
 if(['circe','aeolus','helios','lotus','sirens','charybdis','polyphemus','shipwreck'].includes(id)&&members.length){const opinions=members.map(x=>`${x.name}: “${person(x).trait==='창작자형'?'처음 만들려던 게임도 잊지 않았으면 해요.':person(x).trait==='안정추구형'?'다음 달 급여와 운영비부터 확인해요.':person(x).trait==='생활중심형'?'계속 이렇게 무리할 수는 없어요.':'우리에게 감당할 수 있는 선택인지 같이 봐요.'}”`);return {...event,body:event.body+'\n\n'+opinions.join('\n\n')};}if(id==='nausicaa'){const former=s.companyState.team.filter(x=>!x.active&&person(x).trust>=55).at(-1);if(former)return {...event,body:event.body.replace('예전에 함께 일했던 사람에게서',`${former.name}에게서`)};return {...event,body:event.body.replace('예전에 함께 일했던 사람에게서','다른 인디 개발자에게서')};}return {...event,body:member?event.body.replaceAll('도윤',member.name):event.body.replaceAll('도윤','동료'),sender:member?event.sender?.replaceAll('도윤',member.name):event.sender,choices:event.choices.map(c=>({...c,text:c.text.replaceAll('도윤',member?.name??'동료')}))};}
  return {eventFor,chapterEcho,money,pick,date,add,addPrologue,seedAction,milestones,events};
})();
