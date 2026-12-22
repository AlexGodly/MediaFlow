/* v582, in the real app: a Personal Order Collection keeps recommending its
 * first unfinished title even after it was logged once (traversed). */
'use strict';
const assert=require('node:assert/strict');
const {openApp,generate}=require('./harness/app.cjs');
(async()=>{
  const app=await openApp({state:generate({titles:20})});const p=app.page;
  try{
    await p.waitForTimeout(700);
    const r=await p.evaluate(()=>{const S=__MF.S(),get=__MF.get;
      const cat=S.categories[0].id;
      const mk=(id,status,progress,total)=>({id,title:id,categoryId:cat,status,progress,total});
      S.library.push(mk('one','active',5,24),mk('two','planned',0,12),mk('done','completed',12,12));
      S.collections=[{id:'col',title:'Franchise',titleIds:['done','one','two'],order:['done','one','two']}];
      S.settings.prioritizePersonalOrder=true;
      S.orderPlan=Object.assign(S.orderPlan||{},{titleIds:[],categoryQueues:{},collectionAssignments:[{id:'a1',collectionId:'col',categoryId:cat,categoryRule:'match',completedRule:'skip',traversedTitleIds:['one'],createdAt:1}]});
      const seq=get('v287RecommendationSequence')(cat).map(i=>i.id);
      const label=get('v288AssignmentEligibilityLabel')(S.orderPlan.collectionAssignments[0],S.library.find(i=>i.id==='one')).label;
      S.orderPlan.collectionAssignments[0].completedRule='include';S.orderPlan.collectionAssignments[0].traversedTitleIds=['done','one'];
      const inc=get('v287RecommendationSequence')(cat).map(i=>i.id);
      return {seq,label,inc};});
    assert.deepEqual(r.seq.slice(0,2),['one','two'],'the traversed but unfinished title keeps its turn');
    assert.equal(r.label,'In progress · keeps its turn');
    assert.deepEqual(r.inc.slice(0,2),['one','two'],'a completed traversed title is still passed over');
    console.log('PASS v582 Collection turns: unfinished titles keep their turn');
  }finally{await app.close();}
})().catch(e=>{console.error(e);process.exit(1);});
