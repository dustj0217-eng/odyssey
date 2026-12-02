/** 인디게임 개발자 이야기의 공개 진입점. 다른 이야기에서 내부 모듈을 직접 가져가지 않는다. */
export const STORY_ID='indie-developer' as const;
export {createGame,loadGame,saveGame,resetGame,migrateGame} from './game/state';
export {Rules} from './game/rules';
export {Story} from './narrative/story';
export type {GameState} from './types';
