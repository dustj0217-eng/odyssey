'use client';
import {useState} from 'react';
import {names,CARD_IMAGES,type CardId} from '@/lib/mythology/cards';
/** 모든 항해에서 동일한 카드 원본 경로를 사용한다. */
export function CardArt({id}:{id:CardId}){const [failed,setFailed]=useState(false);const [fallback,setFallback]=useState(false);if(failed)return <span className="missing-art">✧<br/>{names[id]}</span>;return <img src={fallback?'/cards/shipwreck.webp':CARD_IMAGES[id]} alt={names[id]} onError={()=>{if(id==='shipwreck'&&!fallback)setFallback(true);else setFailed(true);}}/>;}
