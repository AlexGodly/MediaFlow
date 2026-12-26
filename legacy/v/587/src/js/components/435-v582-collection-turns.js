/* MediaFlow v582 — a Collection title keeps its turn until it is finished.
 *
 * Personal Order Collections marked a title "traversed" the first time its
 * recommendation was logged, so MediaFlow Recommends moved on to the next
 * title even though the first one was still in progress (it looked ignored).
 * Now a traversed title is only passed over once it is completed: the first
 * unfinished title of the Collection (in the Collection's own order) stays
 * the recommendation, like a watch order. The traversal list is unchanged
 * (it still stops completed titles from repeating with "Include completed").
 */
function mf582TraversalSkips(a,item){
  if(!item)return false;
  if(!(a?.traversedTitleIds||[]).map(String).includes(String(item.id||'')))return false;
  return v287IsCompleted(item);
}
v287CollectionItemsForAssignment=function(a){
  const c=v287AssignmentCollection(a);if(!c)return [];
  const out=[];
  for(const id of v287CollectionTitleIds(c)){
    const item=v287LibraryItem(id);if(!item||v287IsDropped(item))continue;
    if(mf582TraversalSkips(a,item))continue;
    if(a.categoryRule==='match'&&String(item.categoryId||'')!==String(a.categoryId||''))continue;
    if(a.completedRule!=='include'&&v287IsCompleted(item))continue;
    out.push(item);
  }
  return out;
};
if(typeof v288AssignmentEligibilityLabel==='function'){
  const mf582LabelBase=v288AssignmentEligibilityLabel;
  v288AssignmentEligibilityLabel=function(a,item){
    const out=mf582LabelBase.apply(this,arguments);
    if(out?.kind==='done'&&item&&!v287IsCompleted(item))return {kind:'eligible',label:'In progress · keeps its turn'};
    return out;
  };
}
window.MediaFlowV582Collections=Object.freeze({skips:mf582TraversalSkips});
