import type {CheckResult} from './dice';
/** 다른 이야기에서도 사용할 수 있는 시간·일지 자료형. 저장 시 기존 필드명 그대로 사용한다. */
export type Slot = 'day' | 'night';
export interface Timeline<Entry> {year:number;month:number;week:number;log:Entry[];storyIndex:number;}
export interface NarrativeEntry {id:number;when:string;kind:'chapter'|'dialogue'|'note'|'event';title?:string;speaker?:string;body:string[];delta?:string;myth?:boolean;check?:CheckResult;}
export interface Message {id:number;from:string;body:string;turn:number;urgent:boolean;read:boolean;}
