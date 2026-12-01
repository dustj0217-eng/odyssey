import { useState } from 'react';
import { DATA } from '@/lib/data';
import { Story } from '@/lib/story';
import type { EventId,GameState } from '@/lib/types';
import {ChoiceList} from './ChoiceList';
export function MythOverlay({eventId,game,onChoose}:{eventId:EventId|null;game:GameState;onChoose:(id:string)=>void}){const [revealed,setRevealed]=useState('');if(!eventId)return null;const event=Story.events[eventId];if(event.kind!=='myth')return null;const key=`${eventId}-${game.storyIndex}`,show=revealed===key;return <div className="myth-backdrop"><section className="myth-dialog" role="dialog" aria-modal="true" aria-labelledby="myth-heading"><div className="event-mark">MYTHOS · 항해의 시련</div>{event.image&&<img className="myth-image" src={DATA.CARD_IMAGES[event.image]} alt={`${event.title} 신화 카드`}/>}<h2 className="myth-title" id="myth-heading">{event.title}</h2>{show?<><p className="myth-text" style={{whiteSpace:'pre-line'}}>{event.body}</p><ChoiceList game={game} event={event} onChoice={onChoose}/></>:<button className="button secondary full" onClick={()=>setRevealed(key)}>카드를 뒤집는다</button>}</section></div>}
