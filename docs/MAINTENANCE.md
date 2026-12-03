# 유지보수 안내 — v1.1.0

최신 진행 정책과 다른 이야기의 제작 기준은 [STORY_GUIDE.md](STORY_GUIDE.md)를 먼저 참고하세요. 아래 v1.0 구조 설명은 기존 코드 배치 및 호환성에 대한 기록으로 유지합니다.

## 1. 기준

이 버전은 콘텐츠 추가가 아니라 기능을 유지하는 리팩터링입니다. 기존 저장 필드명(예: `company90`, `market85`, `ending85`)은 보기 좋게 이름을 바꾸는 것보다 호환성을 우선했습니다. 앱 버전은 1.0.0, 저장 스키마는 기존 3입니다. 기존 카드, 업적, 항해 기록 ID를 임의 변경하지 않습니다.

## 2. 무엇을 어디서 고치는가

| 수정 대상 | 실제 구현 위치 |
|---|---|
| 새로운 항해 화면에 표시할 목록 | `lib/stories/registry.ts` (`STORY_IDS`, `STORIES`) |
| 항해 선택 화면 디자인 | `components/StoryPicker.tsx`, `app/globals.css`의 `.od-story-*` |
| 판정 공식, 자연 1/20, 확률 | `lib/engine/dice.ts` |
| 개발자 전용 능력치·피로 보정 | `lib/stories/indie-developer/game/voyage.ts` |
| 공통 저장 JSON 처리 | `lib/engine/storage.ts` |
| 기존 저장 이관과 초기 상태 | `lib/stories/indie-developer/game/state.ts` |
| 카드 이름, 원전, 해석, 이미지 경로 | `lib/mythology/cards.ts` |
| 카드 등록 및 중복 방지 | `lib/mythology/collection.ts` |
| 카드 그림 표시 | `components/shared/CardArt.tsx` |
| 초기 자금, 기본 급여, 생활비, 가격, 사업장 | `lib/stories/indie-developer/config/balance.ts` |
| 행동 종류와 기본 일정 | `lib/stories/indie-developer/config/data.ts` |
| 외주·판매·정산 공식 | `lib/stories/indie-developer/systems/economy.ts` |
| 직원과 채용, 급여, 업무 | `lib/stories/indie-developer/systems/company.ts` |
| 기획서 원형, 시장 변동 | `lib/stories/indie-developer/systems/planning.ts` |
| 개발 등 행동별 효과 | `lib/stories/indie-developer/game/actions-rule.ts` |
| 기획서 선택과 출시 처리 | `lib/stories/indie-developer/game/project-rules.ts` |
| 다음 주/월, 사건과 선택, 엔딩 | `lib/stories/indie-developer/game/rules.ts` |
| 일반 선택형 사건 | `lib/stories/indie-developer/game/events.ts` |
| 신화 성립과 서사 | `lib/stories/indie-developer/narrative/mythos.ts`, `game/rules.ts` |
| 일반 일지·메시지 원고 | `lib/stories/indie-developer/narrative/{scenes,narrative-scenes,choice-scenes,daily,narration}.ts` |
| 엔딩 회고, 후일담 | `lib/stories/indie-developer/narrative/{recall,epilogue}.ts` |
| 개발자 전용 업적·항해 보관 | `lib/stories/indie-developer/game/profile.ts` |
| 개발자 일지/일정/회사 UI | `components/stories/indie-developer/` |

상위 `lib/rules.ts` 같은 호환 파일에는 로직이 없습니다. 실제 구현 파일을 수정해야 하며 두 곳을 따로 고치지 마세요.

## 3. 자료구조 원칙

- 배열은 순서가 중요한 목록에 사용합니다: 일지, 메시지, 선택지, 지원자, 기획 후보, 카드 발생 순서.
- `Record<ID, 데이터>`는 고유 ID를 통해 조회하는 사전에 사용합니다: 행동, 사건, 신화, 업적, 이야기 등록. 순서가 중요하면 별도의 ID 배열을 둡니다.
- 직업별 게임 상태는 별도 자료형에 둡니다. 공통 `Timeline<Entry>`는 시간 및 일지 필드만 제공합니다. 회사와 작품 데이터는 개발자 이야기 전용입니다.
- 표시 이름과 고유 ID는 분리합니다. 이름을 바꿔도 기존 저장의 ID가 가리키는 대상이 바뀌지 않아야 합니다.
- 저장할 때는 JSON으로 표현할 수 있는 값만 사용합니다. Map/Set을 런타임 조회용으로 사용하더라도 저장용에는 배열 또는 객체를 사용하세요.
- `config/balance.ts`에는 주요 고정값을 모았습니다. 사건별 수치, 출시 계산, 인물 후보의 희망 급여 등은 아직 각 시스템에 남아 있습니다. 단위에 유의합니다(현금 만 원, 판매가 원).

## 4. 의존 방향

공통 `engine/` 및 `mythology/`는 `stories/`나 React 화면에 의존하면 안 됩니다. 각 이야기에서 공통 도구를 가져와 사용합니다. UI의 이벤트 처리에서 직접 급여/잔고를 조작하지 않고 가능한 한 해당 이야기의 규칙 함수를 호출하세요. 기존 코드에는 몇몇 UI 직접 상태 변경 및 이야기 내부 순환 참조가 남아 있으며 다음 리팩터링에서 정리할 대상입니다.

## 5. 두 번째 이야기 제작 시

아직 어떤 이야기인지 결정하지 않았습니다. `reserved-02` 등은 공개 전 임시 슬롯입니다. 새 이야기의 안정적인 ID가 확정되면 해당 폴더를 추가하고 등록 목록을 변경합니다. 공개된 ID는 이후 유지합니다.

1. `lib/stories/<고유-ID>/`에 새 이야기의 상태, 초기화, 규칙, 원고를 둡니다.
2. 공통 D20, 저장 처리, 카드 사전 및 집계는 재사용합니다. 개발자 전용 경제나 회사 모듈을 억지로 가져오지 않습니다.
3. `components/stories/<고유-ID>/`에 진입 화면을 구성합니다. 현재는 `GameShell`이 개발자 이야기 전용이므로 두 번째 이야기를 연결할 때 상위 공통 호스트를 분리하고 실제 진입 경로를 등록해야 합니다.
4. 이야기별 저장 키와 스키마를 정의합니다. 현재 `ithaca-next-v03-save`는 개발자 이야기의 기존 슬롯이며 미래에도 읽을 수 있도록 보존합니다. 공통 도감/업적 저장(`odyssey-mythos-profile-v1`)도 이관 테스트를 작성합니다. 현재 버전에서는 여러 이야기별 저장 및 프로필 이관을 아직 구현하지 않았습니다.
5. 목록의 `available` 및 `canStartStory`와 실제 진입 분기를 함께 수정한 뒤 잠금을 풉니다. 단순히 available을 true로 바꾸는 것만으로는 실행되지 않습니다.
6. 원전/이미지 정보는 공유하되 각 직업에서 신화가 실제로 성립하는 사건과 조건은 독립적으로 작성합니다.

## 6. 검증

기존 기능을 바꾸지 않는 구조 변경은 `npm run test:rules`를 통과해야 합니다. 아래처럼 동일 시드로 이전 회귀 결과와 비교할 수 있습니다.

```sh
npm run test:rules
node tests/simulation.cjs 10 > /tmp/odyssey-result.json
# Linux/macOS: 구조만 바꾼 버전이면 다음 비교가 동일해야 한다.
diff tests/refactor-baseline.json /tmp/odyssey-result.json
npm run typecheck
npm run build
```

새로운 밸런스나 사건을 의도적으로 변경했다면 차이가 나올 수 있습니다. 그때는 왜 달라졌는지 검토한 다음 기준을 갱신합니다. 실제 배포 전에는 신규/기존 저장으로 이어하기, 항해 목록에서 뒤로가기, 잠금 버튼, 첫 작품 선택, 일정 진행, 카드 공개, 엔딩을 직접 확인하세요.

## v1.1.0 수정 위치

| 대상 | 파일 |
|---|---|
| 항해 기간, 자동 정지 조건, 계획 배열, 연말 데이터, 채무 경고, 상담/동창회 원고 | `lib/stories/indie-developer/game/journey.ts` |
| 자동 진행, 선택 실행, 연체 효과, 월말, 최종 엔딩 | `lib/stories/indie-developer/game/rules.ts` |
| 일지의 상황 조언, 작품과 결산 요약 | `components/stories/indie-developer/JourneyPanel.tsx` |
| 요약/상세 일지, 독립 사건 | `components/stories/indie-developer/Diary.tsx` |
| 자동 타이머, 저장, 탭 유지 | `components/stories/indie-developer/GameShell.tsx` |
| 출시 성과와 기존 작품의 재노출 | `lib/stories/indie-developer/game/project-rules.ts` |
| 회귀 검사 | `tests/journey.cjs` |

자동 진행은 기존 `advanceWeek`를 호출하며 새 선택을 대신 실행하지 않는다. `journey11`은 JSON 호환 상태다. 경고·보고서·선택 기억을 UI state에만 보관하지 않는다.
