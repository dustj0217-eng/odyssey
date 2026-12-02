import type { ActionId, CardId, Slot, WeekSchedule } from './types';

export const DATA = {
  STORAGE_KEY: 'ithaca-next-v03-save',
  ACTIONS: {
    develop: {label:'내 게임 개발', slots:['day','night'], hint:'개발 진척과 품질. 실력과 피로에 영향을 받습니다.'},
    polish: {label:'게임 다듬기', slots:['day','night'], hint:'진척보다 품질을 집중적으로 개선합니다. 무리하면 버그가 늘 수 있습니다.'},
    fix: {label:'QA / 버그 수정', slots:['day','night'], hint:'테스트와 오류 수정에 집중합니다. 버그 위험을 줄이고 품질을 높입니다.'},
    freelance: {label:'외주 작업', slots:['day','night'], hint:'개인 수입. 실력과 마감에 영향을 받습니다.'},
    marketing: {label:'홍보 / 소통', slots:['day','night'], hint:'회사 돈을 사용해 인지도를 높입니다.'},
    study: {label:'공부 / 연습', slots:['day','night'], hint:'지능·통찰력·창의성을 천천히 쌓습니다.'},
    rest: {label:'휴식 / 생활', slots:['day','night'], hint:'건강과 인간관계를 돌봅니다.'},
    job: {label:'회사 근무', slots:['day'], hint:'부업을 허용하는 회사에서 업무를 수행합니다.'}
  } satisfies Record<ActionId, {label:string; slots:Slot[]; hint:string}>,
  DEFAULT_SCHEDULE: [
    {day:'develop',night:'rest'},
    {day:'develop',night:'freelance'},
    {day:'develop',night:'rest'},
    {day:'marketing',night:'rest'}
  ] as WeekSchedule[],
  CARD_IMAGES: {
    poseidon: '/cards/포세이돈.png',
    helios: '/cards/헬리오스.png',
    circe: '/cards/키르케.png',
    shipwreck: '/cards/파괴된배.png',
    calypso: '/cards/칼립소.png',
    nausicaa: '/cards/나우시카.png',
    lotus: '/cards/로토파고스.png',
    sirens: '/cards/세이렌.png',
    scylla: '/cards/스킬라.png',
    charybdis: '/cards/카리브디스.png',
    penelope: '/cards/페넬로페.png',
    polyphemus: '/cards/폴리페모스.png',
    aeolus: '/cards/아이올로스.png',
  } satisfies Record<CardId,string>,
  MONTH_NAMES: ['1월','2월','3월','4월','5월','6월','7월','8월','9월','10월','11월','12월'],
  INITIAL_COMPANY_CASH: 1650,
  INITIAL_PERSONAL_CASH: 650,
  MONTHLY_COMPANY_OVERHEAD: 345,
  MONTHLY_PERSONAL_COST: 150,
  FREELANCE_BASE: 105,
};

export const GENRES = ['스토리 게임','퍼즐','액션','시뮬레이션','공포','RPG','기타'] as const;
export const ACTION_IDS = Object.keys(DATA.ACTIONS) as ActionId[];
