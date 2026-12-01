'use client';
import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { StartScreen } from './StartScreen';
import { Diary } from './Diary';
import { Messages } from './Messages';
import { Planner } from './Planner';
import { Status } from './Status';
import { MythOverlay } from './MythOverlay';
import { Icon, type IconName } from './GameUI';
import { createGame, clone, loadGame, resetGame, saveGame } from '@/lib/state';
import {fixedSlot} from '@/lib/campaign';
import { Rules } from '@/lib/rules';
import { phaseTitle } from '@/lib/voyage';
import { FloatingMessages } from './FloatingMessages';
import { Story } from '@/lib/story';
import { stage } from '@/lib/narration';
import { DATA } from '@/lib/data';
import type { GameState, Role, Tab, Slot, ActionId, EventId } from '@/lib/types';

export default function GameShell(){
  const [game,setGame]=useState<GameState|null>(null);
  const [tab,setTab]=useState<Tab>('diary');
  const [speed,setSpeed]=useState(50);
  const [ready,setReady]=useState(false);
  const [debug,setDebug]=useState(false);
  const [readThrough,setReadThrough]=useState(0);
  const markRead=useCallback((id:number)=>setReadThrough(n=>Math.max(n,id)),[]);

  useEffect(()=>{
    const saved=loadGame();
    if(saved){Rules.maybeCloseMonth(saved);saveGame(saved);}
    setGame(saved);
    setReadThrough(saved?.storyIndex??0);
    setDebug(new URLSearchParams(window.location.search).has('debug'));
    setReady(true);
  },[]);
  // Follow the latest diary text, including typewriter growth and newly revealed buttons.
  // A reader scrolling up is free to browse; returning near the bottom resumes following.
  const storyIndex=game?.storyIndex;
  useLayoutEffect(()=>{
    if(tab!=='diary'||storyIndex===undefined)return;
    const diary=document.querySelector<HTMLElement>('.diary-screen');
    const root=document.scrollingElement;
    if(!diary||!root)return;
    let following=true;
    let lastTop=root.scrollTop;
    const nearBottom=()=>root.scrollHeight-root.clientHeight-root.scrollTop<=48;
    const follow=()=>{
      if(!following)return;
      window.scrollTo({top:root.scrollHeight,behavior:'instant'});
      lastTop=root.scrollTop;
    };
    const onScroll=()=>{
      const top=root.scrollTop;
      if(top<lastTop-1)following=false;
      else if(nearBottom())following=true;
      lastTop=top;
    };
    const onWheel=(event:WheelEvent)=>{if(event.deltaY<0)following=false;};
    const onArchive=(event:Event)=>{
      if(event.target instanceof HTMLDetailsElement&&event.target.open)following=false;
    };
    const observer=new ResizeObserver(follow);
    observer.observe(diary);
    const shell=diary.closest('.app-shell');
    if(shell)observer.observe(shell);
    window.addEventListener('scroll',onScroll,{passive:true});
    window.addEventListener('wheel',onWheel,{passive:true});
    window.addEventListener('resize',follow);
    diary.addEventListener('toggle',onArchive,true);
    follow();
    return ()=>{
      observer.disconnect();
      window.removeEventListener('scroll',onScroll);
      window.removeEventListener('wheel',onWheel);
      window.removeEventListener('resize',follow);
      diary.removeEventListener('toggle',onArchive,true);
    };
  },[tab,storyIndex]);

  const change=useCallback((fn:(s:GameState)=>boolean, nextTab?:Tab)=>{
    if(!game)return;
    const draft=clone(game);
    if(!fn(draft))return;
    saveGame(draft);
    if(nextTab==='planner')markRead(game.storyIndex);
    setGame(draft);
    if(nextTab)setTab(nextTab);
  },[game,markRead]);

  function start(company:string,title:string,role:Role,genre:string){
    const fresh=createGame(company,title,role,genre);
    Story.addPrologue(fresh);
    setReadThrough(0);
    saveGame(fresh);
    setGame(fresh);setTab('diary');
    window.scrollTo({top:0});
  }
  function setSchedule(week:number,slot:Slot,action:ActionId){
    change(s=>{
      const allowedSlots: readonly Slot[] =
        DATA.ACTIONS[action]?.slots ?? [];

      if (
        week < s.week || fixedSlot(s,week,slot) || s.phase==='drift' ||
        week >= 4 ||
        s.pending ||
        s.cursor ||
        s.ending ||
        !allowedSlots.includes(slot)
      ) {
        return false;
      }
      if(s.phase==='employed' && slot==='day')return false;
      if(s.phase!=='employed'&&action==='job')return false;
      s.schedule[week][slot]=action;return true;
    });
  }
  function reset(){
    if(!window.confirm('현재 항해 기록을 삭제하고 새로 시작할까요? 필요한 경우 일지를 먼저 저장해 주세요.'))return;
    resetGame();setGame(null);setTab('diary');window.scrollTo({top:0});
  }
  function exportText(){
    if(!game)return;
    const lines=[`21세기 오디세이 — ${game.company}`,`처음 바라던 게임: ${game.history.projects[0]?.title||game.game}`,''];
    game.log.forEach(entry=>{
      lines.push(`[${entry.when}] ${entry.title||''}`);
      if(entry.speaker)lines.push(`${entry.speaker}:`);
      lines.push(...entry.body);
      if(entry.check)lines.push(`${entry.check.label} 판정 ${entry.check.success?'성공':'실패'}: D20 ${entry.check.die}, ${entry.check.total}/${entry.check.difficulty}`);
      if(entry.delta)lines.push(`(${entry.delta})`);
      lines.push('');
    });
    const blob=new Blob(['\ufeff'+lines.join('\n')],{type:'text/plain;charset=utf-8'});
    const url=URL.createObjectURL(blob);
    const anchor=document.createElement('a');
    anchor.href=url;anchor.download='나의_항해일지.txt';document.body.appendChild(anchor);anchor.click();anchor.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function newProject(){
    const name=window.prompt('다음에 만들 게임의 이름을 정해 주세요.','두 번째 항해');
    if(name!==null){const genre=window.prompt('다음 작품의 장르를 정해 주세요.',game?.project.genre||'스토리 게임');change(s=>Rules.newProject(s,name,genre?.trim().slice(0,24)||s.project.genre),'diary');}
  }
  function changeTab(next:Tab){if(next===tab)return;if(game&&next!=='diary')markRead(game.storyIndex);setTab(next);if(next!=='diary')window.scrollTo({top:0});}
  if(!ready)return <div className="loading-screen">항해 일지를 펼치는 중…</div>;
  if(!game)return <div className="app-shell"><StartScreen onStart={start}/></div>;
  const prior=tab==='diary'&&readThrough<game.storyIndex?game.log.findLast(e=>e.id<=readThrough&&e.hud)?.hud:undefined;
  const hud=prior??{health:game.player.health,stress:game.player.stress,cash:game.companyState.cash,savings:game.player.savings,progress:game.project.progress,stage:stage(game.project)};
  return <div className="app-shell">
    <header className="header">
      <div className="header-row">
        <span className="brand">
          {game.phase==='voyage'?game.company:phaseTitle[game.phase]}
        </span>
        <span className="header-right">
          {Story.date(game)}{game.week?` · ${game.week}주차`:''}
        </span>
      </div>
      <div className="mini-stats">
        <div className="hud-stat tone-health">
          <Icon name="heart"/>
          <b>{hud.health}</b>
          <span>건강</span>
        </div>
        <div className="hud-stat tone-stress">
          <Icon name="stress"/>
          <b>{hud.stress}</b>
          <span>스트레스</span>
        </div>
        <div className="hud-stat tone-money">
          <Icon name="wallet"/>
          <b>{Math.round(hud.cash).toLocaleString('ko-KR')}만</b>
          <span>회사 자금</span>
        </div>
        <div className="hud-stat tone-team">
          <Icon name="wallet"/>
          <b>{Math.round(hud.savings).toLocaleString('ko-KR')}만</b>
          <span>개인 저축</span>
        </div>
      </div>
      <div className="hud-project"><span>{hud.stage}</span><div className="hud-progress"><i style={{width:`${hud.progress}%`}}/></div><b>{hud.progress}%</b></div>
    </header>
    {tab==='diary'?<Diary game={game} readThrough={readThrough} onRead={markRead} onPlan={()=>changeTab('planner')} onChoice={choice=>change(s=>Rules.choose(s,choice),'diary')}
      onAdvance={()=>change(Rules.advanceWeek,'diary')} onNextMonth={()=>change(Rules.nextMonth,'planner')}
      onExport={exportText} onReset={reset} speed={speed} onSpeed={setSpeed} onRelease={()=>change(Rules.release,'diary')}/>:
    tab==='planner'?<Planner game={game} onSchedule={setSchedule}
      onAdvance={()=>change(Rules.advanceWeek,'diary')} onNextMonth={()=>change(Rules.nextMonth,'planner')}
      onShowDiary={()=>changeTab('diary')} onPreset={preset=>change(s=>{if(s.pending||s.ending||s.cursor)return false;for(let i=s.week;i<4;i++)for(const slot of ['day','night'] as Slot[])if(!fixedSlot(s,i,slot)&&s.phase!=='drift')s.schedule[i][slot]=preset[i][slot];return true;})}/>:
    tab==='messages'?<Messages game={game} onDiary={()=>changeTab('diary')}/>:<Status game={game} debug={debug} onTransfer={()=>change(Rules.transfer,'diary')}
      onRecruit={()=>change(Rules.recruit,'diary')} onRelease={()=>change(Rules.release,'diary')}
      onNewProject={newProject} onSolo={()=>change(Rules.goSolo,'diary')} onJob={()=>change(Rules.searchJob,'diary')} onFinish={()=>change(Rules.finishVoyage,'diary')} onAnnounce={()=>change(Rules.announce,'diary')} onLeaveCalypso={()=>change(Rules.leaveCalypso,'diary')}
      onReset={reset} onExport={exportText} onDebug={(id:EventId)=>change(s=>Rules.openEvent(s,id),'diary')}/>}
    <nav className="bottom-nav" aria-label="게임 메뉴">
      {([['diary','book','일지'],['planner','calendar','일정'],['status','person','상태']] as [Tab,IconName,string][]).map(([id,icon,label])=><button
        key={id} className={`nav-btn ${tab===id?'active':''}`} onClick={()=>changeTab(id)} aria-current={tab===id?'page':undefined}>
        <Icon name={icon} className="nav-icon"/><span>{label}</span>
      </button>)}
    </nav>
    {!game.ending&&<FloatingMessages game={game} onRead={id=>change(s=>{const sender=id!==null&&id<0?s.voyage.messages.find(m=>m.id===-id)?.from.split(' · ')[0]:undefined;s.voyage.messages.forEach(m=>{if(id===null||m.id===id||sender&&m.from.split(' · ')[0]===sender)m.read=true});return true;})}/>}
    <MythOverlay game={game} eventId={readThrough>=game.storyIndex?game.pending:null} onChoose={choice=>change(s=>Rules.choose(s,choice),'diary')}/>
  </div>;
}
