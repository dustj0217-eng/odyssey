'use client';
import { useCallback, useEffect, useLayoutEffect, useState, useRef } from 'react';
import {TitleMenu,EndingScreen} from './TitleMenu';
import {emptyProfile,loadProfile,storeProfile,updateProfile} from '@/lib/stories/indie-developer/game/profile';
import {recap} from '@/lib/stories/indie-developer/narrative/mythos';
import { StartScreen } from './StartScreen';
import { StoryPicker } from '@/components/StoryPicker';
import {canStartStory,type AvailableStoryId} from '@/lib/stories/registry';
import { Diary } from './Diary';
import type {JourneyAction} from './JourneyPanel';
import {stopReason} from '@/lib/stories/indie-developer/game/journey';
import { Messages } from './Messages';
import { Planner } from './Planner';
import { Company } from './Company';
import { Status } from './Status';
import { MythOverlay } from './MythOverlay';
import { Icon, type IconName } from '@/components/GameUI';
import { createGame, clone, loadGame, resetGame, saveGame } from '@/lib/stories/indie-developer/game/state';
import {fixedSlot} from '@/lib/stories/indie-developer/systems/campaign';
import { Rules } from '@/lib/stories/indie-developer/game/rules';
import { phaseTitle } from '@/lib/stories/indie-developer/game/voyage';
import { FloatingMessages } from './FloatingMessages';
import { Story } from '@/lib/stories/indie-developer/narrative/story';
import { stage } from '@/lib/stories/indie-developer/narrative/narration';
import { DATA } from '@/lib/stories/indie-developer/config/data';
import type { GameState, Role, Tab, Slot, ActionId, EventId } from '@/lib/stories/indie-developer/types';

export default function GameShell(){
  const [game,setGame]=useState<GameState|null>(null);
  const [screen,setScreen]=useState<'title'|'stories'|'start'|'game'>('title');
  const [profile,setProfile]=useState(emptyProfile);
  const [warning,setWarning]=useState(false);
  const [flashDone,setFlashDone]=useState(false);
  const busy=useRef(false);
  const [tab,setTab]=useState<Tab>('diary');
  const [speed,setSpeed]=useState(50);
  const [compact,setCompact]=useState(true);
  const [auto,setAuto]=useState(false);
  const [ready,setReady]=useState(false);
  const [debug,setDebug]=useState(false);
  const [readThrough,setReadThrough]=useState(0);
  const markRead=useCallback((id:number)=>setReadThrough(n=>Math.max(n,id)),[]);

  useEffect(()=>{
    const saved=loadGame();
    if(saved){Rules.maybeCloseMonth(saved);saveGame(saved);}
    setGame(saved);
    const p=loadProfile();if(saved)updateProfile(p,saved);setProfile(p);setWarning(!storeProfile(p));
    try{const sp=localStorage.getItem('odyssey-speed');if(sp!==null&&[0,25,50,85].includes(Number(sp)))setSpeed(Number(sp));}catch{}
    try{setCompact(localStorage.getItem('odyssey-compact')!=='full');}catch{}
    setReadThrough(saved?.storyIndex??0);
    setDebug(new URLSearchParams(window.location.search).has('debug'));
    setReady(true);
  },[]);
  // Follow the latest diary text, including typewriter growth and newly revealed buttons.
  // A reader scrolling up is free to browse; returning near the bottom resumes following.
  const storyIndex=game?.storyIndex;
  useLayoutEffect(()=>{
    if(screen!=='game'||tab!=='diary'||storyIndex===undefined)return;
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
  },[tab,storyIndex,screen]);

  const change=useCallback((fn:(s:GameState)=>boolean, nextTab?:Tab, brief=false)=>{
    if(!game||busy.current)return;
    busy.current=true;window.setTimeout(()=>{busy.current=false},180);
    const draft=clone(game);
    if(!fn(draft)){setAuto(false);return;}
    if(brief){if(stopReason(draft))setAuto(false);const scene=draft.pending?draft.journey11?.sceneStart:undefined;markRead(scene!==undefined?Math.max(0,scene-1):draft.narrative.postCard?Math.max(0,draft.storyIndex-1):draft.storyIndex);}
    if(!nextTab&&tab!=='diary')markRead(draft.storyIndex);
    const saved=saveGame(draft);
    const p=updateProfile(clone(profile),draft);setProfile(p);setWarning(!storeProfile(p)||!saved);
    if(nextTab==='planner')markRead(game.storyIndex);
    setGame(draft);
    if(nextTab)setTab(nextTab);
  },[game,markRead,profile,tab]);
  // 한 번에 한 주만 실행하고 저장한다. 실제 선택은 절대 자동으로 누르지 않는다.
  useEffect(()=>{if(!auto)return;if(!game||screen!=='game'||tab!=='diary'||stopReason(game)){setAuto(false);return;}const id=window.setTimeout(()=>change(s=>Rules.advanceCompressed(s,true),'diary',true),380);return ()=>window.clearTimeout(id);},[auto,game,screen,tab,change]);
  function toggleAuto(){if(auto){setAuto(false);return;}if(game&&!stopReason(game)){setCompact(true);setAuto(true);}}
  function changeCompact(v:boolean){setCompact(v);try{localStorage.setItem('odyssey-compact',v?'short':'full');}catch{}}
  function advance(){setAuto(false);change(compact?Rules.advanceCompressed:Rules.advanceWeek,'diary',compact);}
  function nextMonth(){setAuto(false);change(Rules.nextMonth,'diary',compact);}
  function journeyAction(id:JourneyAction){setAuto(false);change(s=>{switch(id){
    case 'companyIncome': case 'personalIncome': if(!Rules.preset(s,'income'))return false;s.economy.freelanceAccount=id==='companyIncome'?'company':'personal';return true;
    case 'transfer': return Rules.transfer(s);case 'draw':return Rules.drawOwner(s);case 'home':return Rules.goSolo(s);case 'counsel':return Rules.openEvent(s,'counseling');case 'newProject':return Rules.requestPlanning(s);case 'review':return Rules.requestRelease(s);case 'deferReview':return Rules.deferReview(s);case 'ackRelease':return Rules.acknowledgeRelease(s);case 'recovery':return Rules.preset(s,'recovery');case 'companyAccount':case 'personalAccount':s.economy.freelanceAccount=id==='companyAccount'?'company':'personal';return true;
  }},undefined,false);}


  // 항해 목록을 여는 것만으로 현재 저장을 삭제하지 않는다. 실제 출항할 때만 교체한다.
  function selectStory(id:AvailableStoryId){if(!canStartStory(id))return;if(game&&!game.ending&&!window.confirm('현재 진행 중인 항해를 새 항해로 교체할까요? 발견한 카드와 업적은 보존됩니다.'))return;setScreen('start');window.scrollTo({top:0});}
  function start(company:string,title:string,role:Role,genre:string,reason:string){
    const fresh=createGame(company,title,role,genre);
    fresh.narrative.reason=reason.trim().slice(0,160)||fresh.narrative.reason;Story.addPrologue(fresh);Rules.requestPlanning(fresh,true);
    setFlashDone(false);setScreen('game');const p=updateProfile(clone(profile),fresh);setProfile(p);setWarning(!storeProfile(p));
    setReadThrough(0);
    if(!saveGame(fresh))setWarning(true);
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
        s.pending || s.narrative.postCard || s.planning ||
        s.cursor ||
        s.ending ||
        !allowedSlots.includes(slot)
      ) {
        return false;
      }
      if(s.phase==='employed' && slot==='day')return false;
      if(s.phase!=='employed'&&action==='job')return false;
      s.schedule[week][slot]=action;if(s.journey11?.nextPlan)s.journey11.nextPlan[week][slot]=action;return true;
    });
  }
  function reset(){
    if(!window.confirm('현재 항해 기록을 삭제하고 새로 시작할까요? 필요한 경우 일지를 먼저 저장해 주세요.'))return;
    resetGame();setGame(null);setScreen('stories');setTab('diary');window.scrollTo({top:0});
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
    change(s=>Rules.requestPlanning(s),'diary');
  }
  function changeTab(next:Tab){setAuto(false);if(next===tab)return;if(game?.planning||game?.pending||game?.narrative.postCard){if(next==='planner')return;}if(game&&next!=='diary')markRead(game.storyIndex);setTab(next);if(next!=='diary')window.scrollTo({top:0});}
  if(!ready)return <div className="loading-screen">항해 일지를 펼치는 중…</div>;
  const changeSpeed=(n:number)=>{setSpeed(n);try{localStorage.setItem('odyssey-speed',String(n));}catch{}};
  const menu=()=>{setAuto(false);setScreen('title');window.scrollTo({top:0});};
  if(screen==='title')return <div className="title-shell"><TitleMenu game={game} profile={profile} warning={warning} onContinue={()=>{setScreen('game');setFlashDone(false);window.scrollTo({top:0});}} onNew={()=>{setScreen('stories');window.scrollTo({top:0});}} speed={speed} onSpeed={changeSpeed}/></div>;
  if(screen==='stories')return <div className="title-shell"><StoryPicker onBack={menu} onSelect={selectStory}/></div>;
  if(screen==='start'||!game)return <div className="app-shell"><button className="button ghost full" onClick={()=>{setScreen('stories');window.scrollTo({top:0});}}>← 항해 선택</button><StartScreen onStart={start}/></div>;
  if(game.ending&&!game.narrative.postCard&&(game.ending85??'intro')!=='intro')return <div className="title-shell"><EndingScreen game={game} speed={speed} onStage={stage=>change(s=>{s.ending85=stage;return true;})} onMenu={menu} onExport={exportText}/></div>;
  const prior=tab==='diary'&&readThrough<game.storyIndex?game.log.findLast(e=>e.id<=readThrough&&e.hud)?.hud:undefined;
  const hud=prior??{health:game.player.health,stress:game.player.stress,cash:game.companyState.cash,savings:game.player.savings,progress:game.project.progress,stage:stage(game.project)};
  return <div className="app-shell">
    <header className="header">
      <div className="header-row"><button className="menu-return" onClick={menu} aria-label="타이틀로 돌아가기">메뉴</button>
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
    {tab==='diary'?<Diary compact={compact} auto={auto} onCompact={changeCompact} onAuto={toggleAuto} onJourney={journeyAction} onAssign={(id,t)=>change(s=>Rules.assign(s,id,t))} game={game.ending?{...game,log:game.log.filter(e=>e.title!=='항해의 끝 · 에필로그')}:game} readThrough={readThrough} onRead={markRead} onPlan={()=>changeTab('planner')} onChoice={choice=>change(s=>Rules.choose(s,choice),'diary')}
      onAdvance={advance} onNextMonth={nextMonth}
      onCard={()=>change(Rules.acknowledgeCard,'diary')} onEnding={()=>change(s=>{s.ending85='recap';return true;},'diary')} onPlanningOpen={()=>change(Rules.planningOpen,'diary')} onPlanningReroll={()=>change(Rules.planningReroll,'diary')} onPlanningSelect={(i,title)=>change(s=>Rules.selectIdea(s,i,title),'diary')} onPlanningStart={()=>change(Rules.planningStart,'planner')} onExport={exportText} onReset={menu} speed={speed} onSpeed={changeSpeed} onRelease={()=>change(Rules.requestRelease,'diary')}/>:
    tab==='planner'?<Planner game={game} onSchedule={setSchedule}
      onAdvance={advance} onNextMonth={nextMonth}
      onShowDiary={()=>changeTab('diary')} onPreset={preset=>change(s=>Rules.preset(s,preset))} onAccount={owner=>change(s=>{if(s.pending||s.cursor||s.ending||s.phase!=='voyage')return false;s.economy.freelanceAccount=owner;return true;})}/>:
    tab==='company'?<Company game={game} onHire={()=>change(Rules.recruit)} onMove={o=>change(s=>Rules.requestMove(s,o),'diary')} onExit={id=>change(s=>Rules.requestExit(s,id),'diary')} onAssign={(id,t)=>change(s=>Rules.assign(s,id,t))} onTalk={id=>change(s=>Rules.talk(s,id))} onRaise={id=>change(s=>Rules.raise(s,id))}/>:tab==='messages'?<Messages game={game} onDiary={()=>changeTab('diary')}/>:<Status game={game} debug={debug} onTransfer={()=>change(Rules.transfer)}
      onFreelanceAccount={owner=>change(s=>{if(s.pending||s.cursor||s.ending||s.phase!=='voyage')return false;s.economy.freelanceAccount=owner;return true;})} onDraw={()=>change(Rules.drawOwner)} onRecruit={()=>change(Rules.recruit)} onRelease={()=>change(Rules.requestRelease,'diary')}
      onNewProject={newProject} onSolo={()=>change(Rules.goSolo,'diary')} onJob={()=>change(Rules.searchJob,'diary')} onFinish={()=>change(Rules.finishVoyage,'diary')} onAnnounce={()=>change(Rules.announce,'diary')} onLeaveCalypso={()=>change(Rules.leaveCalypso,'diary')}
      onReset={reset} onExport={exportText} onDebug={(id:EventId)=>change(s=>Rules.openEvent(s,id),'diary')}/>}
    {warning&&<p role="alert">영구 기록 저장 공간이 부족합니다. 일지를 내보내 주세요.</p>}
    <nav className="bottom-nav" aria-label="게임 메뉴">
      {([['diary','book','일지'],['planner','calendar','일정'],['status','person','상태'],['company','team','회사']] as [Tab,IconName,string][]).map(([id,icon,label])=><button
        key={id} className={`nav-btn ${tab===id?'active':''}`} onClick={()=>changeTab(id)} aria-current={tab===id?'page':undefined}>
        <Icon name={icon} className="nav-icon"/><span>{label}</span>
      </button>)}
    </nav>
    {!game.ending&&<FloatingMessages game={game} onRead={id=>change(s=>{const sender=id!==null&&id<0?s.voyage.messages.find(m=>m.id===-id)?.from.split(' · ')[0]:undefined;s.voyage.messages.forEach(m=>{if(id===null||m.id===id||sender&&m.from.split(' · ')[0]===sender)m.read=true});return true;})}/>}
    {tab==='diary'&&game.cardReady85&&(game.narrative.postCard||game.myth&&!game.economy.mythRevealed)&&readThrough>=((game.ending?game.log.filter(e=>e.title!=='항해의 끝 · 에필로그').at(-1)?.id:game.storyIndex)??0)&&<MythOverlay key={`${game.narrative.postCard||game.myth}-${game.storyIndex}`} game={game} eventId={game.myth} onReveal={()=>change(Rules.revealMyth,'diary')}/>}
  </div>;
}
