import type {GameState} from '@/lib/stories/indie-developer/types';
export function Messages({game,onDiary}:{game:GameState;onDiary:()=>void}){
 const records=game.log.filter(e=>e.speaker&&(e.kind==='event'||e.kind==='dialogue'||e.title==='당신의 선택')).slice().reverse();
 return <main className="container"><div className="page-intro"><h1 className="section-title">연락함</h1><p className="hint">가족, 동료, 이용자, 업계 사람들과 나눈 연락의 기록입니다. 사건에 대한 답장은 일지에서 선택합니다.</p></div>
 {game.pending&&<div className="panel"><p>답변을 기다리는 사건이 있습니다.</p><button className="button secondary full" onClick={onDiary}>일지에서 확인하기</button></div>}
 {records.length===0?<p className="hint">아직 받은 연락이 없습니다.</p>:records.map(e=><details key={e.id} className="panel contact-record"><summary><span className="speaker">{e.speaker}</span> · {e.title||'대화'}<div className="hint">{e.when}</div></summary>{e.body.map((p,i)=><p key={i} className="story-paragraph">{p}</p>)}{e.delta&&<p className="hint">{e.delta}</p>}</details>)}
 </main>;
}
