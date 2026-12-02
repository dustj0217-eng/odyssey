/** 개발자 이야기의 주요 고정 설정값. 현금·급여는 만 원, 판매가는 원.
 * 0.9.0 값을 유지한다. 정산 공식과 사건별 금액은 각 시스템에 남겨 둔다.
 */
export const BALANCE={
  INITIAL_COMPANY_CASH: 1650,
  INITIAL_PERSONAL_CASH: 650,
  MONTHLY_COMPANY_OVERHEAD: 345,
  MONTHLY_PERSONAL_COST: 150,
  FREELANCE_BASE: 105,
  DEFAULT_SALARY: 240,
  INSURANCE_RATE: .105,
  LIVING_SAVING: 123,
  LIVING_TIGHT: 104,
};
export const PRICES=[0,4900,7900,9900,14900,19900,24900,29900];
export const DISCOUNTS=[0,10,15,20];
export type Office='home'|'shared'|'small'|'medium';
export const offices:Record<Office,{name:string;rent:number;base:number;max:number;move:number}>={home:{name:'자택 개발',rent:0,base:30,max:0,move:12},shared:{name:'공유 작업실',rent:25,base:35,max:1,move:25},small:{name:'소형 독립 작업실',rent:45,base:35,max:2,move:40},medium:{name:'중형 스튜디오',rent:90,base:65,max:4,move:75}};
