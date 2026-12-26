/* MediaFlow v582 — progress bars for every title in Logging.
 *
 * Titles without seasons get the same bar seasons have ("Episode 3 → 5 / 12
 * (+2)"); titles with seasons keep their season's bar and get an extra
 * "Total" bar for the whole title. Titles logged by parts keep their parts'
 * own bars. Rewatches start at 0, so they show none.
 */
function mf582ProgressBarHtml(label,from,to,total){
  const t=Number(total)>0?Number(total):0;
  from=Math.max(0,Number(from)||0);
  let end=Math.max(from,Number(to)||0);if(t)end=Math.min(t,end);if(end<from)end=from;
  const pct=x=>t?Math.min(100,Math.round(x/t*100)):0;
  const fmt=n=>Math.round(n*100)/100;
  return '<div class="mf577-season-bar mf582-total-bar"><span><b>'+escapeHtml(label)+'</b> '+fmt(from)+' → '+fmt(end)+(t?' / '+fmt(t)+(end>=t?' ✓':''):'')+' (+'+fmt(end-from)+')</span>'+
    (t?'<span class="mf577-bar mf582-bar" aria-hidden="true"><em style="width:'+pct(end)+'%"></em><i style="width:'+pct(from)+'%"></i></span>':'')+'</div>';
}
function mf582IsParts(item){return typeof mf577IsParts==='function'&&mf577IsParts(item);}
function mf582Noun(item){
  const cat=getCategory(item?.categoryId||'');
  const u=unitLabel(typeof mf565UnitKey==='function'?mf565UnitKey(item,cat):cat?.unit,1);
  return u.charAt(0).toUpperCase()+u.slice(1);
}
function mf582EntryTotalBar(item,from,to){
  if(!item||!(Number(item.total)>0)||mf582IsParts(item))return '';
  const seasons=typeof v252HasSeasons==='function'&&v252HasSeasons(item);
  return mf582ProgressBarHtml((seasons?'Total · ':'')+mf582Noun(item),from,to,item.total);
}
function mf582QuickRange(item,entry){
  const start=Number.isFinite(Number(entry?.v179StartProgress))?Math.max(0,Number(entry.v179StartProgress)):(typeof v179StartProgress==='function'?v179StartProgress(item):Number(item?.progress)||0);
  let end=start+Math.max(0,Number(entry?.qty)||0);
  if(typeof v179Mode==='function'&&v179Mode('single')==='progress'&&entry?.v179EndProgress!=null)end=Number(entry.v179EndProgress)||start;
  return {start,end};
}
const mf582LoggedTitlesBase=v239LoggedTitlesHtml;
v239LoggedTitlesHtml=function(entries){
  const raw=String(mf582LoggedTitlesBase.apply(this,arguments)||'');
  if(!Array.isArray(entries)||!entries.length)return raw;
  try{
    const parts=raw.split('</article>');
    if(parts.length-1!==entries.length)return raw;
    return parts.map((chunk,i)=>{
      if(i>=entries.length)return chunk;
      const entry=entries[i];
      if(!entry||entry.isRepeat)return chunk+'</article>';
      const item=entry.libraryId?(S.library||[]).find(x=>String(x?.id)===String(entry.libraryId)):null;
      const r=mf582QuickRange(item,entry);
      return chunk+mf582EntryTotalBar(item,r.start,r.end)+'</article>';
    }).join('');
  }catch(_){return raw;}
};
if(typeof v394BulkPanel==='function'){
  const mf582BulkBase=v394BulkPanel;
  v394BulkPanel=function(e,index,item){
    const raw=String(mf582BulkBase.apply(this,arguments)||'');
    try{
      if(!item||e?.isRepeat)return raw;
      const bar=mf582EntryTotalBar(item,Number(item.progress)||0,v369ProjectedTitleProgress(item,e));
      if(!bar)return raw;
      // After the season's bar when there is one, else first.
      const i=raw.indexOf('</div>',raw.indexOf('mf577-season-bar'));
      return raw.indexOf('mf577-season-bar')>=0&&i>=0?raw.slice(0,i+6)+bar+raw.slice(i+6):bar+raw;
    }catch(_){return raw;}
  };
}
window.MediaFlowV582Bars=Object.freeze({html:mf582ProgressBarHtml,entry:mf582EntryTotalBar});
