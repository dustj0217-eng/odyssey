import {names,type CardId} from './cards';
import type {Memory} from './memory';
/** 도감은 직업에 의존하지 않는다. 동일 항해/사건은 중복 집계하지 않는다. */
export type CardCollection={cards:Partial<Record<CardId,{count:number;events:Memory[]}>>;seen:string[]};
export function collectCards(p:CardCollection,voyageId:string,discovered:readonly string[],memories:readonly Memory[]){for(const raw of discovered){const card=raw as CardId;if(!names[card])continue;const key=`${voyageId}:card:${card}`;const r=p.cards[card]??={count:0,events:[]};if(!p.seen.includes(key)){p.seen.push(key);r.count++;}for(const m of memories.filter(x=>x.card===card)){const k=`${voyageId}:${m.id}`;if(!p.seen.includes(k)){p.seen.push(k);r.events.push({...m,id:k});}}}}
