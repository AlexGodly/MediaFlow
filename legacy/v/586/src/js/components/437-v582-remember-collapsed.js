/* MediaFlow v582 — Logging remembers which logs you collapsed.
 *
 * Collapsing or expanding a title in Logging (Quick or Advanced) is saved in
 * the account's settings (mf582CollapsedLogs: {libraryId: true}), so it comes
 * back the same after reopening MediaFlow, on any device, and the next time
 * the title is added to a log. The draft's own flags still win while they are
 * there; the setting fills in titles whose flags were lost or are new.
 */
function mf582CollapsedMap(){
  const m=S.settings?.mf582CollapsedLogs;
  return m&&typeof m==='object'&&!Array.isArray(m)?m:{};
}
let MF582_COLLAPSE_SAVE=0;
function mf582RememberCollapsed(entry,collapsed){
  const id=String(entry?.libraryId||'');if(!id)return;
  const map={...mf582CollapsedMap()};
  if(!!map[id]===!!collapsed)return;
  if(collapsed)map[id]=true;else delete map[id];
  S.settings.mf582CollapsedLogs=map;
  clearTimeout(MF582_COLLAPSE_SAVE);
  MF582_COLLAPSE_SAVE=setTimeout(()=>{try{persistSettings();}catch(_){}},400);
}
function mf582ApplyCollapsed(){
  const entries=S.logDraft?.entries;if(!Array.isArray(entries))return;
  const map=mf582CollapsedMap();
  for(const e of entries){
    const id=String(e?.libraryId||'');if(!id||!map[id])continue;
    if(e.v379QuickCollapsed===undefined)e.v379QuickCollapsed=true;
    if(e.v369Collapsed===undefined)e.v369Collapsed=true;
  }
}
if(typeof App.v379ToggleQuickTitle==='function'){
  const mf582QuickToggleBase=App.v379ToggleQuickTitle;
  App.v379ToggleQuickTitle=function(index){
    const out=mf582QuickToggleBase.apply(this,arguments);
    const e=S.logDraft?.entries?.[Number(index)];if(e)mf582RememberCollapsed(e,!!e.v379QuickCollapsed);
    return out;
  };
}
if(typeof App.v369ToggleTitle==='function'){
  const mf582AdvToggleBase=App.v369ToggleTitle;
  App.v369ToggleTitle=function(index){
    const out=mf582AdvToggleBase.apply(this,arguments);
    const e=S.logDraft?.entries?.[Number(index)];if(e)mf582RememberCollapsed(e,!!e.v369Collapsed);
    return out;
  };
}
const mf582RenderLogBase=renderLogForm;
renderLogForm=function(){mf582ApplyCollapsed();return mf582RenderLogBase.apply(this,arguments);};
window.MediaFlowV582Collapsed=Object.freeze({apply:mf582ApplyCollapsed,map:mf582CollapsedMap});
