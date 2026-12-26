/* MediaFlow v583 — the MediaFlow system's own goal.
 *
 * Next to a task's minimum and maximum, the system now has its own tier:
 *   Catch everything up — "to catch up": what it takes for this category (or
 *     its group) to reach your most-consumed one (all time);
 *   Strictly balanced and the linked systems — "to even out": what it takes
 *     to reach the average of everything (over the balance window).
 * The current system has no extra tier.
 *
 * Task progress can finish at it (Floating Controls → "Task progress
 * finishes at" → "MediaFlow system"), and the task progress card shows a
 * system bar ("Catching up Shows · 12 h 30 min left") that moves as you add
 * titles in Logging, before you save.
 */
if(!MF565_TASK_FINISH.includes('system'))MF565_TASK_FINISH.push('system');
function mf583Scope(){
  return typeof v186ScopeCategories==='function'?v186ScopeCategories('scheduler'):(S.categories||[]).filter(c=>c&&c.enabled!==false);
}
// The goal for a task, worked out live (other logs move it too); cached
// until History, the system or the task changes.
const MF583_CACHE={key:'',value:null};
function mf583GoalFor(task){
  if(!task)return null;
  const key=[(S.sessions||[]).length,S.sessions?.[S.sessions.length-1]?.id||'',mf582System(),mf582GoalMinutes(),String(S.settings?.mf582BalanceWindow||''),JSON.stringify(S.settings?.mf587Since||{}),
    JSON.stringify(S.settings?.mf582CategoryGroups||[]),task.categoryId,task.libraryId||'',
    // v586: category and title settings change the goal too.
    JSON.stringify(S.categories||[]),JSON.stringify((()=>{const i=(S.library||[]).find(x=>String(x?.id)===String(task.libraryId||''));return i?[i.mf565SecondsPerUnit,i.mf565Unit,i.categoryId]:0;})())].join('|');
  if(MF583_CACHE.key===key)return MF583_CACHE.value;
  const value=mf583GoalCompute(task);
  MF583_CACHE.key=key;MF583_CACHE.value=value;
  return value;
}
function mf583GoalCompute(task){
  const sys=mf582System();
  if(!task||sys==='current')return null;
  const cat=getCategory(task.categoryId);if(!cat)return null;
  const scope=mf583Scope();
  if(!scope.some(c=>String(c.id)===String(cat.id)))scope.push(cat);
  const units=mf582Units(scope.map(c=>({cat:c,score:1})));
  const u=units.find(x=>x.members.includes(String(cat.id)));if(!u||units.length<2)return null;
  const ledger=mf582Ledger(),totals=units.map(x=>ledger.sum(x.members));
  const have=ledger.sum(u.members);
  const catchup=sys==='catchup';
  const target=catchup?Math.max(0,...totals):totals.reduce((a,b)=>a+b,0)/totals.length;
  const minutes=Math.max(0,target-have);
  const item=task.libraryId?(S.library||[]).find(x=>String(x?.id)===String(task.libraryId)):null;
  const amount=minutes>=1?mf582BalancedAmount(cat,item,minutes):0;
  return {kind:catchup?'catchup':'even',label:catchup?'To catch up':'To even out',verb:catchup?'Catching up':'Evening out',
    name:u.group?u.group.name:String(cat.name||''),unit:String(cat.unit||''),members:u.members.slice(),have,target,minutes,units:amount||0,
    totals:units.map((x,i)=>({members:x.members.slice(),total:totals[i]}))};
}
function mf583Short(min){return mf582Hours(Math.max(0,Math.round(min)));}
// v586: minutes in the open Logging form by category (not saved yet) —
// every title counts, so logging your most-consumed raises the bar too.
function mf586DraftByCategory(){
  const out=new Map();
  if(!S.logDraft||!S.logging)return out;
  for(const e of S.logDraft.entries||[]){
    const item=(S.library||[]).find(x=>String(x?.id)===String(e?.libraryId||''));
    if(!item)continue;
    let m=Number(e.minutes);
    if(!(m>0)){
      const qty=S.logDraft.v369Interface==='itemized'?(Array.isArray(e.v369Units)?e.v369Units.length:0):Math.max(0,Number(e.qty)||0);
      const cat=getCategory(item.categoryId);
      m=qty*(typeof mf565TitleSeconds==='function'?mf565TitleSeconds(item,cat):(Number(cat?.minutesPerUnit)||0)*60)/60;
    }
    const k=String(item.categoryId);out.set(k,(out.get(k)||0)+Math.max(0,m||0));
  }
  return out;
}
function mf586Live(goal){
  const by=mf586DraftByCategory(),add=ids=>ids.reduce((a,id)=>a+(by.get(String(id))||0),0);
  const own=add(goal.members);
  if(!Array.isArray(goal.totals)||!goal.totals.length)return {have:goal.have+own,target:goal.target,own};
  const live=goal.totals.map(u=>u.total+add(u.members));
  const target=goal.kind==='catchup'?Math.max(0,...live):live.reduce((a,b)=>a+b,0)/live.length;
  return {have:goal.have+own,target,own};
}
function mf583DraftMinutes(goal){return goal?mf586Live(goal).own:0;}
// The task's goal is part of its reasons when it is made.
const mf583GenerateTaskBase=generateTask;
generateTask=function(){
  const task=mf583GenerateTaskBase.apply(this,arguments);
  try{
    const g=mf583GoalFor(task);
    if(task&&g&&g.units>0){
      task.mf583Goal={kind:g.kind,units:g.units,minutes:Math.round(g.minutes)};
      const unit=unitLabel(task.unit||getCategory(task.categoryId)?.unit,g.units);
      task.reasons=[...(task.reasons||[]).filter(r=>!/^(To catch up|To even out):/.test(String(r))).slice(0,3),g.label+': '+g.units+' '+unit+' ('+mf583Short(g.minutes)+')'];
    }
  }catch(_){}
  return task;
};
// Task progress: finishing at the system's goal.
const mf583ReadStateBase=mf397ReadState;
mf397ReadState=function(){
  const data=mf583ReadStateBase.apply(this,arguments);
  if(!data)return data;
  const goal=mf583GoalFor(S.currentTask);
  data.mf583=goal;
  if(goal&&goal.units>0&&mf565TaskFinish()==='system'){
    const over=mf565TaskOver();
    let pct=data.amount/goal.units*100;if(over!=='count')pct=Math.min(100,pct);
    data.pct=Math.max(0,pct);data.denominator=goal.units;
    if(data.mf565){data.mf565.pct=data.pct;data.mf565.denominator=goal.units;data.mf565.marker=null;}
  }
  return data;
};
function mf583BarHtml(goal){
  const live=mf586Live(goal),draft=live.own,left=Math.max(0,live.target-live.have);
  const pct=live.target>0?Math.min(100,live.have/live.target*100):100;
  const base=live.target>0?Math.min(100,goal.have/live.target*100):100;
  const text=goal.minutes<1?escapeHtml(goal.name)+' is even ✓':left<1?escapeHtml(goal.name)+': caught up with this log ✓':
    escapeHtml(goal.verb+' '+goal.name)+' · <b>'+mf583Short(left)+' left</b> · '+Math.floor(pct)+'%'+(draft>=1?' <small>(−'+mf583Short(draft)+' in this log)</small>':'');
  const tier=goal.units>0&&left>=1?'<span class="mf584-sys-tier">'+(goal.kind==='catchup'?'CATCH UP ':'EVEN OUT ')+goal.units.toLocaleString('en-US')+' '+escapeHtml(unitLabel(goal.unit||getCategory(S.currentTask?.categoryId)?.unit||'',goal.units))+'</span>':'';
  return '<span class="mf583-sys-text">'+text+'</span>'+tier+'<span class="mf583-sys-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+Math.round(pct)+'">'+
    '<em style="width:'+pct.toFixed(2)+'%"></em><i style="width:'+base.toFixed(2)+'%"></i></span>';
}
const mf583UpdateBase=mf397Update;
mf397Update=function(){
  const result=mf583UpdateBase.apply(this,arguments);
  try{
    const node=document.getElementById('mf397-progress');if(!node||node.hidden)return result;
    const data=mf397ReadState(),goal=data?.mf583;
    let bar=node.querySelector('.mf583-sys');
    if(!goal){bar?.remove();return result;}
    const range=document.getElementById('mf397-range');
    // v584: the system's amount has its own line under the system bar (it was cut off here).
    if(mf565TaskFinish()==='system'&&goal.units>0){
      const count=document.getElementById('mf397-count');if(count)count.textContent=data.amount.toLocaleString()+' / '+goal.units.toLocaleString();
      const fill=document.getElementById('mf397-fill');if(fill)fill.style.width=Math.min(100,data.pct).toFixed(3)+'%';
      const mini=document.getElementById('mf397-mini-percent');if(mini)mini.textContent=Math.round(data.pct)+'%';
      const marker=document.getElementById('mf397-marker');if(marker)marker.style.cssText='display:none';
    }
    if(!bar){bar=document.createElement('div');bar.className='mf583-sys';node.querySelector('.mf397-bottom')?.insertAdjacentElement('beforebegin',bar)||node.appendChild(bar);}
    const html=mf583BarHtml(goal);if(bar.innerHTML!==html)bar.innerHTML=html;
  }catch(_){}
  return result;
};
// Floating Controls: the third choice.
const mf583RowsBase=mf565FloatingRowsHtml;
mf565FloatingRowsHtml=function(){
  const html=String(mf583RowsBase.apply(this,arguments)||'');
  const at=html.indexOf('id="mf565-task-finish"');if(at<0)return html;
  const end=html.indexOf('</select>',at);if(end<0)return html;
  const opt='<option value="system"'+(mf565TaskFinish()==='system'?' selected':'')+'>MediaFlow system (to catch up / even out)</option>';
  return html.slice(0,end)+opt+html.slice(end);
};
// v586: any settings save (Settings, Floating Controls, MediaFlow System,
// categories) redraws the floating task progress right away.
if(typeof persistSettings==='function'){
  const mf586PersistBase=persistSettings;
  persistSettings=function(){const out=mf586PersistBase.apply(this,arguments);try{mf397Schedule();}catch(_){}return out;};
}
window.MediaFlowV583Goal=Object.freeze({goal:t=>mf583GoalFor(t||S.currentTask),draftMinutes:g=>mf583DraftMinutes(g),bar:g=>mf583BarHtml(g),live:g=>mf586Live(g)});
