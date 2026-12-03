/** 개발자 이야기 전용 후일담. */
import {person,company} from '../systems/company';
import type {GameState} from '../types';
export function epilogue(s:GameState):string[]{const p=s.player,v=s.voyage,works=s.catalogue.length,first=s.history.projects[0]?.title??s.game;
 const ending=s.ending;const personal:string[]=[];
 if(ending==='calypso')personal.push('몇 달 뒤, 정해진 날짜에 급여가 들어왔다. 달력에 표시된 다음 월세를 확인해도 이전처럼 불안하지 않았다. 회사에서 제공하는 건강검진을 예약하고, 미뤄 두었던 약속도 하나 잡았다. 여유가 생겼다는 것은 거짓말이 아니었다.','새로운 회사에서 사용하는 프로젝트 폴더는 이전과 달랐다. 자신의 게임을 만들지 않는다는 조건을 다시 떠올렸다. 어느 날 백업 드라이브를 연결했다. 창업하던 해의 파일들이 날짜순으로 남아 있었다. 한동안 화면을 바라보다가 드라이브를 분리했다. 저녁 약속이 있었다.','바다가 조용해졌다. 그 조용함이 좋은 것인지 아닌지는, 하루에 한 번씩 달라지는 질문이었다.');
 else if(ending==='shipwreck')personal.push('마지막으로 작업실의 문을 닫았다. 임대인에게 열쇠를 돌려주고, 정리하지 못한 서류는 집에 가져왔다. 아무도 이 일에 대해 어떤 말을 해 주어야 할지 모르는 것 같았다. 자신도 마찬가지였다.','그날 저녁에는 오랫동안 열지 않았던 창문을 열었다. 내일의 일정표는 비어 있었다. 그 빈칸을 어떤 일로 채울지는 아직 정하지 못했다. 그래도 지금까지 사용했던 기술과 시간은 남아 있었다.');
 else if(ending==='golden')personal.push('판매 정산표를 확인했다. 한때 꿈꾸었던 숫자들이 이제는 기록에 남아 있었다. 계약에 관한 회의가 끝나고 나서 최초의 기획서를 다시 펼쳤다. 출시된 작품과 같은 제목이 적혀 있었다.','한 문장을 읽다가 문득 그 게임을 얼마나 만들고 싶었는지 기억했다. 지금의 작품도 자신이 만든 것은 분명했다. 다만 처음의 자신이 그것을 플레이하면 무슨 말을 할지는 알 수 없었다.');
 else if(ending==='night')personal.push('회사에서 퇴근한 뒤 집에 돌아왔다. 밥을 먹고 작은 프로젝트를 열었다. 이번에는 누군가에게 지급할 월급도, 임대료가 언제 빠져나가는지도 확인할 필요가 없었다. 내일은 다시 회사에 출근해야 했다.','두 시간 동안 무언가를 만들었다. 그 시간은 어느 계약서에도 적혀 있지 않았고, 그날의 회사 업무 보고에도 들어가지 않았다. 낮에는 다른 사람의 결정을 구현했고 밤에는 자신의 결정을 구현했다. 두 가지 삶을 동시에 살아가는 일이 쉬운 것은 아니었다. 그래도 아직 만들고 있었다.');
 else if(ending==='harbor')personal.push('작은 책상에서 새 프로젝트의 빈 화면을 열었다. 이제는 게임의 규모를 정할 때 무엇을 더 넣을지보다 자신이 감당할 수 있는 것이 무엇인지를 먼저 생각했다. 이전에는 그것을 패배라고 생각했을지도 모른다.','매달의 생활을 유지할 수 있었고, 자신이 만들고 싶은 작품에도 시간을 쓸 수 있었다. 엄청난 성공은 아니었다. 그러나 다음 달에도 작업할 수 있다는 사실이 생각보다 소중했다.');
 else if(ending==='ithaca')personal.push('한때 회사의 생존만을 생각했던 달이 있었다. 이제는 다음 작품을 어떻게 만들지 이야기할 시간이 생겼다. 급여일과 운영비를 확인한 뒤 작업 목록을 펼쳤다. 숫자만 바라보는 하루가 조금씩 줄어들었다.','처음 창업하던 날을 떠올렸다. 그날에는 이런 삶이 얼마나 많은 타협과 우연, 다른 사람들의 시간 위에 세워지는지 알지 못했다. 이제는 무언가를 이루었다고 말할 수 있을 것 같았다.');
 else if(ending==='openSea')personal.push('세 해의 기록을 덮었다. 아직 모든 문제가 풀린 것은 아니었다. 남은 작업과 지불해야 할 돈, 내일의 생활은 그대로 있었다.','항해의 기록은 여기에서 끝난다. 그러나 아직 도착하지 못했다는 사실이 지금까지의 시간을 없애지는 않는다.');
 else return ['기록은 여기까지 남아 있었다.'];
 if(s.phase==='voyage'&&company(s).office==='home')personal.push('작업실을 정리한 뒤에도 회사 이름은 남아 있었다. 집에서 혼자 작업을 시작하는 아침에는 더 이상 다른 사람의 급여를 계산하지 않았다. 작은 규모로도 만들고 싶은 세계를 완성할 수 있다는 것을 배웠다.');
 for(const c of s.companyState.team){const info=person(c);personal.push(`${c.name}과 함께한 시간은 ${(info.left??s.history.turns)-info.joined}주였다. ${info.works.length?`함께 작업한 작품은 ${info.works.join(', ')}이었다. `:''}${c.active?'마지막까지 함께한 사람이었다.':'이제는 각자 다른 곳에서 살아갈 것이다.'}`);}
 personal.push(`항해는 ${s.history.turns}주 동안 이어졌다. 처음 바라던 작품의 이름은 ‘${first}’이었다. ${works?`${works}개의 작품을 세상에 내놓았다. 그중 누군가가 아직 플레이하는 작품도 있을 것이다.`:'작품을 세상에 내놓지는 못했다. 그래도 그 작업에 보냈던 시간까지 없어지는 것은 아니었다.'}`);
 if(v.bills.length)personal.push('아직 정리해야 할 비용과 약속은 남아 있었다. 오늘로 끝난 것은 항해의 기록이지, 현실의 모든 일이 아니었다.');
 if(p.family>=65||p.friends>=65)personal.push('오랜만에 안부를 전할 사람이 떠올랐다. 게임이나 회사에 관한 설명부터 시작하지 않아도 되는 대화가 하고 싶었다.');
 else personal.push('연락처를 한참 들여다보았다. 언젠가는 그동안의 이야기를 다시 나눌 수도 있을 것이다. 아직 무엇부터 말할지는 알 수 없었다.');
 personal.push(`항해 기록 — 받은 연락 ${v.messages.length}건, 넘긴 재정 위기 ${s.campaign.crises}회, 출시 연기 ${s.campaign.delays}회. ${v.discovered.length?'마주한 신화: '+v.discovered.map(id=>({penelope:'페넬로페',nausicaa:'나우시카',calypso:'칼립소',shipwreck:'파괴된 배',poseidon:'포세이돈',sirens:'세이렌',circe:'키르케',helios:'헬리오스',lotus:'로토파고이',scylla:'스킬라',charybdis:'카리브디스',aeolus:'아이올로스',polyphemus:'폴리페모스'} as Record<string,string>)[id]??id).join(', '):''}`);
 personal.push('출항하던 날의 자신은 이곳을 어떤 이름으로 불렀을까. 그 질문을 남기고, 당신은 마지막 장을 덮었다.');return personal;
}
