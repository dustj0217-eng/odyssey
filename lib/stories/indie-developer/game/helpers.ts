import type {GameState} from '../types';
import {clamp} from '../../../engine/math';
/** 여러 개발자 전용 규칙에서 공유하는 상태 검사 및 수치 변경. */
export function livingTeam(s:GameState){return s.companyState.team.filter(t=>t.active)}
export function chg<T extends object,K extends keyof T>(_s:GameState,where:T,key:K,amount:number,min=0,max=100){
    const old=where[key]; if(typeof old==='number')where[key]=clamp(old+amount,min,max) as T[K];
  }
export function isReady(s:GameState){return !s.pending && !s.ending && !s.narrative.postCard && !s.planning}
