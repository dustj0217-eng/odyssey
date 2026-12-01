export type ActionId = 'develop' | 'polish' | 'fix' | 'freelance' | 'marketing' | 'study' | 'rest' | 'job';
export type Slot = 'day' | 'night';
export type Role = 'programmer' | 'artist' | 'planner';
export type EventId = 'teamConcern' | 'illness' | 'leaving' | 'kindness' | 'poseidon' | 'shipwreck' | 'calypso' | 'calypsoThreat' | 'hospital' | 'burnout' | 'family' | 'friends' | 'familyEcho' | 'community' | 'review' | 'fan' | 'publisher' | 'resurgence' | 'helios' | 'circe' | 'jobDoubt' | 'latePayment' | 'rent' | 'grant' | 'oldCrew' | 'firstImpression' | 'sirens' | 'qaWarning' | 'reviewPreview' | 'previewEcho';
export type CardId = 'poseidon' | 'helios' | 'circe' | 'shipwreck' | 'calypso';
export type Tab = 'diary' | 'planner' | 'messages' | 'status';
export interface WeekSchedule { day: ActionId; night: ActionId }
export interface Crew { id: string; name: string; role: string; morale: number; active: boolean }
export interface DiaryEntry {
  id: number;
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
  choices: {id: string; text: string; minCash?: number}[];
}
export interface GameState {
  version: 3;
  company: string;
  game: string;
  role: Role;
  year: number;
  month: number;
  week: number;
  phase: 'voyage' | 'calypso';
  schedule: WeekSchedule[];
  player: {health: number; stress: number; skill: number; art: number; business: number; savings: number; bonds: number};
  companyState: {cash: number; reputation: number; trust: number; team: Crew[]; releasedGames: number};
  project: {genre: string; autonomy: number; progress: number; quality: number; buzz: number; bugs: number; released: boolean; weeklySales: number; totalSales: number; monthsSinceRelease: number};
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
  ending: 'drowned' | null;
  history: {projects: {title: string; released: boolean; milestones?: number[]; genre?: string; autonomy?: number}[]; turns: number; rollCount: number};
  catalogue: {title: string; genre?: string; autonomy?: number; quality: number; buzz: number; age: number; totalSales?: number; boost?: number; bugs?: number; royalty?: number}[];
}
export interface CheckResult {success:boolean; die:number; total:number; difficulty:number; bonus:number; fatigue:number; nightPenalty:number; label:string; checked:boolean}
export interface ActionResult extends CheckResult {delta:string; before:GameState['project']; after:GameState['project']; forced?:boolean}
