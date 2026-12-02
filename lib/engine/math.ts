/** 공통 수치 연산. 직업별 보정은 각 이야기에서 결정한다. */
export const clamp = (value:number,min=0,max=100) => Math.max(min,Math.min(max,value));
/** 양 끝을 포함한다. 난수 주입을 통해 테스트에서도 재현 가능하다. */
export const randomInt = (min:number,max:number,random:()=>number=Math.random) => Math.floor(random()*(max-min+1))+min;
