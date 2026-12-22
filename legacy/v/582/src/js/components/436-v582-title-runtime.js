/* MediaFlow v582 — a title's runtime without its own unit.
 *
 * Edit title: Unit and Runtime per unit can each be set alone. A runtime with
 * no unit of its own means "this title's episodes (the category's unit) last
 * this long": it is saved and used for every minute MediaFlow fills in —
 * Logging (Quick and Advanced), Batch Log / Log any title, parts — instead of
 * the category's runtime. It does not convert amounts (only an own unit does),
 * so 3 short episodes still count 3 episodes for tasks.
 */
mf565TitleSeconds=function(item,cat){
  const own=Math.floor(Number(item?.mf565SecondsPerUnit)||0);
  return own>0?own:mf565CatSeconds(cat||getCategory(item?.categoryId||''));
};
mf569OwnSeconds=function(item){
  const own=Math.floor(Number(item?.mf565SecondsPerUnit)||0);
  return own>0?own:0;
};
const mf582DefaultSecondsBase=v369DefaultSeconds;
v369DefaultSeconds=function(item){
  const own=Math.floor(Number(item?.mf565SecondsPerUnit)||0);
  return own>0?own:mf582DefaultSecondsBase.apply(this,arguments);
};
const mf582WriteEditorBase=mf565WriteEditor;
mf565WriteEditor=function(item,data){
  let changed=mf582WriteEditorBase.apply(this,arguments);
  if(item&&data&&!data.unit){
    const secs=Math.max(0,Math.floor(Number(data.secs)||0));
    const now=Math.floor(Number(item.mf565SecondsPerUnit)||0);
    if(secs>0&&now!==secs){item.mf565SecondsPerUnit=secs;changed=true;}
    if(changed)item.modifiedAt=Math.max(Number(item.modifiedAt)||0,Date.now());
  }
  return changed;
};
/* Saving: later save steps replace the title object, so v565 wrote the unit,
 * runtime and names into a copy that was dropped (neither saved). Apply them
 * again to the title as it is after saving. */
const mf582SaveBase=App.saveLibraryModal;
App.saveLibraryModal=function(id){
  const data=mf565ReadEditor();
  const existing=id?(S.library||[]).find(x=>String(x?.id)===String(id)):null;
  const before=existing?JSON.parse(JSON.stringify(existing.mf565Names||[])):[];
  const previous=id?null:new Set((S.library||[]).map(x=>String(x?.id)));
  const result=mf582SaveBase.apply(this,arguments);
  const finish=()=>{
    if(!data)return;
    const item=id?(S.library||[]).find(x=>String(x?.id)===String(id)):(S.library||[]).find(x=>x?.id&&!previous.has(String(x.id)));
    if(item&&mf565WriteEditor(item,data,before))try{persistLibrary();}catch(_){}
  };
  if(result&&typeof result.then==='function')return result.then(v=>{finish();return v;});
  finish();return result;
};
window.MediaFlowV582Runtime=Object.freeze({titleSeconds:(i,c)=>mf565TitleSeconds(i,c),ownSeconds:i=>mf569OwnSeconds(i)});
