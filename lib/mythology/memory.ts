import type {CardId} from './cards';
/** 신화 카드와 회고에 연결할 기억. 문장 생성 및 성립 조건은 이야기별로 처리한다. */
export type Memory={id:string;turn:number;when:string;title:string;text:string;card?:CardId;choice?:string;detail?:string;weight:number};
