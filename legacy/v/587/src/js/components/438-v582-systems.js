/* MediaFlow v582 — switchable MediaFlow systems and categories that count as one.
 *
 * Categories that count as one (S.settings.mf582CategoryGroups): two or more
 * categories share one turn. MediaFlow balances the group as a single
 * category (its minutes pooled), then picks one of its members.
 *
 * MediaFlow systems (S.settings.mf582System):
 *  current  — the MediaFlow you know (weights, neglect, repetition, balance).
 *  balanced — strictly balanced: equal time for everything, whatever the
 *             quantity. The one furthest behind in minutes goes next, for a
 *             fixed duration goal (S.settings.mf582BalancedMinutes).
 *  linkedA  — current picks, balanced amounts (the duration goal).
 *  linkedB  — balanced picks, current amounts.
 *  linkedC  — a blend: mf582Blend % of picks follow the balanced system and
 *             amounts sit that far between the current and balanced ones.
 *  catchup  — catch everything up: all-time minutes per category (group,
 *             class) are compared with the one you have consumed the most.
 *             Any of those behind can come next (the further behind, the more
 *             likely) with the right amount to close the gap, at most
 *             mf582CatchupMaxMinutes per session. Whatever you keep watching
 *             raises the bar, so the rest keeps catching up to it. When all
 *             are even, it behaves as strictly balanced.
 * Every system works with Category Classes (class first, then category) and
 * with categories that count as one. With the defaults (current, no groups)
 * nothing changes.
 */
const MF582_SYSTEMS=['current','balanced','linkedA','linkedB','linkedC','catchup'];
function mf582System(){const s=String(S.settings?.mf582System||'current');return MF582_SYSTEMS.includes(s)?s:'current';}
function mf582Blend(){const n=Number(S.settings?.mf582Blend);return Number.isFinite(n)?Math.max(0,Math.min(100,Math.round(n))):50;}
function mf582GoalMinutes(){const n=Number(S.settings?.mf582BalancedMinutes);return Number.isFinite(n)&&n>0?Math.max(5,Math.min(600,Math.round(n))):45;}
function mf582CatchupMax(){const n=Number(S.settings?.mf582CatchupMaxMinutes);return Number.isFinite(n)&&n>0?Math.max(15,Math.min(600,Math.round(n))):120;}
function mf582WindowDays(){if(mf582System()==='catchup')return 0;const w=String(S.settings?.mf582BalanceWindow||'30');return w==='all'?0:w==='7'?7:30;}
// v587: every system can count from a date you pick (S.settings.mf587Since,
// one date per system: current, balanced — shared by the linked systems — and
// catchup). Balanced keeps Last 7 / 30 days and All time; "since" uses the date.
function mf587Group(){const v=mf582System();return v==='current'?'current':v==='catchup'?'catchup':'balanced';}
function mf587Since(group){const d=String(((S.settings||{}).mf587Since||{})[group||mf587Group()]||'');return /^\d{4}-\d{2}-\d{2}$/.test(d)?d:'';}
function mf587DateMs(d){const p=String(d).split('-').map(Number);return new Date(p[0],p[1]-1,p[2]).getTime();}
function mf587Cutoff(){
  const g=mf587Group(),d=mf587Since(g);
  if(g==='balanced'){
    const w=String(S.settings?.mf582BalanceWindow||'30');
    if(w==='since')return d?mf587DateMs(d):0;
    if(w==='all')return 0;
    return Date.now()-(w==='7'?7:30)*86400000;
  }
  return d?mf587DateMs(d):0;
}
function mf587DateLabel(d){const p=String(d).split('-').map(Number);return p[2]+' '+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][p[1]-1]+' '+p[0];}
function mf587WindowText(){
  const g=mf587Group(),d=mf587Since(g);
  if(g==='balanced'){const w=String(S.settings?.mf582BalanceWindow||'30');if(w==='7'||w==='30')return 'in the last '+w+' days';}
  if((g!=='balanced'||String(S.settings?.mf582BalanceWindow)==='since')&&d)return 'since '+mf587DateLabel(d);
  return 'in total';
}
function mf582Groups(){
  const valid=new Set((S.categories||[]).map(c=>String(c.id))),used=new Set(),out=[];
  for(const g of Array.isArray(S.settings?.mf582CategoryGroups)?S.settings.mf582CategoryGroups:[]){
    if(!g||typeof g!=='object'||g.enabled===false)continue;
    const id=String(g.id||'').trim();if(!id||out.some(x=>x.id===id))continue;
    const ids=[];
    for(const v of Array.isArray(g.categoryIds)?g.categoryIds:[]){const k=String(v);if(valid.has(k)&&!used.has(k)){ids.push(k);used.add(k);}}
    if(ids.length<2){ids.forEach(k=>used.delete(k));continue;}
    out.push({id,name:String(g.name||'Group').trim().slice(0,80)||'Group',categoryIds:ids});
  }
  return out;
}
function mf582Active(){return mf582System()!=='current'||mf582Groups().length>0;}
// Minutes and last time per category inside the balance window (one pass).
function mf582Ledger(){
  const cut=mf587Cutoff(),minutes=new Map(),last=new Map();
  for(const s of schedulerConsumptionSessions()){
    const id=String(s.categoryId||''),t=Number(s.timestamp)||0;
    if(t>=cut)minutes.set(id,(minutes.get(id)||0)+Math.max(0,Number(s.minutes)||0));
    if(t>(last.get(id)||0))last.set(id,t);
  }
  return {minutes,last,sum:ids=>ids.reduce((a,id)=>a+(minutes.get(id)||0),0),latest:ids=>ids.reduce((a,id)=>Math.max(a,last.get(id)||0),0)};
}
// One unit per merged group (its members in the pool) or per lone category.
function mf582Units(scored){
  const byCat=new Map();for(const g of mf582Groups())for(const id of g.categoryIds)byCat.set(id,g);
  const units=new Map();
  for(const row of scored){
    const id=String(row?.cat?.id||'');if(!id)continue;
    const g=byCat.get(id),key=g?'group:'+g.id:'cat:'+id;
    let u=units.get(key);
    if(!u){u={key,group:g||null,members:g?g.categoryIds.slice():[id],rows:[]};units.set(key,u);}
    u.rows.push(row);
  }
  return [...units.values()];
}
// Furthest behind first: fewest minutes, then the longest since last, then order.
function mf582Behind(list,ledger,idsOf){
  let best=null,bm=0,bl=0;
  for(const x of list){
    const ids=idsOf(x),m=ledger.sum(ids),l=ledger.latest(ids);
    if(!best||m<bm-1e-9||(Math.abs(m-bm)<=1e-9&&l<bl)){best=x;bm=m;bl=l;}
  }
  return best;
}
function mf582BalancedPick(scored){
  const ledger=mf582Ledger(),units=mf582Units(scored);
  if(!units.length)return null;
  let pool=units,className='';
  const prefs=typeof v480Prefs==='function'?v480Prefs():null;
  if(prefs&&prefs.enabled&&prefs.classes.length){
    const member=v480ClassMembership(prefs),classes=new Map();
    for(const u of units){
      const c=member.get(u.members[0]),key=c?'class:'+c.id:'single:'+u.key;
      if(!classes.has(key))classes.set(key,{key,cls:c||null,units:[],ids:c?c.categoryIds.map(String):[]});
      const e=classes.get(key);e.units.push(u);if(!c)e.ids.push(...u.members);
    }
    const chosen=mf582Behind([...classes.values()],ledger,e=>e.ids);
    pool=chosen.units;className=chosen.cls?chosen.cls.name:'';
  }
  const unit=mf582Behind(pool,ledger,u=>u.members);
  const row=mf582Behind(unit.rows,ledger,r=>[String(r.cat.id)]);
  const mins=Math.round(ledger.sum(unit.members));
  const reasons=[{t:'Strictly balanced: furthest behind ('+mins+' min '+mf587WindowText()+')',w:0}];
  if(className)reasons.push({t:'Class '+className+' is furthest behind',w:0});
  if(unit.group)reasons.push({t:'Counts as one with '+unit.group.name,w:0});
  return {...row,reasons:[...reasons,...(row.reasons||[])].slice(0,3)};
}
// Catch up: units behind the leader, weighted by how far behind they are.
function mf582WeightedBehind(list,ledger,idsOf){
  const totals=list.map(x=>ledger.sum(idsOf(x))),lead=Math.max(0,...totals);
  const gaps=totals.map(t=>lead-t);
  const sum=gaps.reduce((a,b)=>a+b,0);
  if(sum<1)return {pick:mf582Behind(list,ledger,idsOf),gap:0};
  let r=Math.random()*sum;
  for(let i=0;i<list.length;i++){r-=gaps[i];if(gaps[i]>0&&r<=0)return {pick:list[i],gap:gaps[i]};}
  const i=gaps.findIndex(g=>g>0);return {pick:list[i],gap:gaps[i]};
}
function mf582CatchupGap(catId){
  // Minutes the unit holding this category is behind the leader (all time).
  const scope=typeof v186ScopeCategories==='function'?v186ScopeCategories('scheduler'):(S.categories||[]).filter(c=>c.enabled);
  const units=mf582Units(scope.map(cat=>({cat,score:1}))),ledger=mf582Ledger();
  const u=units.find(x=>x.members.includes(String(catId)));if(!u)return 0;
  const lead=Math.max(0,...units.map(x=>ledger.sum(x.members)));
  return Math.max(0,lead-ledger.sum(u.members));
}
function mf582CatchupPick(scored){
  const ledger=mf582Ledger(),units=mf582Units(scored);
  if(!units.length)return null;
  let pool=units,className='';
  const prefs=typeof v480Prefs==='function'?v480Prefs():null;
  if(prefs&&prefs.enabled&&prefs.classes.length){
    const member=v480ClassMembership(prefs),classes=new Map();
    for(const u of units){
      const c=member.get(u.members[0]),key=c?'class:'+c.id:'single:'+u.key;
      if(!classes.has(key))classes.set(key,{key,cls:c||null,units:[],ids:c?c.categoryIds.map(String):[]});
      const e=classes.get(key);e.units.push(u);if(!c)e.ids.push(...u.members);
    }
    const chosen=mf582WeightedBehind([...classes.values()],ledger,e=>e.ids).pick;
    pool=chosen.units;className=chosen.cls?chosen.cls.name:'';
  }
  const {pick:unit}=mf582WeightedBehind(pool,ledger,u=>u.members);
  const row=mf582Behind(unit.rows,ledger,r=>[String(r.cat.id)]);
  const gap=Math.round(mf582CatchupGap(row.cat.id));
  const reasons=[{t:gap>0?'Catching up: '+mf582Hours(gap)+' behind your most-consumed':'Everything is even: furthest behind goes next',w:0}];
  if(className)reasons.push({t:'Class '+className+' is behind',w:0});
  if(unit.group)reasons.push({t:'Counts as one with '+unit.group.name,w:0});
  return {...row,reasons:[...reasons,...(row.reasons||[])].slice(0,3)};
}
// v584: from 10 hours, whole hours with thousands separators ("2,779 h").
function mf582Hours(min){const t=Math.round(Number(min)||0),h=Math.floor(t/60),m=t%60;if(h>=10)return Math.round(min/60).toLocaleString('en-US')+' h';return h?h+' h'+(m?' '+m+' min':''):m+' min';}
// Current system with merged groups: a group is scored once on its pooled
// minutes (same rules as a category), then one member is picked by its score.
function mf582GroupScore(u,units){
  const st=S.settings||DEFAULT_SETTINGS,now=Date.now(),sessions=schedulerConsumptionSessions(),members=new Set(u.members);
  const weightOf=x=>{const ws=x.rows.map(r=>Math.max(.25,Number(r.cat.weight)||1));return ws.reduce((a,b)=>a+b,0)/ws.length;};
  const weight=weightOf(u),total=units.reduce((a,x)=>a+weightOf(x),0)||1,desired=Math.max(.01,weight/total);
  const windows=[{days:3,w:.35,min:60},{days:7,w:.25,min:120},{days:30,w:.20,min:240},{days:null,w:.20,min:1}];
  let wr=0,used=0;
  for(const win of windows){
    const cut=win.days==null?0:now-win.days*86400000;
    let all=0,mine=0;
    for(const x of sessions){if(Number(x.timestamp)<cut)continue;const m=Math.max(0,Number(x.minutes)||0);all+=m;if(members.has(String(x.categoryId)))mine+=m;}
    if(all<win.min)continue;
    wr+=Math.min(6,mine/all/desired)*win.w;used+=win.w;
  }
  const ratio=used?wr/used:1;
  const lastTime=sessions.reduce((t,x)=>members.has(String(x.categoryId))?Math.max(t,Number(x.timestamp)||0):t,0);
  const idle=lastTime?Math.max(0,(now-lastTime)/86400000):Infinity;
  const cap=Math.max(0,Number(st.neglectCap)||0);
  const neglect=!lastTime?cap:Math.min(cap,idle*Math.max(0,Number(st.neglectRate)||0));
  const seen=recentTaskWindow(6).filter(e=>u.members.some(id=>e.categoryIds.has(id))).length;
  let streak=0;for(const e of schedulerLogicalEvents()){if(u.members.some(id=>e.categoryIds.has(id)))streak++;else break;}
  const repeat=seen*(Number(st.repetitionPenalty)||0)+streak*(Number(st.consecutivePenalty)||0);
  const saturation=Math.min(70,Math.max(0,ratio-1)*(Number(st.saturationWeight)||0)*2.2);
  const balance=Math.min(28,Math.max(0,1-ratio)*cap*.55);
  const fresh=u.rows.some(r=>r.cat.seasonal)?(Number(st.seasonalBonus)||0)+(Number(st.seasonalFreshCount)||0)*4:0;
  const raw=weight*8+neglect+balance+fresh-repeat-saturation;
  const base=Math.max(1.5,raw),rnd=Math.max(0,Math.min(1,Number(st.randomness)||0));
  return Math.max(.5,base*(1+(Math.random()*2-1)*rnd));
}
// v587: the current system counts History from its date too.
const mf587SessionsBase=schedulerConsumptionSessions;
schedulerConsumptionSessions=function(){
  const all=mf587SessionsBase.apply(this,arguments);
  if(mf582System()!=='current')return all;
  const d=mf587Since('current');if(!d)return all;
  const cut=mf587DateMs(d);return all.filter(x=>(Number(x.timestamp)||0)>=cut);
};
const mf582WeightedPickBase=weightedPick;
function mf582CurrentPick(scored){
  const groups=mf582Groups();
  if(!groups.length)return mf582WeightedPickBase(scored);
  const units=mf582Units(scored),rows=[],byFirst=new Map();
  for(const u of units){
    if(!u.group||u.rows.length<1){rows.push(...u.rows);continue;}
    const lead=u.rows[0];
    rows.push({cat:lead.cat,score:mf582GroupScore(u,units),reasons:[],mf582Unit:u.key});
    byFirst.set(String(lead.cat.id),u);
  }
  const picked=mf582WeightedPickBase(rows);
  if(!picked)return picked;
  const u=byFirst.get(String(picked.cat?.id));
  if(!u)return picked;
  const member=v480WeightedPickBase(u.rows)||u.rows[0];
  const extra=(picked.reasons||[]).filter(r=>r&&r.t);
  return {...member,reasons:[{t:'Counts as one with '+u.group.name,w:0},...extra,...(member.reasons||[])].slice(0,3)};
}
weightedPick=function(scored){
  if(!Array.isArray(scored)||!scored.length||!mf582Active()||!scored.every(x=>x&&x.cat&&Number.isFinite(x.score)))
    return mf582WeightedPickBase.apply(this,arguments);
  const sys=mf582System();
  let balanced=sys==='balanced'||sys==='linkedB';
  if(sys==='linkedC')balanced=Math.random()*100<mf582Blend();
  if(sys==='catchup')return mf582CatchupPick(scored);
  return balanced?mf582BalancedPick(scored):mf582CurrentPick(scored);
};
// Balanced amount: the duration goal in this title's (or category's) units.
function mf582SecondsPerUnit(cat,item){
  if(item&&typeof mf565TitleSeconds==='function'){const s=Number(mf565TitleSeconds(item,cat))||0;if(s>0)return s;}
  return typeof mf565CatSeconds==='function'?mf565CatSeconds(cat):Math.round((Number(cat?.minutesPerUnit)||0)*60);
}
function mf582BalancedAmount(cat,item,minutes){
  const secs=mf582SecondsPerUnit(cat,item),goal=minutes>0?minutes:mf582GoalMinutes();
  if(!(secs>0))return null;
  let n=goal*60/secs;
  if(item&&typeof mf565UnitFactor==='function'){const f=Number(mf565UnitFactor(item,cat))||1;n=n*f;}
  return Math.max(1,Math.round(n));
}
const mf582GenerateTaskBase=generateTask;
generateTask=function(){
  const task=mf582GenerateTaskBase.apply(this,arguments);
  const sys=mf582System();
  if(!task||!(sys==='balanced'||sys==='linkedA'||sys==='linkedC'||sys==='catchup'))return task;
  const cat=getCategory(task.categoryId),item=task.libraryId?(S.library||[]).find(x=>String(x?.id)===String(task.libraryId)):null;
  const gap=sys==='catchup'?mf582CatchupGap(task.categoryId):0;
  const sessionMinutes=sys==='catchup'?(gap>=1?Math.max(Math.min(15,gap),Math.min(gap,mf582CatchupMax())):mf582GoalMinutes()):0;
  const amount=mf582BalancedAmount(cat,item,sessionMinutes);
  if(amount==null)return task;
  const b=sys==='linkedC'?mf582Blend()/100:1;
  const low=Math.max(1,Math.round((1-b)*(Number(task.low)||1)+b*amount));
  const high=Math.max(low,Math.round((1-b)*(Number(task.high)||1)+b*amount));
  task.low=low;task.high=high;task.targetMid=Math.round((low+high)/2)||low;
  const why=sys==='catchup'?'Session size: about '+mf582Hours(sessionMinutes)+(gap>=1?' toward catching up '+mf582Hours(Math.round(gap)):' (everything is even)'):sys==='linkedC'?'Session size blended '+Math.round(b*100)+'% toward about '+mf582GoalMinutes()+' min':'Session size: about '+mf582GoalMinutes()+' min (strictly balanced)';
  const reasons=(task.reasons||[]).filter(r=>!/^Session size/.test(String(r)));
  task.reasons=[...reasons.slice(0,3),why];
  task.mf582System=sys;
  return task;
};

// ---- Settings ----------------------------------------------------------------
function mf582WriteSettings(patch){
  S.settings=Object.assign(S.settings||{},patch);
  try{persistSettings();}catch(_){}
  mf582RefreshPanel();
  // v586: the floating task progress follows these settings right away.
  try{if(typeof mf397Update==='function')mf397Update();}catch(_){}
}
function mf582PanelHtml(){
  const sys=mf582System(),blend=mf582Blend(),goal=mf582GoalMinutes(),win=String(S.settings?.mf582BalanceWindow||'30');
  const names={current:'Current MediaFlow',balanced:'Strictly balanced',linkedA:'Linked: current picks, balanced amounts',linkedB:'Linked: balanced picks, current amounts',linkedC:'Linked: blend',catchup:'Catch everything up'};
  const help={current:'Weights, neglect, repetition and balance choose what is next and how much.',balanced:'Equal time for everything, whatever the quantity. Whatever is furthest behind in minutes goes next, for the duration goal.',linkedA:'The current system picks the category; the amount is the duration goal.',linkedB:'The furthest behind goes next; the amount follows the current system.',linkedC:'Blend the two: the slider sets how much of each.',catchup:'Everything catches up to what you have consumed the most (all time, or from the date you pick). Anything behind can come next, with the right amount to close the gap; what you keep watching raises the bar.'};
  const cats=S.categories||[],groups=Array.isArray(S.settings?.mf582CategoryGroups)?S.settings.mf582CategoryGroups:[];
  const catName=id=>{const c=cats.find(x=>String(x.id)===String(id));return c?escapeHtml(c.name):'Removed category';};
  const inGroup=new Set(mf582Groups().flatMap(g=>g.categoryIds));
  return '<div class="mf582-panel">'+
   '<div class="mf582-row mf582-settings-control"><label class="field"><span class="field-label">MediaFlow system</span><select id="mf582-system" onchange="App.mf582SetSystem(this.value)">'+
    MF582_SYSTEMS.map(v=>'<option value="'+v+'" '+(v===sys?'selected':'')+'>'+names[v]+'</option>').join('')+'</select></label><small>'+help[sys]+'</small></div>'+
   (sys==='linkedC'?'<div class="mf582-row mf582-settings-control"><label class="field"><span class="field-label">Blend: '+blend+'% balanced</span><input id="mf582-blend" type="range" min="0" max="100" step="5" value="'+blend+'" onchange="App.mf582SetBlend(this.value)"></label><small>0% = current MediaFlow, 100% = strictly balanced.</small></div>':'')+
   (sys==='catchup'?'<div class="mf582-row mf582-grid mf582-settings-control"><label class="field"><span class="field-label">Longest session (minutes)</span><input id="mf582-catchup-max" type="number" min="15" max="600" step="15" value="'+mf582CatchupMax()+'" onchange="App.mf582SetCatchupMax(this.value)"></label>'+
    '<label class="field"><span class="field-label">When everything is even (minutes)</span><input id="mf582-goal" type="number" min="5" max="600" step="5" value="'+goal+'" onchange="App.mf582SetGoal(this.value)"></label></div>'+mf582CatchupTable():'')+
   (sys!=='current'&&sys!=='catchup'?'<div class="mf582-row mf582-grid mf582-settings-control"><label class="field"><span class="field-label">Duration goal (minutes)</span><input id="mf582-goal" type="number" min="5" max="600" step="5" value="'+goal+'" onchange="App.mf582SetGoal(this.value)"></label>'+
    '<label class="field"><span class="field-label">Balance over</span><select id="mf582-window" onchange="App.mf582SetWindow(this.value)">'+
    [['7','Last 7 days'],['30','Last 30 days'],['all','All time'],['since','From a date']].map(x=>'<option value="'+x[0]+'" '+(x[0]===win?'selected':'')+'>'+x[1]+'</option>').join('')+'</select></label>'+
    (win==='since'?mf587DateField('balanced'):'')+'</div>':'')+
   (sys==='current'||sys==='catchup'?'<div class="mf582-row mf582-grid mf582-settings-control"><label class="field"><span class="field-label">Count from</span><select id="mf587-from" onchange="App.mf587SetFrom(\''+mf587Group()+'\',this.value)">'+
    '<option value="all" '+(mf587Since()?'':'selected')+'>All time</option><option value="since" '+(mf587Since()?'selected':'')+'>From a date</option></select></label>'+
    (mf587Since()||MF587_UI.open===mf587Group()?mf587DateField(mf587Group()):'')+'</div>':'')+
   '<div class="mf582-heading"><strong>Categories that count as one</strong><small>Two or more categories share one turn and are balanced together. Works with every system and with Category Classes.</small></div>'+
   (groups.length?'<div class="mf582-groups">'+groups.map(g=>'<div class="mf582-group" data-mf582-group="'+escapeHtml(String(g.id))+'"><b>'+escapeHtml(String(g.name||'Group'))+'</b><span>'+(Array.isArray(g.categoryIds)?g.categoryIds.map(catName).join(' + '):'')+'</span>'+
     '<button type="button" class="btn btn-sm btn-ghost" onclick="App.mf582DeleteGroup('+escapeHtml(JSON.stringify(String(g.id)))+')">Remove</button></div>').join('')+'</div>':'<p class="mf582-empty">None yet.</p>')+
   '<div class="mf582-new mf582-settings-control"><input id="mf582-group-name" type="text" maxlength="80" placeholder="Group name, e.g. Shows">'+
    '<div class="mf582-picks">'+cats.map(c=>'<label class="mf582-pick'+(inGroup.has(String(c.id))?' mf582-taken':'')+'"><input type="checkbox" value="'+escapeHtml(String(c.id))+'" '+(inGroup.has(String(c.id))?'disabled':'')+'> '+escapeHtml(c.name)+'</label>').join('')+'</div>'+
    '<button type="button" class="btn btn-sm btn-primary" onclick="App.mf582AddGroup()">Count as one</button></div>'+
  '</div>';
}
function mf582CatchupTable(){
  const scope=typeof v186ScopeCategories==='function'?v186ScopeCategories('scheduler'):(S.categories||[]).filter(c=>c.enabled);
  const units=mf582Units(scope.map(cat=>({cat,score:1}))),ledger=mf582Ledger();
  if(!units.length)return '';
  const rows=units.map(u=>({name:u.group?u.group.name:(u.rows[0].cat.name||''),min:ledger.sum(u.members)})).sort((a,b)=>b.min-a.min);
  const lead=rows[0].min||1;
  return '<div class="mf582-catchup">'+rows.map(r=>'<div class="mf582-standing"><span>'+escapeHtml(r.name)+'</span><i style="--mf582-w:'+Math.round(r.min/lead*100)+'%"></i><b>'+mf582Hours(Math.round(r.min))+(r.min<lead?' · '+mf582Hours(Math.round(lead-r.min))+' to go':'')+'</b></div>').join('')+'</div>';
}
function mf582RefreshPanel(){const n=document.querySelector('.mf582-panel');if(n)n.outerHTML=mf582PanelHtml();}
function mf582AddGroup(names,ids){
  if(!Array.isArray(ids))ids=[...document.querySelectorAll('.mf582-picks input:checked')].map(x=>x.value);
  const name=String(names??document.getElementById('mf582-group-name')?.value??'').trim();
  const taken=new Set(mf582Groups().flatMap(g=>g.categoryIds));
  ids=[...new Set(ids.map(String))].filter(id=>!taken.has(id)&&(S.categories||[]).some(c=>String(c.id)===id));
  if(ids.length<2){showToast('Pick at least two categories');return null;}
  const group={id:'mf582g_'+uid(),name:name||ids.map(id=>getCategory(id)?.name||'').filter(Boolean).join(' + ').slice(0,80),categoryIds:ids,createdAt:Date.now()};
  const list=Array.isArray(S.settings?.mf582CategoryGroups)?S.settings.mf582CategoryGroups.slice():[];
  list.push(group);mf582WriteSettings({mf582CategoryGroups:list});
  showToast('These categories now count as one');
  return group;
}
function mf582DeleteGroup(id){
  const list=(Array.isArray(S.settings?.mf582CategoryGroups)?S.settings.mf582CategoryGroups:[]).filter(g=>String(g?.id)!==String(id));
  mf582WriteSettings({mf582CategoryGroups:list});showToast('Group removed');
}
function mf582SetSystem(v){if(!MF582_SYSTEMS.includes(v))return;mf582WriteSettings({mf582System:v});showToast('MediaFlow system: '+({current:'Current',balanced:'Strictly balanced',linkedA:'Linked (A)',linkedB:'Linked (B)',linkedC:'Linked blend',catchup:'Catch everything up'}[v]));}
function mf582SetBlend(v){mf582WriteSettings({mf582Blend:Math.max(0,Math.min(100,Math.round(Number(v)||0)))});}
function mf582SetGoal(v){const n=Math.max(5,Math.min(600,Math.round(Number(v)||45)));mf582WriteSettings({mf582BalancedMinutes:n});}
function mf582SetCatchupMax(v){mf582WriteSettings({mf582CatchupMaxMinutes:Math.max(15,Math.min(600,Math.round(Number(v)||120)))});}
function mf582SetWindow(v){if(!['7','30','all','since'].includes(String(v)))return;mf582WriteSettings({mf582BalanceWindow:String(v)});}
const MF587_UI={open:''};
function mf587DateField(group){
  const d=mf587Since(group);
  return '<label class="field"><span class="field-label">Start date</span><input id="mf587-date-'+group+'" type="date" max="'+todayISO()+'" value="'+escapeHtml(d)+'" onchange="App.mf587SetSince(\''+group+'\',this.value)"></label>';
}
function mf587SetSince(group,date){
  if(!['current','balanced','catchup'].includes(group))return;
  const d=/^\d{4}-\d{2}-\d{2}$/.test(String(date||''))?String(date):'';
  const map=Object.assign({},(S.settings||{}).mf587Since||{});
  if(d)map[group]=d;else delete map[group];
  mf582WriteSettings({mf587Since:map});
}
function mf587SetFrom(group,v){
  if(v==='since'){MF587_UI.open=group;mf582RefreshPanel();return;}
  MF587_UI.open='';mf587SetSince(group,'');
}
function mf582MountSettings(){
  if(String(S.view)!=='settings'||!window.MediaFlowSettingsCenter?.mountSection)return;
  if(document.querySelector('.mf582-panel'))return;
  const node=document.createElement('div');node.innerHTML=mf582PanelHtml();
  window.MediaFlowSettingsRegistry?.registerSetting?.({id:'mf582-systems',section:'mf582-systems',selector:'.mf582-settings-control',
    label:'MediaFlow system',subgroup:'Recommendations',keywords:['system','balanced','strictly balanced','linked','blend','equal time','count as one','merge categories','group categories']});
  window.MediaFlowSettingsCenter.mountSection({id:'mf582-systems',title:'MediaFlow System & Categories That Count as One',category:'dashboard',subgroup:'Recommendations',
    keywords:['system','balanced','linked','count as one','groups'],nodes:[node]});
}
Object.assign(App,{mf587SetSince,mf587SetFrom,mf582SetCatchupMax,mf582SetSystem,mf582SetBlend,mf582SetGoal,mf582SetWindow,mf582AddGroup,mf582DeleteGroup});
MediaFlowRuntime.registerPageEnhancer('settings',mf582MountSettings);
window.MediaFlowV582Systems=Object.freeze({system:mf582System,groups:mf582Groups,units:s=>mf582Units(s),balancedPick:s=>mf582BalancedPick(s),
  balancedAmount:(c,i)=>mf582BalancedAmount(c,i),catchupPick:s=>mf582CatchupPick(s),catchupGap:id=>mf582CatchupGap(id),cutoff:()=>mf587Cutoff(),windowText:()=>mf587WindowText(),panel:mf582PanelHtml});
