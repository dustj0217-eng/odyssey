import {BALANCE} from './balance';
/** 초기 자금, 행동 정의, 일정 기본값. */
import type { ActionId, Slot, WeekSchedule } from '../types';
import {CARD_IMAGES} from '../../../mythology/cards';
/** 개발자 이야기의 기본 일정과 경제 설정. 금액 단위는 만 원. */

export const DATA = {
  STORAGE_KEY: 'ithaca-next-v03-save',
  ACTIONS: {
    develop: {label:'내 게임 개발', slots:['day','night'], hint:'개발 진척과 품질. 실력과 피로에 영향을 받습니다.'},
    polish: {label:'게임 다듬기', slots:['day','night'], hint:'진척보다 품질을 집중적으로 개선합니다. 무리하면 버그가 늘 수 있습니다.'},
    fix: {label:'QA / 버그 수정', slots:['day','night'], hint:'테스트와 오류 수정에 집중합니다. 버그 위험을 줄이고 품질을 높입니다.'},
    freelance: {label:'외주 작업', slots:['day','night'], hint:'내 게임과 별개로 다른 사람이나 회사의 일을 맡아 돈을 버는 작업입니다. 개인 또는 회사 계좌로 대금을 받습니다.'},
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
  CARD_IMAGES,
  MONTH_NAMES: ['1월','2월','3월','4월','5월','6월','7월','8월','9월','10월','11월','12월'],
  INITIAL_COMPANY_CASH: BALANCE.INITIAL_COMPANY_CASH,
  INITIAL_PERSONAL_CASH: BALANCE.INITIAL_PERSONAL_CASH,
  MONTHLY_COMPANY_OVERHEAD: BALANCE.MONTHLY_COMPANY_OVERHEAD,
  MONTHLY_PERSONAL_COST: BALANCE.MONTHLY_PERSONAL_COST,
  FREELANCE_BASE: BALANCE.FREELANCE_BASE,
};

export const GENRES = ['스토리 게임','퍼즐','액션','시뮬레이션','공포','RPG','기타'] as const;
export const ACTION_IDS = Object.keys(DATA.ACTIONS) as ActionId[];
