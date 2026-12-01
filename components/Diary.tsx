import { useEffect, useState } from 'react';
import { Icon } from './GameUI';
import { Story } from '@/lib/story';
import type { GameState, DiaryEntry, CheckResult } from '@/lib/types';

interface Props {
  game: GameState; readThrough:number; onRead:(id:number)=>void;
  onChoice:(choice:string)=>void; onAdvance:()=>void; onNextMonth:()=>void; onExport:()=>void; onReset:()=>void; onPlan:()=>void;
}
function Roll({check}:{check:CheckResult}){
  const {die,total,difficulty,bonus,fatigue,nightPenalty,success,label}=check;
  const natural=die===20?' · 자연 20 (자동 성공)':die===1?' · 자연 1 (자동 실패)':'';
  return <div className={`roll-card ${success?'roll-success':'roll-fail'}`}>
    <div className="roll-die" aria-label={`주사위 ${die}`}><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 3 L58 18 L58 46 L32 61 L6 46 L6 18 Z M32 3 L15 43 L58 18 L32 61 L6 18 L49 43 L32 3 M15 43 L49 43" fill="none" stroke="currentColor" strokeWidth="1.3"/></svg><b>{die}</b></div>
    <div><strong>{label} 판정 {success?'성공':'실패'}</strong><div className="roll-math">D20 {die} + 능력 {bonus}{fatigue?` − 피로 ${fatigue}`:''}{nightPenalty?` − 야간 ${nightPenalty}`:''} = {total} / 난이도 {difficulty}{natural}</div></div>
  </div>;
}
function Entry({entry,characters=Infinity,showCheck=true,complete=true}: {entry:DiaryEntry;characters?:number;showCheck?:boolean;complete?:boolean}) {
  let remaining=characters;
  const paragraphs=entry.body.map(p=>{const chars=Array.from(p);const text=chars.slice(0,Math.max(0,remaining)).join('');remaining-=chars.length;return text});
  return <article className={`chapter ${entry.kind==='note'?'note':''}`} id={`entry-${entry.id}`}>
    <div className="chapter-marker">{entry.when}</div>
    {entry.title && <h2>{entry.title}</h2>}
    {entry.action?.stage&&<div className="stage-tag">{entry.action.stage}</div>}
    {entry.check&&showCheck&&<Roll check={entry.check}/>}
    <div className={entry.kind==='dialogue'?'dialogue':undefined}>
      {(entry.kind==='dialogue'||entry.speaker)&&<div className="speaker">{entry.speaker??'대화'}</div>}
      {paragraphs.map((p,i)=>(p||(!complete&&i===0))?<p className="story-paragraph" key={i}>{p}{!complete&&i===Math.max(0,paragraphs.reduce((last,p,j)=>p?j:last,-1))&&<span className="typing-caret" aria-hidden="true"/>}</p>:null)}
    </div>
    {complete&&entry.delta && <div className="delta action-delta">{entry.delta.split(' · ').map((d,i)=><span key={i} className={d.includes('스트레스')?(d.includes('+')?'delta-bad':'delta-good'):d.includes('버그 위험')?(d.includes('+')?'delta-bad':'delta-good'):d.includes('+')?'delta-good':d.includes('−')||/ -\d/.test(d)?'delta-bad':''}>{d}</span>)}</div>}
  </article>
}
export function Diary({game,readThrough,onRead,onChoice,onAdvance,onNextMonth,onExport,onReset,onPlan}:Props){
  const pending=game.pending?Story.events[game.pending]:null;
  let start=game.log.length;
  const last=game.log[game.log.length-1];
  while(start>0 && game.log[start-1].when===last?.when)start--;
  const past=game.log.slice(0,start), current=game.log.slice(start);
  // Read-through is held in GameShell so switching tabs cannot replay finished entries.
  const active=current.find(e=>e.id>readThrough);
  const [frame,setFrame]=useState({id:-1,ticks:0});
  const ticks=frame.id===active?.id?frame.ticks:0;
  const length=active?active.body.reduce((n,p)=>n+Array.from(p).length,0):0;
  const checkDelay=active?.check?8:0;
  const visible=Math.max(0,(ticks-checkDelay)*2);
  const typing=!!active;
  useEffect(()=>{
    if(!active)return;
    const id=active.id;
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){onRead(last!.id);return;}
    const timer=window.setInterval(()=>setFrame(old=>({id,ticks:old.id===id?old.ticks+1:1})),30);
    return ()=>window.clearInterval(timer);
  },[active?.id,onRead,last?.id]);
  useEffect(()=>{if(active&&visible>=length&&ticks>=checkDelay+2)onRead(active.id)},[active?.id,visible,length,ticks,checkDelay,onRead]);
  const reveal=()=>{if(typing&&last)onRead(last.id)};
  return <main className="container diary-screen">
    <div className="page-intro"><h1 className="section-title">{game.company}의 기록</h1><div className="hint">{game.game} · {game.phase==='calypso'?'칼립소의 섬에서 머무는 중':game.ending?'항해 종료':'당신의 항해는 진행 중'}</div></div>
    {past.length>0&&<details className="archive" key={game.log.length}><summary><Icon name="book"/>이전 기록 <span>{past.length}개</span></summary><div>{past.map(entry=><Entry key={entry.id} entry={entry}/>)}</div></details>}
    <div id="current-chapter" onClick={typing?reveal:undefined} className={typing?'is-typing':''}>
      <div id="diary-entries">{current.filter(entry=>!active||entry.id<=active.id).map(entry=><Entry key={entry.id} entry={entry} characters={entry.id===active?.id?visible:Infinity} showCheck={entry.id!==active?.id||ticks>=2} complete={entry.id!==active?.id}/>)}</div>
      {typing?<button type="button" className="button ghost full typing-skip" onClick={e=>{e.stopPropagation();reveal()}}>탭하여 전문 보기</button>:game.ending?<div className="end-screen"><div className="eyebrow">결말 · 익사</div><h2>이 항해는 여기까지입니다.</h2><p>처음 바라던 곳에 도착하지는 못했습니다. 다만 그동안 남긴 기록은 사라지지 않습니다.</p><button className="button secondary full" onClick={onExport}>항해 일지 저장하기</button><button className="button ghost full" onClick={onReset}>새 항해 시작하기</button></div>:pending?.kind==='normal'?<section className="pending" id="current-choice"><div className="eyebrow">당신의 선택</div>{pending.choices.map((choice,i)=><button className="choice-button" key={choice.id} disabled={choice.minCash!==undefined&&game.companyState.cash<choice.minCash} onClick={()=>onChoice(choice.id)}><span className="choice-number">{String(i+1).padStart(2,'0')}</span><span>{choice.text}{choice.minCash!==undefined&&game.companyState.cash<choice.minCash?' (자금 부족)':''}</span><Icon name="arrow"/></button>)}</section>:pending?.kind==='myth'?<p className="notice">신화 사건이 진행 중입니다. 나타난 카드에서 선택해 주세요.</p>:game.week===4&&game.flags.monthSettled?<div className="choice-dock"><button className="button primary full" onClick={onNextMonth}>다음 달 일정 짜기 →</button></div>:<div className="choice-dock"><button className="button primary full" onClick={game.history.turns===0?onPlan:onAdvance}>{game.history.turns===0?'첫 달 일정 짜기':game.week===0?'이번 달 항해 시작':'다음 주 기록 읽기'} →</button><p className="hint center-note">{game.week}/4주 진행 · 계획은 일정표에서 바꿀 수 있습니다.</p></div>}
    </div>
    {game.log.length>0&&<div className="page-number">— {game.log.length} —</div>}
  </main>;
}
