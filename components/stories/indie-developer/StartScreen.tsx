'use client';
import { Icon, type IconName } from '@/components/GameUI';
import { useState } from 'react';
import type { FormEvent } from 'react';

import type { Role } from '@/lib/stories/indie-developer/types';

interface Props {onStart:(company:string,game:string,role:Role,genre:string,reason:string)=>void}
export function StartScreen({onStart}:Props){
  const [company,setCompany]=useState('작은별 스튜디오');

  const [reason,setReason]=useState('내가 만들고 싶은 세계를 완성하고 싶었다.');
  const [role,setRole]=useState<Role>('programmer');
  function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();onStart(company,"아직 정하지 않은 작품",role,"미정",reason);}
  return <main className="container"><div className="prologue">
    <div className="game-title">21세기 오디세이</div><div className="eyebrow">프롤로그</div>
    <h1>모든 항해에는<br/>목적지가 있다.</h1>
    <p>트로이 전쟁이 끝나고, 오디세우스가 이타카로 돌아가는 데에는 십 년이 걸렸다고 합니다.</p>
    <p>당신에게는 배도, 선원도, 신들의 축복도 없습니다.</p>
    <p>대신 낡은 노트북과 얼마 되지 않는 저축, 그리고 오래전부터 만들고 싶었던 게임이 있습니다.</p>
    <p>당신은 작은 인디게임 개발사를 차리기로 했습니다.</p>
    <p className="intro-quote">그 결정이 얼마나 긴 항해가 될지는 아직 아무도 모릅니다.</p>
    <div className="shimmer"/>
    <details className="panel tutorial"><summary>출항 안내 (선택하여 펼치기)</summary><h2>출항 안내</h2><p>한 달은 4주입니다. 매주 낮과 밤에 할 일을 정합니다. 야간 작업은 효율이 낮고 피로가 더 쌓입니다.</p><dl><dt>내 게임 개발</dt><dd>진척과 품질을 높입니다. 100%에 도달하면 출시할 수 있습니다.</dd><dt>게임 다듬기</dt><dd>작품의 품질을 집중적으로 높입니다.</dd><dt>QA / 버그 수정</dt><dd>오류를 찾아 안정성을 높입니다.</dd><dt>외주 작업</dt><dd>내 게임 개발과 별개로 다른 사람이나 회사의 일을 맡아 돈을 버는 작업입니다. 개인 생활비나 회사 운영비를 마련할 수 있습니다.</dd><dt>홍보 / 소통</dt><dd>회사 자금으로 게임의 인지도를 높입니다.</dd><dt>공부 / 연습</dt><dd>지능과 통찰력을 키워 이후 판정에 유리해집니다.</dd><dt>휴식 / 생활</dt><dd>건강과 인간관계를 회복하고 스트레스를 줄입니다.</dd></dl><p>회사 운영비와 개인 생활비는 별개입니다. 생활비는 주차별로 청구되고 판매대금은 다음 달에 정산됩니다. 일지와 일정 화면에서 외주 대금의 입금 계좌를 선택할 수 있습니다. 작업은 D20 주사위와 능력치, 피로에 따라 성공하거나 실패합니다. 일지의 텍스트는 탭하면 즉시 전문을 볼 수 있습니다.</p></details>
    <form onSubmit={submit}>
      <label className="form-field"><span>당신의 스튜디오 이름</span><input className="input" maxLength={28} value={company} onChange={e=>setCompany(e.target.value)} required /><button type="button" className="button tiny ghost" onClick={()=>setCompany(["올리브 스튜디오","작은별 스튜디오","새벽 작업실","푸른섬 게임즈","느린 파도","나루 스튜디오"][Math.floor(Math.random()*6)])}>이름 무작위 생성</button></label>

      <fieldset className="role-field"><legend>초기 경험</legend><div className="role-grid">
        {([['programmer','code','프로그래밍'],['artist','art','창작 / 연출'],['planner','plan','기획 / 소통']] as [Role,IconName,string][]).map(([id,icon,label])=><label className="role-tile" key={id}><input type="radio" name="role" value={id} checked={role===id} onChange={()=>setRole(id)}/><span><Icon name={icon}/>{label}</span></label>)}
      </div></fieldset>
      <label className="form-field"><span>게임을 만드는 이유</span><textarea className="input" maxLength={160} value={reason} onChange={e=>setReason(e.target.value)}/></label>
      <button type="submit" className="button primary full">작업실의 문을 연다.</button>
    </form>
    <p className="hint" >선택과 대사가 일지에 저장됩니다. 자동 저장은 이 브라우저에서만 유지됩니다.</p>
  </div></main>
}
