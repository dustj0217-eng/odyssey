import {useState} from 'react';
import {names} from '@/lib/stories/indie-developer/narrative/mythos';
import {CardArt} from '@/components/shared/CardArt';
import {DATA} from '@/lib/stories/indie-developer/config/data';
import {Story} from '@/lib/stories/indie-developer/narrative/story';
import type {GameState,EventId} from '@/lib/stories/indie-developer/types';
export function MythOverlay({eventId,game,onReveal}:{eventId:EventId|null;game:GameState;onReveal:()=>void}){
 const [flipped,setFlipped]=useState(false);

 const post=game.narrative.postCard;if(!post&&(!eventId||game.economy.mythRevealed))return null;
 const e=eventId?Story.eventFor(game,eventId):null;const card=post??e?.image;if(!card)return null;const name=names[card];
 return <div className="myth-backdrop mystery-backdrop" role="dialog" aria-modal="true" aria-label={flipped?'신화 카드 공개':'정체불명의 카드'}><div className="mystery-content">
 <button autoFocus type="button" className={`mystery-card ${flipped?'flipped':''}`} onClick={()=>setFlipped(true)} aria-label={flipped?'공개된 카드':'카드를 뒤집는다'}>
  <span className="mystery-inner"><span className="mystery-face mystery-back"><span className="mystery-frame"><span className="mystery-question">?</span></span></span><span className="mystery-face mystery-front">{flipped&&(<CardArt id={card}/>)}</span></span>
 </button><p aria-live="polite">{flipped?name:'카드를 뒤집으세요.'}</p>{flipped&&<button className="myth-continue" onClick={onReveal}>일지로 돌아간다.</button>}
 </div></div>;
}
