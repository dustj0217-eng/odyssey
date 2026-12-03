import {journey} from './journey';
/** 개발자 상태 생성과 저장 이관. */
import {company as initializeCompany} from '../systems/company';
import {initialMarket} from '../systems/planning';
import {freshNarrative,remember} from '../narrative/mythos';
import {freshEconomy} from '../systems/economy';
import {freshCampaign} from '../systems/campaign';
import { DATA } from '../config/data';
import type { GameState, Role } from '../types';

import {clone,readJSON,writeJSON} from '../../../engine/storage';
export {clone};
// v1.0은 앱 버전만 변경한다. 데이터 스키마 버전 3 및 저장 키는 그대로 둔다.
export function createGame(company='작은별 스튜디오',game='별을 건너는 밤',role: Role='programmer',genre='스토리 게임'): GameState {
  const title=game.trim().slice(0,28)||'별을 건너는 밤';
  const s:GameState={
    version:3, market85:initialMarket(), narrative:freshNarrative(), company:company.trim().slice(0,28)||'작은별 스튜디오', game:title, role,
    year:1, month:3, week:0, phase:'voyage', schedule:clone(DATA.DEFAULT_SCHEDULE),
    player:{health:88,stress:16,skill:role==='programmer'?55:role==='artist'?36:43,
      fatigue:12,motivation:92,confidence:72,creativity:role==='artist'?65:48,insight:role==='planner'?65:48,speech:role==='planner'?60:38,endurance:55,will:65,experience:42,isolation:10,family:70,friends:70,publicRep:20,savings:DATA.INITIAL_PERSONAL_CASH,bonds:65},
    companyState:{cash:DATA.INITIAL_COMPANY_CASH,reputation:15,trust:68,
      team:[{id:'doyun',name:'도윤',role:'프로그래머',morale:76,active:true}],releasedGames:0},
    project:{genre,autonomy:100,fun:46,originality:50,expression:40,stability:92,content:8,optimization:45,expectation:8,debt:8,progress:8,quality:46,buzz:8,bugs:8,released:false,weeklySales:0,totalSales:0,monthsSinceRelease:0},
    voyage:defaultVoyage(),economy:freshEconomy(),campaign:freshCampaign(),cursor:null,flags:{},log:[],pending:null,myth:null,storyIndex:0,ending:null,
    history:{projects:[{title,genre,released:false}],turns:0,rollCount:0},catalogue:[]
  };
  initializeCompany(s);journey(s);return s;
}
// v0.4 저장을 보존하고 새 필드만 보완합니다.
export function migrateGame(s:GameState):GameState {
  const defaults=createGame(s.company,s.game,s.role,s.project.genre);
  const legacyNarrative=!s.narrative;
  s.narrative={...defaults.narrative,...s.narrative};
  s.market85??=initialMarket();
  if(s.ending)s.ending85??="intro";
  if(!s.narrative.memories.length)remember(s,'start','출항',`당신은 ‘${s.history.projects[0]?.title??s.game}’을 만들기 위해 항해를 시작했다.`,5);
  s.player={...defaults.player,...s.player};
  delete (s.player as unknown as Record<string,unknown>).art;delete (s.player as unknown as Record<string,unknown>).business;
  const oldAutonomy=s.project.autonomy,oldGenre=s.project.genre;
  s.project={...defaults.project,...s.project};
  if(oldAutonomy===undefined)s.project.autonomy=s.flags.publisherProject===s.history.projects.length?82:100;
  if(oldGenre===undefined)s.project.genre='미지정';
  s.project.stability=100-s.project.bugs;
  s.voyage={...defaultVoyage(),...s.voyage};s.cursor??=null;const legacy=!s.campaign;s.campaign={...freshCampaign(),...s.campaign};if(s.phase==='employed'&&!s.ending){s.ending='night';}if((s.phase==='solo'||s.phase==='freelancer')&&!s.ending&&!s.campaign.gate){s.phase='drift';s.campaign.driftStart=s.history.turns;}if(legacy&&s.pending&&(['calypso','shipwreck','jobSearch','nausicaa','grant','jobDoubt','calypsoThreat'].includes(s.pending))&&!s.campaign.gate&&s.phase==='voyage'){s.pending=null;s.myth=null;}
  if(s.phase==='calypso'&&!s.ending){s.ending='calypso';s.pending=null;s.myth=null;s.cursor=null;}if(s.ending){s.pending=null;s.myth=null;s.cursor=null;}if(legacy&&s.phase==='drift'){s.pending=null;s.myth=null;s.cursor=null;s.voyage.rejectedCalypso=false;s.campaign.gate=false;}
  const oldEconomy=!s.economy;s.economy={...freshEconomy(),...s.economy};if(oldEconomy&&s.voyage.discovered.includes('poseidon')&&s.pending!=='poseidon')s.economy.poseidonSeen=['wave'];for(const g of s.catalogue){g.price??=9900;g.fairPrice??=9900;}if(s.pending&&s.myth&&s.economy.mythRevealed===false){const last=s.log.at(-1);if(last?.myth){last.title='정체불명의 카드';last.speaker=undefined;last.body=['당신의 항해에 무언가가 찾아왔다.'];}}
  s.project.genre ??= '미지정';
  s.project.autonomy ??= s.flags.publisherProject===s.history.projects.length?82:100;
  if(s.flags.publisherProject!==undefined)s.flags.publisherRate??=.25;
  if(legacyNarrative&&s.pending&&s.myth&&!s.economy.mythRevealed){s.narrative.legacyReveal=true;}
  initializeCompany(s);
  journey(s);
  return s;
}
export function loadGame(): GameState|null {
  try {
    const item=readJSON(window.localStorage,DATA.STORAGE_KEY);
    if(item && typeof item==='object' && 'version' in item && item.version===3 &&
       'log' in item && Array.isArray(item.log) && 'schedule' in item && Array.isArray(item.schedule))
      return migrateGame(item as GameState);
  } catch { /* 잘못된 저장 데이터는 무시합니다. */ }
  return null;
}
export function saveGame(state:GameState):boolean {try{return writeJSON(window.localStorage,DATA.STORAGE_KEY,state);}catch{return false;}}
export function resetGame():void {try{window.localStorage.removeItem(DATA.STORAGE_KEY);}catch{/* private mode */}}

export function defaultVoyage():GameState['voyage'] {return {bills:[],messages:[],nextMessage:1,receivables:[],companyDebt:0,personalDebt:0,credit:75,hope:85,burnout:0,sunk:0,avoidance:0,familyTrust:70,quitIntent:0,satisfaction:80,salary:0,employer:'',support:false,lastMyth:-99,chapter:1,motifs:[],discovered:[],stableMonths:0,rejectedCalypso:false,previousStress:16};}
