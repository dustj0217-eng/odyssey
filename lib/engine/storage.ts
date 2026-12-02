/** 브라우저 저장소만 다룬다. 저장 데이터의 의미와 이관 규칙은 각 이야기에서 정의한다. */
export interface SaveStorage {getItem(key:string):string|null;setItem(key:string,value:string):void;removeItem(key:string):void}
export function readJSON(storage:SaveStorage,key:string):unknown {const raw=storage.getItem(key);return raw?JSON.parse(raw):null;}
export function writeJSON(storage:SaveStorage,key:string,value:unknown):boolean{try{storage.setItem(key,JSON.stringify(value));return true;}catch{return false;}}
export function clone<T>(value:T):T{return JSON.parse(JSON.stringify(value)) as T;}
