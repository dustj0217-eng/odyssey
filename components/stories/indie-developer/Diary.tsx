import {JourneyPanel,AnnualReport,type JourneyAction} from './JourneyPanel';
import type {Work} from '@/lib/stories/indie-developer/systems/company';
import {stopReason} from '@/lib/stories/indie-developer/game/journey';
import {DATA} from '@/lib/stories/indie-developer/config/data';
import {Planning} from './Planning';
import {ReleaseSetup} from './ReleaseSetup';
import { useEffect, useState } from 'react';
import { Icon } from '@/components/GameUI';
import { actionEvent, endingTitles, phaseTitle } from '@/lib/stories/indie-developer/game/voyage';
import { ChoiceList } from './ChoiceList';
import { Story } from '@/lib/stories/indie-developer/narrative/story';
import type { GameState, DiaryEntry, CheckResult } from '@/lib/stories/indie-developer/types';

interface Props {
  compact:boolean; auto:boolean; onCompact:(v:boolean)=>void; onAuto:()=>void; onJourney:(id:JourneyAction)=>void; onAssign:(id:string,t:Work)=>void;
  game: GameState; readThrough:number; onRead:(id:number)=>void;
  onCard:()=>void; onEnding:()=>void; onPlanningOpen:()=>void; onPlanningReroll:()=>void; onPlanningSelect:(i:number,title:string)=>void; onPlanningStart:()=>void;
  onChoice:(choice:string)=>void; onAdvance:()=>void; onNextMonth:()=>void; onExport:()=>void; onReset:()=>void; onPlan:()=>void; speed:number; onSpeed:(n:number)=>void; onRelease:()=>void;
}
function Roll({check}:{check:CheckResult}){
  const {die,total,difficulty,bonus,fatigue,nightPenalty,success,label}=check;
  const natural=die===20?' · 자연 20 (자동 성공)':die===1?' · 자연 1 (자동 실패)':'';
  return <div className={`roll-card ${success?'roll-success':'roll-fail'}`}>
    <div className="roll-die" aria-label={`주사위 ${die}`}><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 3 L58 18 L58 46 L32 61 L6 46 L6 18 Z M32 3 L15 43 L58 18 L32 61 L6 18 L49 43 L32 3 M15 43 L49 43" fill="none" stroke="currentColor" strokeWidth="1.3"/></svg><b>{die}</b></div>
    <div><strong>{label} 판정 {check.outcome==='critical'?'대성공':check.outcome==='fumble'?'대실패':success?'성공':'실패'}</strong><details className="roll-math"><summary>판정 상세</summary>D20 {die} + 능력 {bonus}{fatigue?` − 피로 ${fatigue}`:''}{nightPenalty?` − 야간 ${nightPenalty}`:''} = {total} / 난이도 {difficulty}{natural}</details></div>
  </div>;
}
function visibleDelta(delta:string){return delta.split(' · ').filter(d=>/^(건강|스트레스|개발 진척|진척|개인 저축|회사 자금|회사 잔고|출시 판매|회사 매출|개인 매출|회사 고정비|개인 개발 비용|생활비 청구|회사 비용|개인 비용|정산 입금|판매 정산 입금|신규 판매 정산 예정|정산 예정|출시작 매출|미납 내역|팀원 |채용 비용|현재 작품 매출|퇴사 보류)/.test(d)).slice(0,4);}
function Entry({entry,characters=Infinity,showCheck=true,complete=true}: {entry:DiaryEntry;characters?:number;showCheck?:boolean;complete?:boolean}) {
  let remaining=characters;
  const paragraphs=entry.body.map(p=>{const chars=Array.from(p);const text=chars.slice(0,Math.max(0,remaining)).join('');remaining-=chars.length;return text});
  return <article className={`chapter ${entry.action?.slot==='night'?'night-chapter':''} ${entry.kind==='note'?'note':''}`} id={`entry-${entry.id}`}>
    <div className="chapter-marker">{entry.action?.slot==='night'?'밤 · ':''}{entry.when}</div>
    {entry.title && <h2>{entry.title}</h2>}
    {entry.action?.stage&&<div className="stage-tag">{entry.action.stage}</div>}
    
    {entry.body.length===1&&entry.check&&<Roll check={entry.check}/>}
    <div className={entry.kind==='dialogue'?'dialogue':undefined}>
      {(entry.kind==='dialogue'||entry.speaker)&&<div className="speaker">{entry.speaker??'대화'}</div>}
      {paragraphs.map((p,i)=>(p||(!complete&&i===0))?<div key={i}>{i===1&&entry.check&&showCheck&&<Roll check={entry.check}/>}<p className="story-paragraph">{p}{!complete&&i===Math.max(0,paragraphs.reduce((last,p,j)=>p?j:last,-1))&&<span className="typing-caret" aria-hidden="true"/>}</p></div>:null)}
    </div>
    {complete&&entry.delta&&visibleDelta(entry.delta).length>0 && <div className="delta action-delta">{visibleDelta(entry.delta).map((d,i)=><span key={i} className={['스트레스','피로','고립감','기술 부채','버그 위험'].some(k=>d.includes(k))?(d.includes('+')?'delta-bad':'delta-good'):d.includes('버그 위험')?(d.includes('+')?'delta-bad':'delta-good'):d.includes('+')?'delta-good':d.includes('−')||/ -\d/.test(d)?'delta-bad':''}>{d}</span>)}</div>}
  </article>
}
export function Diary({compact,auto,onCompact,onAuto,onJourney,onAssign,game,readThrough,onRead,onChoice,onAdvance,onNextMonth,onExport,onReset,onPlan,speed,onSpeed,onRelease,onCard,onEnding,onPlanningOpen,onPlanningReroll,onPlanningSelect,onPlanningStart}:Props){
  const pending=game.pending?Story.eventFor(game,game.pending):null;
  let start=game.log.length;
  const last=game.log[game.log.length-1];
  while(start>0 && game.log[start-1].when===last?.when)start--;
  // 주요 사건을 독립 장면으로 표시한다. 이전 일지는 보존하고 접어 둔다.
  if(game.pending&&game.pending!=='actionChoice'){const scene=game.journey11?.sceneStart;const i=scene!==undefined?game.log.findIndex(e=>e.id===scene):-1;if(i>=0)start=i;}
  const past=game.log.slice(0,start), current=game.log.slice(start);
  const ordinary=(e:DiaryEntry)=>compact&&!!e.action&&!e.myth;

  // Read-through is held in GameShell so switching tabs cannot replay finished entries.
  const report=game.pending==='annualReport'?game.journey11?.reports.at(-1):undefined;
  const active=current.find(e=>e.id>readThrough&&!ordinary(e)&&!(report&&e.title==='연말 정산서'));
  const [frame,setFrame]=useState({id:-1,ticks:0});
  const ticks=frame.id===active?.id?frame.ticks:0;
  const length=active?active.body.reduce((n,p)=>n+Array.from(p).length,0):0;
  const checkDelay=0;
  const visible=Math.max(0,ticks-checkDelay);
  const typing=!!active&&!auto;
  useEffect(()=>{
    if(!active||auto)return;
    const id=active.id;
    if(speed===0||window.matchMedia('(prefers-reduced-motion: reduce)').matches){onRead(last!.id);return;}
    const timer=window.setInterval(()=>setFrame(old=>({id,ticks:old.id===id?old.ticks+1:1})),speed);
    return ()=>window.clearInterval(timer);
  },[active?.id,onRead,last?.id,speed,auto]);
  useEffect(()=>{if(active&&visible>=length&&ticks>=checkDelay+2)onRead(active.id)},[active?.id,visible,length,ticks,checkDelay,onRead]);
  const reveal=()=>{if(typing&&active)onRead(active.id)};
  // 짧은 일상만 남은 경우에도 신화 공개의 읽기 경계를 갱신한다.
  useEffect(()=>{if(!active&&last&&last.id>readThrough)onRead(last.id)},[active?.id,last?.id,readThrough,onRead]);
  const stop=stopReason(game);
  const [archiveOpen,setArchiveOpen]=useState(false);
  const controls=<div className="choice-dock">{game.history.turns===0?<button className="button primary full" onClick={onPlan}>첫 달 일정 확인하기 →</button>:<><button className="button primary full" disabled={auto||!!stop} onClick={game.week===4&&game.flags.monthSettled?onNextMonth:onAdvance}>{game.cursor?(compact?'남은 일상 마치기':'밤의 기록 읽기'):game.week===4&&game.flags.monthSettled?'지난 계획으로 다음 달 시작':compact?'한 주를 보낸다.':'다음 기록 읽기'} →</button><button className="button secondary full" disabled={!auto&&!!stop} onClick={onAuto}>{auto?'자동 진행 멈추기':'특별한 일이 생길 때까지 살아간다.'}</button>{stop&&<p className="hint">{stop}부터 확인해 주세요.</p>}<button className="button ghost full" disabled={auto} onClick={onPlan}>일정 확인 및 변경</button></>}<p className="hint center-note">{game.week}/4주 진행 · 자동 진행은 선택과 카드, 출시 검토, 연말 정산 앞에서 멈춥니다.</p></div>;

  return <main className="container diary-screen">
    <div className="page-intro"><h1 className="section-title">{game.company}의 기록</h1><div className="hint">{game.game} · {game.ending?'항해 종료':phaseTitle[game.phase]}</div><label className="speed-control">일상 기록 <select value={compact?"short":"full"} onChange={e=>onCompact(e.target.value==="short")} disabled={auto}><option value="short">한 줄 요약</option><option value="full">상세 일지</option></select></label><label className="speed-control">타이핑 <select value={speed} onChange={e=>onSpeed(Number(e.target.value))}><option value={85}>느리게</option><option value={50}>보통</option><option value={25}>빠르게</option><option value={0}>즉시</option></select></label></div>
    {auto&&<button className="button secondary full" onClick={onAuto}>자동 진행 중 · 멈추기</button>}
    {past.length>0&&<details className="archive" open={archiveOpen} onToggle={e=>setArchiveOpen(e.currentTarget.open)}><summary><Icon name="book"/>이전 기록 <span>{past.length}개</span></summary>{archiveOpen&&<div>{past.map(entry=><Entry key={entry.id} entry={entry}/>)}</div>}</details>}
    <div id="current-chapter" key={game.pending?`scene-${game.journey11?.sceneStart}-${game.pending}`:"daily"} onClick={typing?reveal:undefined} className={typing?'is-typing':''}>
      <div id="diary-entries">{current.filter(entry=>auto||!active||entry.id<=active.id).map(entry=>report&&entry.title==='연말 정산서'?<AnnualReport key={entry.id} report={report}/>:ordinary(entry)?<div key={entry.id} className="journey-line"><span>{DATA.ACTIONS[entry.action!.id].label} · {entry.action!.slot==='night'?'밤':'낮'}</span><p>{entry.title==='일감을 찾지 못했다'?'새로운 외주 일감을 찾지 못했다.':(entry.body[0]??'').split('\n')[0].slice(0,72)+((entry.body[0]??'').split('\n')[0].length>72?'…':'')} {entry.delta&&<small>{visibleDelta(entry.delta).join(' · ')}</small>}</p></div>:<Entry key={entry.id} entry={entry} characters={!auto&&entry.id===active?.id?visible:Infinity} showCheck={auto||entry.id!==active?.id||visible>=Array.from(entry.body[0]??'').length} complete={auto||entry.id!==active?.id}/>)}</div>
      {typing?<button type="button" className="button ghost full typing-skip" onClick={e=>{e.stopPropagation();reveal()}}>탭하여 전문 보기</button>:game.planning?<Planning game={game} onOpen={onPlanningOpen} onReroll={onPlanningReroll} onSelect={onPlanningSelect} onStart={onPlanningStart}/>:game.narrative.postCard||game.myth&&!game.economy.mythRevealed?<button className="button story-gate full" disabled={game.cardReady85} onClick={onCard}>{game.myth==='poseidon'?'소식을 확인한다.':game.narrative.postCard==='aeolus'?'마지막 메일을 확인한다.':game.narrative.postCard==='circe'?'계약의 결과를 받아들인다.':game.narrative.postCard==='lotus'?'오래된 기획서를 바라본다.':'그 순간을 돌아본다.'}</button>:game.ending?<div className="end-screen"><p>이제 당신이 걸어온 길을 돌아볼 시간이다.</p><button className="button story-gate full" onClick={onEnding}>지나온 항해를 돌아본다.</button></div>:game.pending==='launch'?<ReleaseSetup game={game} onChoice={onChoice}/>:pending&&(pending.kind==='normal'||game.economy.mythRevealed||!game.myth)?<section className="pending" id="current-choice"><div className="eyebrow">당신의 선택</div><ChoiceList game={game} event={pending} onChoice={onChoice}/></section>:game.narrative.postCard||pending?.kind==='myth'?<p className="notice">정체불명의 카드가 도착했습니다.</p>:<>{!auto&&<JourneyPanel game={game} onAction={onJourney} onAssign={onAssign}/>}{controls}</>}
    </div>

    {!typing&&!game.planning&&!game.pending&&!game.ending&&game.phase==='voyage'&&!game.project.released&&game.project.progress>=100&&game.history.turns<game.economy.releaseBlockedUntil&&<p className="notice">상점 심사 중 · 출시까지 최소 {game.economy.releaseBlockedUntil-game.history.turns}주</p>}
    {game.log.length>0&&<div className="page-number">— {game.log.length} —</div>}
  </main>;
}
