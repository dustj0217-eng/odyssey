import {WorkReview} from './JourneyPanel';
import {useState} from 'react';
import {PRICES,DISCOUNTS,fairPrice} from '@/lib/stories/indie-developer/systems/economy';
import type {GameState} from '@/lib/stories/indie-developer/types';
export function ReleaseSetup({game,onChoice}:{game:GameState;onChoice:(id:string)=>void}){
 const [price,setPrice]=useState(9900),[discount,setDiscount]=useState(0);
 const ratio=price/fairPrice(game.project),actual=Math.round(price*(1-discount/100));
 return <section className="pending launch-setup"><div className="eyebrow">상점 등록</div><h2>{game.game}</h2><p className="hint">{game.project.genre} · 정가와 출시 할인을 결정합니다.</p><WorkReview game={game}/><h3>정식 판매 가격</h3><div className="launch-prices">{PRICES.map(p=><button key={p} className={`button ${p===price?'primary':'secondary'}`} aria-pressed={p===price} onClick={()=>{setPrice(p);if(!p)setDiscount(0);}}>{p?p.toLocaleString('ko-KR')+'원':'무료'}</button>)}</div><h3>출시 기념 할인</h3><div className="preset-row">{DISCOUNTS.map(d=><button key={d} disabled={!price} aria-pressed={d===discount} className={`button tiny ${d===discount?'primary':'secondary'}`} onClick={()=>setDiscount(d)}>{d?`${d}%`:'없음'}</button>)}</div><div className="money-line"><span>출시 판매가</span><strong>{actual.toLocaleString('ko-KR')}원</strong></div><p className="hint">{price===0?'무료 공개 · 직접 판매 수입 없음':ratio>1.35?'높은 가격만큼 더 높은 완성도가 기대됩니다.':ratio<.65?'부담 없이 접근할 수 있지만 장당 수익이 낮습니다.':'작품의 분량과 완성도를 고려한 가격대입니다.'} 판매대금은 다음 달 정산됩니다.</p><button className="button primary full" onClick={()=>onChoice(`${price}:${discount}`)}>이 가격으로 출시</button><button className="button secondary full" onClick={()=>onChoice("defer")}>아직 출시하지 않는다.</button></section>;
}
