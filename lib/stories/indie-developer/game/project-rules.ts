import {Story as T} from '../narrative/story';
import {remember} from '../narrative/mythos';
import {ideas} from '../systems/planning';
import {PRICES,DISCOUNTS,fairPrice,salesBatch,queueSales} from '../systems/economy';
import {isReady} from './helpers';
import {clamp,randomInt as rand} from '../../../engine/math';
import type {GameState} from '../types';
/** 기획서와 출시 규칙. 가격/판매 공식은 economy.ts, 시장/기획 후보는 planning.ts. */
function roll(s:GameState){s.history.rollCount++;return rand(1,20);}
export function canRelease(s:GameState){return isReady(s)&&!s.cursor&&s.phase==='voyage'&&!s.project.released&&s.project.progress>=100&&s.history.turns>=s.economy.releaseBlockedUntil;}
export function release(s:GameState,price=9900,discount=0){
    if(!canRelease(s)||!PRICES.includes(price)||!DISCOUNTS.includes(discount))return false;if(price===0)discount=0;
    const q=s.project,c=s.companyState,die=roll(s);
    const score=die+Math.floor(q.quality/20)+Math.floor(q.buzz/20)-Math.floor(q.bugs/25);
    const base=Math.max(0,Math.round((q.buzz*.7+(q.quality+q.fun+q.expression+q.originality+q.optimization)/5*.65+s.campaign.wishlist*.12)*(.25+score/25)+rand(-25,35)));
    const royalty=s.flags.publisherProject===s.history.projects.length?(s.flags.publisherRate??.25):0;
    const g:GameState['catalogue'][number]={title:s.game,idea:q.idea,genre:q.genre,autonomy:q.autonomy,quality:q.quality,buzz:q.buzz,age:1,totalSales:0,bugs:q.bugs,royalty,pattern:Math.random()<.18?'word':'normal',price,fairPrice:fairPrice(q),launchDiscount:discount,releasedTurn:s.history.turns};
    const appeal=(q.quality+q.fun+q.originality+q.expression+q.stability)/5;const breakout=Math.random()<Math.min(.14,Math.max(.008,(appeal-42)/450+q.buzz/2000+s.campaign.wishlist/30000));if(breakout){g.pattern='word';g.boost=Math.round((appeal+q.buzz)*rand(4,9));}const batch=salesBatch(s,g,Math.round(base*1.22*(breakout?rand(4,12):1)),discount),copies=batch.units,revenue=batch.net-batch.tax;queueSales(s,s.game,batch.net,batch.tax);
    c.reputation=clamp(c.reputation+Math.min(15,Math.floor(copies/30)));c.releasedGames++;s.campaign.releaseDue=null;q.released=true;q.weeklySales=copies;q.totalSales=copies;for(const old of s.catalogue)if(copies>0)old.boost=(old.boost??0)+Math.min(25,Math.ceil(copies*.025));s.catalogue.push(g);if(s.journey11)delete s.journey11.reviewUntil;s.flags.promiseEcho=true;
    const current=s.history.projects.at(-1);if(current){current.released=true;current.genre=q.genre;current.autonomy=q.autonomy;}
    T.add(s,{kind:'chapter',title:'출시일 · 마침내 세상으로',body:[
      `오전 열 시, ‘${s.game}’의 출시 버튼을 눌렀다. 모니터에는 익숙한 화면이 떴다. 아무 일도 일어나지 않은 듯했다.`,
      `정가 ${price.toLocaleString('ko-KR')}원${discount?` · 출시 할인 ${discount}%`:''}. 첫 주 ${copies}장 ${price===0?'다운로드':'판매'}, 환불 ${batch.refund}장. ${copies<15?'통계를 닫고 다시 열었다. 숫자는 거의 움직이지 않았다.':breakout?'통계가 계속 바뀌었다. 처음 보는 영상과 리뷰가 이어졌다.':'누군가가 당신의 게임을 실행했다.'}`,
      q.autonomy<70?'완성된 게임을 보며 최초의 기획서를 떠올렸다. 이름은 같았지만, 그때 만들고 싶었던 게임과 얼마나 닮아 있을까.':'처음 적어 둔 기획서와 지금의 게임을 나란히 보았다. 많은 것이 달라졌지만, 당신이 지키고 싶었던 방향은 여전히 남아 있었다.',
      '완성은 도착이 아니었다. 이제 리뷰와 패치, 다음 달의 운영비가 기다리고 있다.'
    ],delta:`출시 판매 ${copies}장 · 정산 예정 ${revenue}만 원 · 아직 미입금`});
    remember(s,`release-${s.catalogue.length}`,'출시',`당신은 ‘${s.game}’을 세상에 내놓았다. 첫 주 ${copies}장 ${price===0?'다운로드':'판매'}, 정가 ${price.toLocaleString('ko-KR')}원.`,4);
    return true;
  }
export function newProject(s:GameState,name:string,genre=s.project.genre){
    if(!isReady(s)||s.cursor||s.phase!=='voyage'||!s.project.released)return false;
    s.game=(name||'이름 없는 두 번째 항해').trim().slice(0,28)||'다음 게임';
    s.project={genre,autonomy:100,fun:42,originality:50,expression:40,stability:94,content:0,optimization:45,expectation:8,debt:6,progress:0,quality:44,buzz:Math.floor(s.companyState.reputation/3),bugs:6,released:false,weeklySales:0,totalSales:0,monthsSinceRelease:0};
    s.history.projects.push({title:s.game,genre,released:false});s.campaign.releaseDue=null;s.campaign.wishlist=0;
    T.add(s,{kind:'chapter',title:'다음 작품',body:[`‘${s.game}’ — ${s.history.projects.length}번째 프로젝트를 만들었다.`,s.catalogue.length===1?'첫 작품을 구매한 사람들이 이번에도 기다려 줄까. 전작의 리뷰를 다시 읽었다.':s.catalogue.length===2?'이전 게임과 비슷한 것을 원하는 사람과 새로운 것을 원하는 사람이 있었다. 어느 쪽이 자신의 이야기일까.':'개발 환경을 설정하는 데 두 시간도 걸리지 않았다. 만드는 방법은 익숙해졌는데, 무엇을 만들고 싶은지는 쉽게 떠오르지 않았다.']});return true;
  }
export function requestPlanning(s:GameState,first=false){if(s.planning||s.pending||s.ending||s.cursor||s.narrative.postCard||(!first&&(!s.project.released||s.phase!=='voyage')))return false;s.planning={phase:'intro',first,ideas:ideas(s),rerolls:0};T.add(s,{kind:'chapter',title:first?'첫 번째 기획 회의':'새로운 기획 회의',body:[first?'작업실의 인터넷을 연결했다. 도윤은 의자를 당겨 앉았다. “그래서 대표님, 이제 무슨 게임 만들어요?”':'전작의 기록을 보관하고 새 프로젝트를 생각했다. 시장도 자신의 생활도 이전과 달라져 있었다.','생각해 둔 기획서 세 장이 있었다. 책상 위에 펼쳐 볼 차례였다.']});return true;}
export function planningOpen(s:GameState){if(s.planning?.phase!=='intro')return false;s.planning.phase='choose';return true;}
export function planningReroll(s:GameState){if(s.planning?.phase!=='choose'||s.planning.rerolls>=1)return false;s.planning.ideas=ideas(s);s.planning.rerolls++;return true;}
export function selectIdea(s:GameState,index:number,title:string){const p=s.planning;if(!p||p.phase!=='choose'||!p.ideas[index])return false;const idea={...p.ideas[index],title:title.trim().slice(0,28)||p.ideas[index].title};delete s.planning;if(p.first){s.game=idea.title;s.project.genre=idea.genre;s.history.projects[0]={title:idea.title,genre:idea.genre,released:false,idea};const m=s.narrative.memories.find(m=>m.id==='start');if(m)m.text=`당신은 ‘${idea.title}’을 만들고 싶었다. ${s.narrative.reason}`;}else if(!newProject(s,idea.title,idea.genre)){s.planning=p;return false;}s.project.idea=idea;s.history.projects.at(-1)!.idea=idea;s.planning={...p,phase:'start'};T.add(s,{kind:'chapter',title:'결정한 기획',body:[`‘${idea.title}’. ${idea.description}`,s.companyState.team.some(t=>t.active)?'동료는 기획서를 끝까지 읽었다. “일단 한번 만들어 보죠.”':'새 프로젝트 폴더에 기획서를 저장했다. 이제부터 만들어야 할 세계였다.']});return true;}
export function planningStart(s:GameState){if(s.planning?.phase!=='start')return false;delete s.planning;return true;}
