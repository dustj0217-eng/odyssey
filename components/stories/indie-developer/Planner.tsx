import {stopReason} from '@/lib/stories/indie-developer/game/journey';
import {fixedSlot} from '@/lib/stories/indie-developer/systems/campaign';
import { useState } from 'react';
import { Icon, actionIcon } from '@/components/GameUI';
import { DATA, ACTION_IDS } from '@/lib/stories/indie-developer/config/data';
import { Story } from '@/lib/stories/indie-developer/narrative/story';
import type { GameState, Slot, ActionId, WeekSchedule } from '@/lib/stories/indie-developer/types';

interface Props {
  game:GameState;
  onSchedule:(week:number,slot:Slot,action:ActionId)=>void;
  onAdvance:()=>void;
  onNextMonth:()=>void;
  onShowDiary:()=>void; onPreset:(p:string)=>void; onAccount:(owner:'personal'|'company')=>void;
}
export function Planner({game,onSchedule,onAdvance,onNextMonth,onShowDiary,onPreset,onAccount}:Props){
  const [editing,setEditing]=useState<{week:number;slot:Slot}|null>(null);
  const locked=!!game.pending||!!game.ending||!!game.cursor||!!game.planning||!!game.narrative.postCard;const drift=game.phase==='drift';
  

  function options(slot:Slot){
    return ACTION_IDS.filter(id=>{
      const allowedSlots: readonly Slot[] = DATA.ACTIONS[id].slots;
      return allowedSlots.includes(slot) &&
        (game.phase==='employed'?id==='job'||id==='rest'||id==='study'||id==='develop'||id==='polish'||id==='fix':id!=='job');
    });
  }
  return <main className="container">
    <div className="page-intro">
      <h1 className="section-title">{Story.date(game)}의 일정</h1>
      <p className="hint">
        지난달 계획은 자동으로 유지됩니다. 필요한 때만 수정하세요. 고정된 일정은 변경할 수 없습니다.
      </p>
    </div>
    <details className="panel action-guide" open={game.history.turns===0?true:undefined}><summary>행동 설명 · 처음이라면 읽어 주세요</summary>{ACTION_IDS.filter(id=>id!=='job'||game.phase==='employed').map(id=><p key={id}><b>{DATA.ACTIONS[id].label}</b> — {DATA.ACTIONS[id].hint}</p>)}</details>
    {game.phase==='voyage'&&<div className="panel"><b>외주 = 내 게임과 별개로 돈 버는 일</b><p className="hint">다른 사람이나 회사의 일을 맡아 보수를 받습니다. 어느 계좌로 받을지 결정하세요.</p><div className="preset-row">{(['personal','company'] as const).map(o=><button key={o} disabled={locked} className={`button tiny ${game.economy.freelanceAccount===o?'primary':'secondary'}`} onClick={()=>onAccount(o)}>{o==='personal'?'개인 생활비':'회사 운영비'}</button>)}</div></div>}
    <div className="preset-row">{(['균형','개발 집중','외주로 돈 벌기','휴식 우선','출시 준비'] as const).map((label,i)=><button className="button tiny secondary" disabled={locked||drift} key={label} onClick={()=>onPreset(['balanced','develop','income','recovery','polish'][i])}>{label}</button>)}</div>
    <div className="schedule-board">
      <div className="schedule-head">
        <span>주차</span><span><Icon name="sun"/>낮</span><span><Icon name="moon"/>밤</span>
      </div>
      {game.schedule.map((week,i)=><section className={`planner-week ${i<game.week?'is-done':''}`} key={i}>
        <div className="week-row"><div className="week-top"><b>{String(i+1).padStart(2,'0')}</b><span>{i<game.week?'완료':i===game.week?'다음':'주차'}</span></div>
          {(['day','night'] as Slot[]).map(slot=>{
            const special=fixedSlot(game,i,slot);const action=drift?'rest':week[slot];
            const disabled=locked||i<game.week||!!special||drift;
            const selected=editing?.week===i&&editing.slot===slot;
            return <button key={slot} type="button" className={`schedule-tile ${special?special.forced?'forced-slot':'reserved-slot':drift?'forced-slot':''}`} data-action={action} disabled={disabled} aria-expanded={selected&&!disabled} aria-label={`${i+1}주차 ${slot==='day'?'낮':'밤'}: ${special?.label??(drift?'생활 정리':DATA.ACTIONS[action].label)}`} onClick={()=>setEditing(selected?null:{week:i,slot})}><Icon name={actionIcon(action)}/><span>{special?.label??(drift?(slot==='day'?'폐업 후 정리':'생활 정리'):DATA.ACTIONS[action].label)}</span>{(special||drift)&&<small>고정</small>}{!disabled&&<Icon name="arrow" className="tile-arrow"/>}</button>;
          })}
        </div>
        {editing?.week===i&&!locked&&!drift&&i>=game.week&&!fixedSlot(game,i,editing.slot)&&<div className="action-picker"><div className="picker-heading">{i+1}주차 · {editing.slot==='day'?'낮':'밤'} 행동 선택</div><div className="action-grid">
          {options(editing.slot).map(id=><button key={id} type="button" className="action-tile" data-action={id} aria-pressed={week[editing.slot]===id} onClick={()=>{onSchedule(i,editing.slot,id);setEditing(null);}}><Icon name={actionIcon(id)}/><span>{DATA.ACTIONS[id].label}</span>{week[editing.slot]===id&&<Icon name="check" className="selected-check"/>}</button>)}
        </div></div>}
      </section>)}
    </div>
    {game.pending||game.cursor?<p className="notice">
      진행 중인 사건을 먼저 선택해 주세요. 
      <button className="button tiny secondary" onClick={onShowDiary}>
        일지로 돌아가기
      </button></p>:
      game.ending?null:stopReason(game)?<button className="button primary full" onClick={onShowDiary}>{stopReason(game)} · 일지에서 확인</button>:game.week===4&&game.flags.monthSettled?<button className="button primary full" onClick={onNextMonth}>다음 달 계획하기</button>:
      <button className="button primary full" onClick={onAdvance}>{game.week?'다음 주 항해 진행':'이 일정으로 한 달 시작'} →</button>}
  </main>;
}
