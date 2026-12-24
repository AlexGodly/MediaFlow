/* MediaFlow v582 — log from a title's page.
 *
 * Title Details gets a Log panel: Quick (an amount, in a season or a part) or
 * Advanced (progress reached, minutes, date, note). "Log now" saves it on the
 * spot through Batch Log's own save (same History rows, XP and progress) and
 * keeps you on the page. "Add to Logging" adds it to the open Logging form
 * (v378 Quick add, then the amount, season or part) or, with no form open, to
 * the Batch Log draft (Log any title), shared with the app.
 */
const MF582_TL={id:'',advanced:false,reached:false,amount:1,seasonId:'',partId:'',reachedValue:'',minutes:'',note:'',date:''};
function mf582TLItem(id){return (S.library||[]).find(x=>String(x?.id)===String(id||''))||null;}
function mf582TLCurrentSeason(item){
  const seasons=typeof v252Seasons==='function'?v252Seasons(item):[];
  return seasons.find(s=>!(Number(s.total)>0)||Number(s.progress)<Number(s.total))||seasons[seasons.length-1]||null;
}
function mf582TLReset(item){
  Object.assign(MF582_TL,{id:String(item?.id||''),amount:1,reachedValue:'',minutes:'',note:'',date:''});
  MF582_TL.seasonId=mf582IsParts(item)?'':String(mf582TLCurrentSeason(item)?.id||'');
  MF582_TL.partId=mf582IsParts(item)?String(mf577Default(item)?.id||''):'';
}
// The Batch Log row for the panel's choice (mirrors the app's titleLogEntry).
function mf582TLRow(item){
  const cat=getCategory(item.categoryId),repeat=item.status==='completed';
  const start=typeof v179StartProgress==='function'?v179StartProgress(item):Math.max(0,Number(item.progress)||0);
  const amount=Math.max(0,Math.floor(Number(MF582_TL.amount)||0));
  const manual=MF582_TL.advanced&&Number(MF582_TL.minutes)>0?Number(MF582_TL.minutes):0;
  const row={libraryId:item.id,query:cleanTitle(item.title),v179StartProgress:start};
  let mode='amount';
  if(mf582IsParts(item)){
    const part=mf577Parts(item).find(p=>String(p.id)===MF582_TL.partId)||mf577Default(item);
    if(part){
      const list=[{id:part.id,qty:amount}];
      Object.assign(row,{qty:amount,mf577Parts:list,minutes:manual||mf577Minutes(item,cat,list),v179EndProgress:start+amount});
      if(manual)row.mf577MinutesManual=true;
      return {row,mode,start,end:start+amount,qty:amount,part};
    }
  }
  let end=start+amount;
  if(MF582_TL.advanced&&MF582_TL.reached&&String(MF582_TL.reachedValue).trim()!==''){
    end=v179ClampEndProgress(item,Number(MF582_TL.reachedValue)||0);mode='progress';
  }else if(!repeat&&MF582_TL.seasonId){
    const season=v252Seasons(item).find(s=>String(s.id)===MF582_TL.seasonId);
    if(season){
      const e=v252SeasonGlobalEnd(item,season.id,(Number(season.progress)||0)+amount);
      if(e>start){end=e;mode='progress';}
    }
  }
  if(mode==='amount'&&Number(item.total)>0&&!repeat)end=Math.min(Number(item.total),end);
  const qty=mode==='progress'?Math.max(0,end-start):amount;
  const secs=typeof mf565TitleSeconds==='function'?mf565TitleSeconds(item,cat):Math.round((Number(cat.minutesPerUnit)||0)*60);
  Object.assign(row,{qty,minutes:manual||Math.round(qty*secs/60),v179EndProgress:mode==='progress'?end:start+qty});
  if(manual)row.mf577MinutesManual=true;
  return {row,mode,start,end:mode==='progress'?end:start+qty,qty};
}
function mf582TLHtml(item){
  if(MF582_TL.id!==String(item.id))mf582TLReset(item);
  const cat=getCategory(item.categoryId),repeat=item.status==='completed',id=escapeHtml(JSON.stringify(String(item.id)));
  const parts=mf582IsParts(item)?mf577Parts(item):[];
  const seasons=parts.length?[]:(typeof v252Seasons==='function'?v252Seasons(item):[]);
  const plan=mf582TLRow(item),part=plan.part||null;
  const unitKey=part&&typeof mf577PartUnitKey==='function'?mf577PartUnitKey(part,item):(typeof mf565UnitKey==='function'?mf565UnitKey(item,cat):cat.unit);
  const noun=unitLabel(unitKey,1),cap=noun.charAt(0).toUpperCase()+noun.slice(1);
  const season=seasons.find(s=>String(s.id)===MF582_TL.seasonId);
  const adv=MF582_TL.advanced,reachedMode=adv&&MF582_TL.reached&&!parts.length;
  let bars='';
  if(!repeat&&part)bars+=mf582ProgressBarHtml(mf577PartName(part),Number(part.progress)||0,(Number(part.progress)||0)+plan.qty,part.total);
  if(!repeat&&season&&plan.mode==='progress'&&!reachedMode)bars+=mf582ProgressBarHtml(String(season.name||'Season'),Number(season.progress)||0,(Number(season.progress)||0)+plan.qty,season.total);
  if(!repeat&&!parts.length&&Number(item.total)>0)bars+=mf582ProgressBarHtml((seasons.length?'Total · ':'')+cap,plan.start,plan.end,item.total);
  return '<section class="mf582-title-log" data-mf582-title="'+escapeHtml(String(item.id))+'">'+
    '<div class="mf582-tl-head"><b>'+(repeat?'Log a rewatch / reread':'Log')+'</b><div class="mf582-tl-tabs" role="tablist">'+
      '<button type="button" data-v225-iconified="1" aria-pressed="'+(!adv)+'" class="btn btn-sm '+(adv?'':'active')+'" onclick="App.mf582TLSet('+id+',\'advanced\',false)">Quick</button>'+
      '<button type="button" data-v225-iconified="1" aria-pressed="'+adv+'" class="btn btn-sm '+(adv?'active':'')+'" onclick="App.mf582TLSet('+id+',\'advanced\',true)">Advanced</button></div></div>'+
    (parts.length?'<label class="field"><span class="field-label">Part</span><select onchange="App.mf582TLSet('+id+',\'partId\',this.value)">'+
      parts.map(p=>'<option value="'+escapeHtml(String(p.id))+'" '+(String(p.id)===MF582_TL.partId?'selected':'')+'>'+escapeHtml(mf577PartName(p))+'</option>').join('')+'</select></label>':'')+
    (seasons.length&&!repeat&&!reachedMode?'<label class="field"><span class="field-label">Season</span><select onchange="App.mf582TLSet('+id+',\'seasonId\',this.value)">'+
      seasons.map(s=>'<option value="'+escapeHtml(String(s.id))+'" '+(String(s.id)===MF582_TL.seasonId?'selected':'')+'>'+escapeHtml(String(s.name||'Season'))+' · '+(Number(s.progress)||0)+(Number(s.total)>0?'/'+Number(s.total):'')+'</option>').join('')+'</select></label>':'')+
    (adv&&!parts.length?'<label class="mf582-tl-check"><input type="checkbox" '+(MF582_TL.reached?'checked':'')+' onchange="App.mf582TLSet('+id+',\'reached\',this.checked)"> Type the '+escapeHtml(noun)+' reached instead</label>':'')+
    (reachedMode?'<label class="field"><span class="field-label">'+escapeHtml(cap)+' reached (now '+plan.start+')</span><input type="number" min="'+plan.start+'" step="1" value="'+escapeHtml(String(MF582_TL.reachedValue))+'" onchange="App.mf582TLSet('+id+',\'reachedValue\',this.value)"></label>':
      '<div class="mf582-tl-amount"><button type="button" data-v225-iconified="1" class="btn btn-sm" aria-label="Less" onclick="App.mf582TLStep('+id+',-1)" '+(MF582_TL.amount<=1?'disabled':'')+'>−</button>'+
      '<label class="mf585-tl-number"><input type="number" min="0" step="1" value="'+MF582_TL.amount+'" aria-label="Amount" onchange="App.mf582TLSet('+id+',\'amount\',this.value)"><span>'+escapeHtml(unitLabel(unitKey,MF582_TL.amount))+'</span></label>'+
      '<button type="button" data-v225-iconified="1" class="btn btn-sm" aria-label="More" onclick="App.mf582TLStep('+id+',1)">+</button></div>')+
    bars+
    (adv?'<div class="mf582-tl-adv"><label class="field"><span class="field-label">Minutes (auto '+fmtMinutes(mf582TLAutoMinutes(item))+')</span><input type="number" min="0" step="1" value="'+escapeHtml(String(MF582_TL.minutes))+'" onchange="App.mf582TLSet('+id+',\'minutes\',this.value)"></label>'+
      '<label class="field"><span class="field-label">Date</span><input type="date" max="'+todayISO()+'" value="'+escapeHtml(MF582_TL.date||todayISO())+'" onchange="App.mf582TLSet('+id+',\'date\',this.value)"></label>'+
      '<label class="field mf582-tl-note"><span class="field-label">Note</span><input type="text" maxlength="2000" value="'+escapeHtml(MF582_TL.note)+'" onchange="App.mf582TLSet('+id+',\'note\',this.value)"></label></div>':'')+
    '<small class="mf582-tl-sum">'+fmtMinutes(plan.row.minutes)+' · +'+plan.qty+' '+escapeHtml(unitLabel(unitKey,plan.qty))+'</small>'+
    '<div class="mf582-tl-actions"><button type="button" data-v225-iconified="1" class="btn" onclick="App.mf582TLAdd('+id+')">Add to Logging</button>'+
      '<button type="button" data-v225-iconified="1" class="btn btn-primary" onclick="App.mf582TLLog('+id+')">Log now</button></div>'+
  '</section>';
}
function mf582TLAutoMinutes(item){const keep=MF582_TL.minutes;MF582_TL.minutes='';try{return mf582TLRow(item).row.minutes;}finally{MF582_TL.minutes=keep;}}
function mf582TLRefresh(){
  const host=document.querySelector('#v181-title-details-overlay .mf582-title-log');
  const item=host?mf582TLItem(host.dataset.mf582Title):null;
  if(host&&item)host.outerHTML=mf582TLHtml(item);
}
function mf582TLSet(id,key,value){
  if(MF582_TL.id!==String(id)){const item=mf582TLItem(id);if(item)mf582TLReset(item);}
  if(key==='amount')value=Math.max(0,Math.floor(Number(value)||0));
  if(key==='advanced'||key==='reached')value=!!value;
  MF582_TL[key]=value;mf582TLRefresh();
}
function mf582TLStep(id,d){mf582TLSet(id,'amount',Math.max(0,(Number(MF582_TL.amount)||0)+d));}
function mf582TLLog(id){
  const item=mf582TLItem(id);if(!item)return;
  const plan=mf582TLRow(item);
  if(!(plan.qty>0)){showToast(plan.mode==='progress'?'Enter a number higher than '+plan.start+'.':'Enter an amount above 0.');return;}
  const saved=S.batchDraft,quick=typeof MF565_QUICK!=='undefined'?MF565_QUICK:null,wasOpen=quick?quick.batchOpen:false;
  const view=S.view,before=(S.sessions||[]).length;
  S.batchDraft={rows:[plan.row],note:MF582_TL.advanced?String(MF582_TL.note||''):'',date:MF582_TL.advanced&&MF582_TL.date?MF582_TL.date:todayISO(),v179Mode:plan.mode};
  if(quick)quick.batchOpen=true; // Batch Log's popup path: stay on this page
  const done=()=>{
    S.batchDraft=saved;if(quick)quick.batchOpen=wasOpen;
    if(S.view!==view){S.view=view;render();}
    if((S.sessions||[]).length>before){
      Object.assign(MF582_TL,{amount:1,reachedValue:'',minutes:'',note:''});
      if(typeof App.v181OpenTitleDetails==='function'&&document.getElementById('v181-title-details-overlay'))App.v181OpenTitleDetails(item.id);
    }
  };
  let out;
  try{out=App.submitBatchLog();}catch(e){done();throw e;}
  if(out&&typeof out.then==='function')return out.finally(done);
  done();return out;
}
function mf582TLAdd(id){
  const item=mf582TLItem(id);if(!item)return false;
  const plan=mf582TLRow(item);
  if(S.logging&&S.logDraft){
    if(!App.v378QuickAdd(item.id,{quiet:true})){showToast('Already added to this Logging session.');return false;}
    const index=(S.logDraft.entries||[]).length-1,e=S.logDraft.entries[index],repeat=e?.isRepeat===true;
    if(S.logDraft.v369Interface==='itemized'){
      // Advanced (per unit): the part's units, or the next units in the season.
      if(plan.part&&!repeat&&typeof App.mf580AdvSet==='function')App.mf580AdvSet(index,plan.part.id,plan.qty);
      else if(!plan.part){
        if(MF582_TL.seasonId&&v252Seasons(item).some(x=>String(x.id)===MF582_TL.seasonId))App.v369SelectSeason(index,MF582_TL.seasonId);
        const n=Math.min(2000,Math.max(0,Math.floor(Number(MF582_TL.amount)||0)));
        for(let k=0;k<n;k++){const before=(e?.v369Units||[]).length;App.v369AddUnit(index);if((e?.v369Units||[]).length===before)break;}
      }
    }else{
      if(plan.part){
        const progressMode=v179Mode('single')==='progress'&&!repeat;
        App.mf577SetPart(index,plan.part.id,progressMode?(Number(plan.part.progress)||0)+plan.qty:plan.qty);
      }else if(v179Mode('single')==='progress'&&!repeat)App.v179SetLogEntryEnd(index,plan.end);
      else App.v378QuickQuantity(index,plan.qty);
    }
    if(e){if(MF582_TL.advanced&&Number(MF582_TL.minutes)>0)e.minutes=Number(MF582_TL.minutes);e.v379QuickCollapsed=false;e.v369Collapsed=false;}
    S.logDraft.v379HideAddedTitles=false;
    try{v369Touch();}catch(_){}
    showToast('Added to Logging');
    return true;
  }
  if(!(plan.qty>0)){showToast('Enter an amount above 0.');return false;}
  ensureBatchDraft();
  S.batchDraft.rows=(S.batchDraft.rows||[]).filter(r=>String(r?.libraryId||'')!==String(item.id)&&(r?.libraryId||String(r?.query||'').trim()));
  S.batchDraft.rows.push(plan.row);
  if(!S.batchDraft.v179Mode)S.batchDraft.v179Mode=plan.mode;
  if(typeof mf577BatchTouch==='function')mf577BatchTouch(0);
  showToast('Added to Log any title — open it to save');
  return true;
}
// Mount the panel in Title Details (rendered by several modules).
function mf582TLMount(){
  const root=document.getElementById('v181-title-details-overlay');
  if(!root||root.querySelector('.mf582-title-log'))return;
  const btn=root.querySelector('[onclick*="v181EditFullTitle"]');
  const m=(btn?.getAttribute('onclick')||'').match(/v181EditFullTitle\((['"])(.*?)\1/);
  const item=m?mf582TLItem(m[2]):null;if(!item)return;
  // v585: at the top of the scrolling details. Next to the header it landed in
  // the details' grid row and was drawn on top of the Library fields.
  const body=root.querySelector('.v181-title-details-body');
  const anchor=body||root.querySelector('.v181-title-hero');if(!anchor)return;
  if(MF582_TL.id!==String(item.id))mf582TLReset(item);
  anchor.insertAdjacentHTML(body?'afterbegin':'afterend',mf582TLHtml(item));
}
(function(){
  let pending=false;
  const run=()=>{pending=false;try{mf582TLMount();}catch(e){console.error('[v582] title log',e);}};
  const start=()=>{
    if(!document.body){document.addEventListener('DOMContentLoaded',start,{once:true});return;}
    new MutationObserver(rs=>{if(!pending&&rs.some(r=>r.addedNodes?.length)){pending=true;Promise.resolve().then(run);}}).observe(document.body,{childList:true});
    run();
  };
  start();
})();
// v585: no global icon on the stepper's − and + (it read "⊙ −").
if(typeof v225ButtonIconName==='function'){
  const mf585IconBase=v225ButtonIconName;
  v225ButtonIconName=function(el){if(el?.closest?.('.mf582-tl-amount'))return null;return mf585IconBase.apply(this,arguments);};
}
Object.assign(App,{mf582TLSet,mf582TLStep,mf582TLLog,mf582TLAdd});
window.MediaFlowV582TitleLog=Object.freeze({html:id=>{const i=mf582TLItem(id);return i?mf582TLHtml(i):'';},row:id=>{const i=mf582TLItem(id);return i?mf582TLRow(i):null;},
  state:MF582_TL,mount:mf582TLMount});
