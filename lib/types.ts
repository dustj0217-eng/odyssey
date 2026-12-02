import type {Company,Person} from './company';
import type {Idea,Market} from './planning';
import type {Narrative} from './mythos';
import type {Economy} from './economy';
export type ActionId = 'develop' | 'polish' | 'fix' | 'freelance' | 'marketing' | 'study' | 'rest' | 'job';
export type Slot = 'day' | 'night';
export type Role = 'programmer' | 'artist' | 'planner';
export type EventId = 'hireReview' | 'officeMove' | 'staffExit' | 'incident' | 'launch' | 'sale' | 'crisis' | 'finalRoute' | 'deadline' | 'contract' | 'penelope' | 'nausicaa' | 'scylla' | 'charybdis' | 'lotus' | 'polyphemus' | 'aeolus' | 'jobSearch' | 'actionChoice' |  'teamConcern' | 'illness' | 'leaving' | 'kindness' | 'poseidon' | 'shipwreck' | 'calypso' | 'calypsoThreat' | 'hospital' | 'burnout' | 'family' | 'friends' | 'familyEcho' | 'community' | 'review' | 'fan' | 'publisher' | 'resurgence' | 'helios' | 'circe' | 'jobDoubt' | 'latePayment' | 'rent' | 'grant' | 'oldCrew' | 'firstImpression' | 'sirens' | 'qaWarning' | 'reviewPreview' | 'previewEcho';
export type CardId = 'poseidon' | 'helios' | 'circe' | 'shipwreck' | 'calypso' | 'nausicaa' | 'lotus' | 'sirens' | 'scylla' | 'charybdis' | 'penelope' | 'polyphemus' | 'aeolus';
export type Tab = 'diary' | 'planner' | 'messages' | 'status' | 'company';
export interface WeekSchedule { day: ActionId; night: ActionId }
export interface Crew { person?:Person; id: string; name: string; role: string; morale: number; active: boolean }
export interface DiaryEntry {
  id: number;
  hud?: {health:number;stress:number;cash:number;savings:number;progress:number;stage:string};
  when: string;
  kind: 'chapter' | 'dialogue' | 'note' | 'event';
  title?: string;
  speaker?: string;
  body: string[];
  delta?: string;
  myth?: boolean;
  check?: CheckResult;
  action?: {id: ActionId; slot: Slot; stage: string};
}
export interface StoryEvent {
  title: string;
  kind: 'myth' | 'normal';
  image?: CardId;
  sender?: string;
  body: string;
  choices: Choice[];
}
export interface GameState {
  version: 3;
  company90?:Company;
  narrative: Narrative;
  planning?: {phase:"intro"|"choose"|"start"; first:boolean; ideas:Idea[]; rerolls:number};
  market85?: Record<string,Market>;
  wreck85?: {attempts:number;until:number;confirmed?:boolean};
  ending85?: "intro"|"recap"|"title"|"epilogue"|"records";
  cardReady85?: boolean;
  afterReveal85?: EventId;
  company: string;
  game: string;
  role: Role;
  year: number;
  month: number;
  week: number;
  phase: 'voyage' | 'drift' | 'calypso' | 'solo' | 'employed' | 'freelancer';
  voyage: Voyage;
  economy: Economy;
  campaign: {crises:number;lastCrisis:number;driftStart:number|null;gate:boolean;loans:number;loanBalance:number;downsized:boolean;appointments:{turn:number;slot:Slot;kind:string;label:string;forced:boolean;ref?:string}[];applications:{key:string;program:string;name:string;project:number;year:number;status:'preparing'|'submitted'|'won'|'lost'|'skipped'|'cancelled';left:number;due:number;score:number}[];offer:string|null;releaseDue:number|null;delays:number;wishlist:number;market:string;jobAttempts:string[];lastSocial:number};
  cursor: {slot: Slot; action: ActionId; forced: boolean; startProgress: number; day: ActionId; waiting: boolean}|null;
  schedule: WeekSchedule[];
  player: {health: number; stress: number; skill: number; fatigue: number; motivation: number; confidence: number; creativity: number; insight: number; speech: number; endurance: number; will: number; experience: number; isolation: number; family: number; friends: number; publicRep: number; savings: number; bonds: number};
  companyState: {cash: number; reputation: number; trust: number; team: Crew[]; releasedGames: number};
  project: {idea?:Idea; genre: string; autonomy: number; fun: number; originality: number; expression: number; stability: number; content: number; optimization: number; expectation: number; debt: number; progress: number; quality: number; buzz: number; bugs: number; released: boolean; weeklySales: number; totalSales: number; monthsSinceRelease: number};
  flags: {
    teamConcern?: boolean; illnessRecent?: number; leaving?: boolean; kindness?: boolean;
    poseidonRecent?: number; letter?: boolean; monthSettled?: boolean;
    promiseMonth?: number; promiseEcho?: boolean;
    eventTurns?: Partial<Record<EventId,number>>; familyResponse?: string; hospitalWeeks?: number;
    resurgenceIndex?: number; crewLeft?: boolean; publisherProject?: number; publisherRate?: number; previewProject?: number; previewBugs?: number;
  };
  log: DiaryEntry[];
  pending: EventId | null;
  myth: EventId | null;
  storyIndex: number;
  ending: 'drowned' | 'calypso' | 'shipwreck' | 'ithaca' | 'golden' | 'harbor' | 'night' | null;
  history: {projects: {title: string; released: boolean; milestones?: number[]; idea?:Idea; genre?: string; autonomy?: number}[]; turns: number; rollCount: number};
  catalogue: {idea?:Idea; salesHistory?:{turn:number;units:number;net:number}[]; title: string; genre?: string; autonomy?: number; quality: number; buzz: number; age: number; totalSales?: number; boost?: number; bugs?: number; royalty?: number; pattern?: string; price?:number; fairPrice?:number; launchDiscount?:number; saleDiscount?:number; grossWon?:number; refunds?:number; netRevenue?:number; lastSale?:number; revived?:boolean; releasedTurn?:number}[];
}
export interface CheckResult {success:boolean; die:number; total:number; difficulty:number; bonus:number; fatigue:number; nightPenalty:number; label:string; checked:boolean; outcome?:'critical'|'success'|'fail'|'fumble'}
export interface ActionResult extends CheckResult {delta:string; before:GameState['project']; after:GameState['project']; forced?:boolean}

export type Ability = 'skill'|'experience'|'creativity'|'insight'|'speech'|'endurance'|'will';
export interface Choice {id:string;text:string;minCash?:number;check?:{ability:Ability;difficulty:number}; lock?:string; hidden?:boolean}
export interface Bill {id:string; label:string; owner:'company'|'personal'; amount:number; due:number; lastNotice:number}
export interface Message {id:number; from:string; body:string; turn:number; urgent:boolean; read:boolean}
export interface Voyage { bills:Bill[]; messages:Message[]; nextMessage:number; receivables:{amount:number;due:number;owner?:'company'|'personal'}[]; companyDebt:number; personalDebt:number; credit:number; hope:number; burnout:number; sunk:number; avoidance:number; familyTrust:number; quitIntent:number; satisfaction:number; salary:number; employer:string; support:boolean; lastMyth:number; chapter:number; motifs:string[]; discovered:string[]; stableMonths:number; rejectedCalypso:boolean; previousStress:number }
