'use client';
import {STORIES,STORY_IDS,canStartStory,type StoryId,type AvailableStoryId} from '@/lib/stories/registry';

/** 목록은 registry에서 읽는다. 미정인 이야기는 잠금 상태로만 보여 준다. */
export function StoryPicker({onBack,onSelect}:{onBack:()=>void;onSelect:(id:AvailableStoryId)=>void}){
  const select=(id:StoryId)=>{if(canStartStory(id))onSelect(id);};
  return <main className="od-menu od-story-picker">
    <button type="button" className="od-back" onClick={onBack}>← 타이틀</button>
    <div className="od-kicker">WHERE IS YOUR ITHACA?</div>
    <h1>새로운 항해</h1>
    <p className="od-picker-intro">당신은 어떤 항해를 시작하시겠습니까?</p>
    <div className="od-story-list">
      {STORY_IDS.map(id=>{const story=STORIES[id];return <button type="button" key={id} className={`od-story-option${story.available?'':' locked'}`} disabled={!story.available} onClick={()=>select(id)}>
        <span className="od-story-number">{story.number}</span>
        <span className="od-story-copy"><strong>{story.title}</strong><small>{story.description}</small></span>
        <span className="od-story-status">{story.available?'출항 ›':'잠김'}</span>
      </button>})}
    </div>
    <p className="od-picker-foot">아직 이름이 정해지지 않은 항해들이 기다리고 있습니다.</p>
  </main>;
}
