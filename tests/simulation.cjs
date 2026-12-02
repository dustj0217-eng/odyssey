/* Reproducible policy tests: run node tests/simulation.cjs after test:rules. */
const assert=require('node:assert/strict');
const {Rules}=require('../.test-build/rules');const {Story}=require('../.test-build/story');const {createGame}=require('../.test-build/state');const {choicesFor}=require('../.test-build/voyage');const {companyBudget,livingBudget}=require('../.test-build/economy');
const strategies=['development','freelance','balanced','overwork','frugal','grant','catalogue','adaptive'];
function rng(seed){let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};}
const options=s=>choicesFor(s,Story.eventFor(s,s.pending),s.pending).filter(c=>!c.lock);
function run(policy,seed){const old=Math.random;Math.random=rng(seed);try{const s=createGame();Rules.requestPlanning(s,true);let first=null,firstCrisis=null,firstWreck=null,crewLeft=null,maxDebt=0,steps=0,maxWorks=0;while((!s.ending||s.narrative.postCard)&&s.history.turns<160&&steps++<1500){
 const p=s.player,c=s.companyState,q=s.project,t=s.history.turns;
 if(!firstCrisis&&s.campaign.crises)firstCrisis=t;if(firstWreck===null&&s.phase==='drift')firstWreck=t;if(crewLeft===null&&!c.team.some(x=>x.active))crewLeft=t;
 const debt=s.voyage.bills.reduce((a,b)=>a+b.amount,0)+s.campaign.loanBalance;maxDebt=Math.max(maxDebt,debt);maxWorks=Math.max(maxWorks,s.catalogue.length);
 if(s.planning){if(s.planning.phase==='intro')assert(Rules.planningOpen(s));else if(s.planning.phase==='choose')assert(Rules.selectIdea(s,policy==='overwork'?2:policy==='adaptive'?1:0,''));else assert(Rules.planningStart(s));continue;}
 if(s.narrative.postCard){assert(Rules.revealMyth(s));continue;}
 if(s.pending){const opts=options(s);assert(opts.length, s.pending);let prefer=[];const id=s.pending;
 if(id==='launch'){assert(Rules.choose(s,policy==='catalogue'?'7900:10':policy==='adaptive'?(q.content>=65?'14900:10':'9900:10'):'9900:0'));continue;}
 if(id==='crisis')prefer=policy==='adaptive'||policy==='balanced'?['reduce','transfer','loan']:['loan','reduce','transfer'];
 else if(id==='grant')prefer=['grant','adaptive','balanced','catalogue'].includes(policy)?['apply','skip']:['skip','apply'];
 else if(id==='actionChoice')prefer=s.cursor.action==='rest'?['careful','safe']:policy==='overwork'?['safe','careful']:['help','careful','safe'];
 else if(id==='calypso')prefer=['leave','stay'];else if(id==='finalRoute')prefer=['studio','solo','job','end'];else if(id==='jobSearch')prefer=['regular','part','high','back'];else if(id==='contract')prefer=['accept','skip'];else if(id==='incident')prefer=policy==='frugal'?['safe','care']:['care','safe'];else if(id==='deadline')prefer=['cut','delay'];else if(id==='sale')prefer=['30','skip'];else if(id==='resurgence')prefer=['sale','patch'];else if(id==='hospital')prefer=['admit','treat'];else if(id==='leaving')prefer=['accept','ask'];
 const choice=prefer.map(x=>opts.find(o=>o.id===x)).find(Boolean)||opts[0];assert(Rules.choose(s,choice.id),`${id}/${choice.id}`);
 }else if(s.cursor){assert(Rules.advanceWeek(s));}
 else if(s.phase==='voyage'&&q.released&&s.history.turns>=144&&s.catalogue.length>=4&&s.voyage.stableMonths>=6&&Rules.finishVoyage(s)){}
 else if(s.phase==='voyage'&&!q.released&&q.progress>=100&&t>=s.economy.releaseBlockedUntil){assert(Rules.release(s,policy==='catalogue'?7900:policy==='adaptive'&&q.content>=65?14900:9900,10));}
 else if(s.phase==='voyage'&&q.released){assert(Rules.requestPlanning(s));}
 else if(s.week===4){assert(Rules.nextMonth(s));}
 else {if(s.phase==='voyage'&&['balanced','adaptive','grant','frugal','freelance','catalogue'].includes(policy)){if(c.cash<companyBudget(s)&&p.savings>livingBudget(s)+150)Rules.transfer(s);if(p.savings<livingBudget(s)&&c.cash>=companyBudget(s)+100)Rules.drawOwner(s);}
 let day='develop',night='rest';
 if(policy==='freelance'){day=t%4===0?'develop':'freelance';night=t%3===0?'freelance':'rest';}
 if(policy==='overwork'){night='develop';if(p.savings<150&&t%3===0)day='freelance';}
 if(['balanced','frugal','grant','catalogue','adaptive'].includes(policy)){if(p.savings<livingBudget(s)*1.5||c.cash<companyBudget(s)*1.3&&t%2===0)day='freelance';else if(q.progress>=85&&q.bugs>18&&t%3===0)day='fix';else if(q.progress>=80&&q.quality<55&&t%4===0)day='polish';else if(q.progress>=30&&q.buzz<30&&t%5===0&&c.cash>companyBudget(s))day='marketing';if(policy==='catalogue'&&p.health>70&&p.fatigue<35&&p.savings>180&&c.cash>companyBudget(s)&&t%3===0)night='develop';if(policy==='adaptive'&&p.health>75&&p.fatigue<30&&p.stress<45&&t%3===0)night=p.savings<250?'freelance':'develop';if(p.health<45||p.stress>85)day='rest';}
 if(policy==='development'&&p.savings<75&&t%4===0)day='freelance';
 if(policy==='adaptive'){s.economy.freelanceAccount=p.savings>=livingBudget(s)*1.5?'company':'personal';if(c.cash<companyBudget(s)*2&&p.savings>=livingBudget(s)*1.5)day='freelance';if(c.cash>=companyBudget(s)*3&&q.progress>=40&&q.buzz<65&&t%4===0)day='marketing';if(c.cash>=companyBudget(s)*3&&q.progress>=75&&q.quality<65&&t%3===0)day='polish';}s.schedule[s.week]={day,night};assert(Rules.advanceWeek(s));}
 if(first===null&&s.catalogue.length)first=s.history.turns;
 for(const val of [s.companyState.cash,s.player.savings,s.campaign.loanBalance,...s.voyage.bills.map(b=>b.amount),...s.economy.receipts.map(r=>r.amount)])assert(Number.isFinite(val));assert(s.voyage.bills.every(b=>b.amount>0));assert(s.economy.receipts.every(r=>r.amount>=0));assert.equal(s.log.length,s.storyIndex);
 }assert(steps<1500);return {first,firstCrisis,firstWreck,crewLeft,maxDebt,works:s.catalogue.length,end:s.ending??'ongoing',turns:s.history.turns,storms:s.economy.poseidonSeen.length,cash:s.companyState.cash,savings:s.player.savings};}finally{Math.random=old;}}
const n=Number(process.argv[2]??125),rows=[];const avg=a=>a.length?Math.round(a.reduce((x,y)=>x+y,0)/a.length*10)/10:null;for(const p of strategies){const results=Array.from({length:n},(_,i)=>run(p,123456+i*7919));const first=results.filter(r=>r.first!==null);const crisis=results.filter(r=>r.firstCrisis!==null);const wreck=results.filter(r=>r.firstWreck!==null);const ends={};for(const r of results)ends[r.end]=(ends[r.end]??0)+1;rows.push({policy:p,n,firstRelease:first.length,avgFirstWeek:avg(first.map(r=>r.first)),crisis:crisis.length,avgCrisisWeek:avg(crisis.map(r=>r.firstCrisis)),wreck:wreck.length,avgWreckWeek:avg(wreck.map(r=>r.firstWreck)),crewLeft:results.filter(r=>r.crewLeft!==null).length,avgWorks:avg(results.map(r=>r.works)),fourPlus:results.filter(r=>r.works>=4).length,avgMaxDebt:avg(results.map(r=>r.maxDebt)),avgStorms:avg(results.map(r=>r.storms)),ends});}console.log(JSON.stringify(rows,null,2));
