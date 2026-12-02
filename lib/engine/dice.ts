import {randomInt} from './math';
/** 판정 엔진은 플레이어의 직업이나 능력치 이름을 알지 않는다. */
export interface D20Spec { label:string; difficulty:number; bonus:number; fatigue:number; nightPenalty:number }
export interface CheckResult extends D20Spec { success:boolean; die:number; total:number; checked:boolean; outcome?:'critical'|'success'|'fail'|'fumble' }
/** 기존 자연 1/20 규칙 유지. 확률 표기와 실제 판정은 같은 함수를 사용한다. */
export function succeeds(die:number,c:D20Spec){return die===20||(die!==1&&die+c.bonus-c.fatigue-c.nightPenalty>=c.difficulty);}
export function chanceForSpec(spec:D20Spec){return Array.from({length:20},(_,i)=>i+1).filter(d=>succeeds(d,spec)).length*5;}
export function resolveD20(spec:D20Spec,die=randomInt(1,20)):CheckResult{const success=succeeds(die,spec);return {...spec,die,total:die+spec.bonus-spec.fatigue-spec.nightPenalty,success,checked:true,outcome:die===20?'critical':die===1?'fumble':success?'success':'fail'};}
