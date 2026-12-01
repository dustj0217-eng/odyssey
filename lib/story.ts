import {narrate,stage} from "./narration";
import {extraEvents} from "./events";
import { DATA } from "./data";
import type {GameState,ActionId,Slot,DiaryEntry,EventId,StoryEvent,ActionResult} from "./types";

/* 서술 데이터: 게임 규칙에서 분리하여 문장과 대화를 마음껏 다듬을 수 있습니다. */
export const Story = (()=>{
  const D=DATA;
  const money = (n:number) => `${n<0?'−':''}${Math.abs(Math.round(n)).toLocaleString('ko-KR')}만 원`;
  const pick = (values: string[]): string => values[Math.floor(Math.random()*values.length)];
  const date = (s:GameState) => `제${s.year}년 ${D.MONTH_NAMES[s.month-1]}`;
  function add(s:GameState, entry:Omit<DiaryEntry,"id"|"when">) {
    s.storyIndex += 1;
    s.log.push({id:s.storyIndex,when:`${date(s)} · ${s.week?s.week+'주차':'월초'}`,...entry});
  }
  function addPrologue(s:GameState) {
    add(s,{kind:'chapter',title:'서막 · 출항',body:[
      '트로이에서 이타카로 돌아가는 데에는 십 년이 걸렸다고 한다. 누구는 파도를 탓하고, 누구는 신들을 탓한다. 항해를 시작할 때 그 끝을 아는 사람은 없었다.',
      `당신의 회사 이름은 ‘${s.company}’. 처음 만들기로 한 게임은 ‘${s.game}’이다. 장르는 ${s.project.genre}.`,
      '당신에게는 번듯한 사무실 대신 비좁은 작업실이, 거대한 선단 대신 오래된 컴퓨터 두 대가 있다. 그리고 아직은 미래를 믿어주는 동료 한 명이 있다.',
      '오늘 당신은 첫 번째 달의 일정을 작성한다. 몇 년 뒤에도 이 선택을 기억할지는 알 수 없다.'
    ]});
    add(s,{kind:'dialogue',speaker:'도윤 · 프로그래머',body:['“대표님. 여기 와이파이는 잘 되죠?”','“……일단 그것부터 확인하고 시작합시다.”']});
  }
  function seedAction(s:GameState,action:ActionId,slot:Slot,r:ActionResult,forced=false){
    const {before,after,delta,...check}=r;
    add(s,{kind:'chapter',title:`${slot==='day'?'낮':'밤'} · ${D.ACTIONS[action].label}`,body:[narrate(s,action,slot,r,forced)],delta,check:check.checked?check:undefined,action:{id:action,slot,stage:['develop','polish','fix'].includes(action)?stage(before):''}});
  }
  function milestones(s:GameState,before:number,after:number){
    if(s.project.released)return;
    for(const [threshold,title,text] of [[15,'방향을 정하다','게임의 핵심 규칙이 조금씩 형태를 갖추었다.'],[35,'첫 번째 플레이','이제 종이 위가 아니라 화면 속에서 게임을 확인할 수 있다.'],[60,'돌아가기에는 너무 멀리','지금까지 쌓인 작업이 하나의 작품으로 묶이고 있었다.'],[85,'마지막 항로','출시를 준비할 때가 가까워졌다.'],[100,'이제 세상으로','필수 작업을 마쳤다. 상태 / 경영에서 게임을 출시하거나 더 다듬을 수 있다.']] as const){
      const project=s.history.projects.at(-1);const seen=project?(project.milestones??=[]):[];
      if(before<threshold&&after>=threshold&&!seen.includes(threshold)){seen.push(threshold);add(s,{kind:'note',title,body:[text]});}
    }
  }
  const events:Record<EventId,StoryEvent> = {
    ...extraEvents,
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
    shipwreck:{title:'파괴된 배',kind:'myth',image:'shipwreck',body:'결국 지켜내지 못했다. 창업 계좌는 텅 비었고, 동료들은 떠났으며, 회사 문에는 더 이상 불이 켜지지 않았다.\n\n오래 믿었던 배가 파도 아래로 사라졌다.',choices:[{id:'fate',text:'마지막 운명을 받아들인다.'}]},
    calypso:{title:'칼립소의 제안',kind:'myth',image:'calypso',body:'회사가 사라진 뒤, 이름 있는 게임 회사의 임원에게서 전화가 왔다.\n\n“대표님 작품을 오래 눈여겨봤어요. 이제 혼자 모든 걸 감당하지 않아도 됩니다. 저희 회사로 오세요.”\n\n따뜻한 말이었다. 그 말이 더 무섭게 들릴 줄은 아직 몰랐다.',choices:[
      {id:'stay',text:'제안을 받아들여 안정된 직장으로 간다.'},
      {id:'leave',text:'“아니요. 아직 제가 할 일이 있습니다.”'}]},
    calypsoThreat:{title:'칼립소의 분노',kind:'myth',image:'calypso',body:'“다시 떠나시겠다고요?”\n\n그녀의 목소리가 낮아졌다.\n\n“당신이 모든 걸 잃었을 때 누가 도왔는지 잊으셨나요? 지원받았던 비용과 계약 조항부터 확인해야겠네요.”\n\n방금 전까지 안식처였던 곳이 낯선 섬처럼 느껴졌다.',choices:[
      {id:'negotiate',text:'서류를 검토하고 정식으로 독립을 준비한다.'},
      {id:'wait',text:'일단 남아 때를 기다린다.'}]}
  };
  return {money,pick,date,add,addPrologue,seedAction,milestones,events};
})();
