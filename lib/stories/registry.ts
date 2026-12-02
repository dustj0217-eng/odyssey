/**
 * 항해 목록. 배열은 화면 순서를, Record는 ID 조회를 담당한다.
 * 잠긴 항해는 제목·직업이 정해지지 않은 예약 칸이며 실행 코드를 갖지 않는다.
 * 새 이야기를 제작할 때 독립 폴더와 진입 화면을 먼저 구현한 뒤 공개 상태로 전환한다.
 * ID는 저장 기록과 연결되므로 공개 후 변경하지 않는다.
 */
export const STORY_IDS=['indie-developer','reserved-02','reserved-03','reserved-04'] as const;
export type StoryId=typeof STORY_IDS[number];
export type AvailableStoryId='indie-developer';
type StoryEntry={title:string;description:string;available:boolean;number:string};
export const STORIES:Readonly<Record<StoryId,StoryEntry>>={
  'indie-developer':{title:'인디게임 제작자의 이야기',description:'작은 스튜디오에서 자신만의 게임을 만드는 항해.',available:true,number:'01'},
  'reserved-02':{title:'아직 이름 없는 항해',description:'준비 중인 이야기입니다.',available:false,number:'02'},
  'reserved-03':{title:'아직 이름 없는 항해',description:'준비 중인 이야기입니다.',available:false,number:'03'},
  'reserved-04':{title:'아직 이름 없는 항해',description:'준비 중인 이야기입니다.',available:false,number:'04'},
};
/** UI의 disabled만 믿지 않고 실제 진입 가능 여부를 확인한다. */
export function canStartStory(id:string):id is AvailableStoryId{return id==='indie-developer'&&STORIES[id].available;}
