/** 공통 신화 사전. 카드 ID와 기존 public/cards 경로는 호환성을 위해 변경하지 않는다. */
export type CardId = 'poseidon' | 'helios' | 'circe' | 'shipwreck' | 'calypso' | 'nausicaa' | 'lotus' | 'sirens' | 'scylla' | 'charybdis' | 'penelope' | 'polyphemus' | 'aeolus';
export const names:Record<CardId,string>={poseidon:'포세이돈',polyphemus:'폴리페모스',lotus:'로토파고스',aeolus:'아이올로스',circe:'키르케',sirens:'세이렌',scylla:'스킬라',charybdis:'카리브디스',helios:'헬리오스',shipwreck:'파괴된 배',calypso:'칼립소',nausicaa:'나우시카',penelope:'페넬로페'};
export const original:Record<CardId,string>={poseidon:'오디세우스가 폴리페모스를 눈멀게 하고 이름을 밝힌 뒤, 그의 아버지인 바다의 신은 귀향을 방해한다. (제9권 등)',polyphemus:'거인의 동굴에서 오디세우스는 아무도 아닌 자라는 이름으로 위기를 벗어나지만, 떠나며 이름을 밝힌다. (제9권)',lotus:'연꽃을 먹은 선원들은 돌아갈 목적지를 잊는다. 오디세우스는 그들을 배로 데려온다. (제9권)',aeolus:'바람의 자루를 선물받지만 귀향 직전 선원들이 자루를 열어 바람이 풀려난다. (제10권)',circe:'키르케는 선원들을 돼지로 바꾸지만 이후 그들을 되돌리고 항해를 돕는다. (제10~12권)',sirens:'세이렌은 지식을 약속한다. 오디세우스는 돛대에 묶인 채 노래를 듣는다. (제12권)',scylla:'좁은 해협에서 스킬라는 여섯 선원을 앗아간다. (제12권)',charybdis:'바닷물을 삼키고 뱉는 소용돌이. 오디세우스는 후일 홀로 다시 그곳을 지난다. (제12권)',helios:'굶주린 선원들은 금지된 태양신의 소를 잡아먹고 귀항 중 배를 잃는다. (제12권)',shipwreck:'제우스의 번개로 배가 파괴된 뒤 오디세우스는 홀로 표류한다. (제12권)',calypso:'칼립소는 섬에 오디세우스를 머물게 하며 불멸을 제안한다. 그는 귀향을 원한다. (제5권)',nausicaa:'난파한 이방인을 만난 나우시카는 옷과 음식을 마련하고 왕궁으로 안내한다. (제6권)',penelope:'페넬로페는 베 짜기로 시간을 벌고, 귀환한 남편을 두 사람만 아는 침대의 비밀로 확인한다. (제2·23권)'};
export const meaning:Record<CardId,string>={poseidon:'통제할 수 없는 세계와 행동의 파장.',polyphemus:'살아남는 기지와 이름을 드높이고 싶은 욕망.',lotus:'회복이 아니라 목적의 망각.',aeolus:'기회를 함께 관리하는 신뢰.',circe:'변화와 자율성의 경계.',sirens:'모든 성공의 비밀을 알고 싶은 욕망과 스스로 만든 제한.',scylla:'일부를 잃어 나머지를 지키는 선택.',charybdis:'모든 것을 지키려 모든 것을 위험에 놓는 선택.',helios:'절박함 속에서도 타인과의 약속을 지킬 수 있는가.',shipwreck:'사업의 실패와 인간의 삶은 같지 않다.',calypso:'안전과 자유 사이의 갈등.',nausicaa:'떠날 수 있게 하는 환대.',penelope:'변화한 자신과 최초의 약속을 다시 알아보는 일.'};
export const CARD_IMAGES = {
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
  } satisfies Record<CardId,string>;
