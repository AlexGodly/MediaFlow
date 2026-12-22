/* v582, in the real app: log from a title's page — Log now (stays on the
 * page), Add to Logging (Log any title draft), seasons and parts. */
'use strict';
const assert=require('node:assert/strict');
const {openApp,generate}=require('./harness/app.cjs');
(async()=>{
  const app=await openApp({state:generate({titles:20})});const p=app.page;
  try{
    await p.waitForTimeout(700);
    const r=await p.evaluate(async()=>{const S=__MF.S(),get=__MF.get;
      const cat=S.categories[0];cat.minutesPerUnit=45;
      S.library.push({id:'plain',title:'Plain',categoryId:cat.id,status:'active',progress:3,total:12,priority:'medium'},
        {id:'seas',title:'Seasonal',categoryId:cat.id,status:'active',progress:25,total:44,priority:'medium',seasons:[{id:'s1',number:1,name:'Season 1',total:22,progress:22},{id:'s2',number:2,name:'Season 2',total:22,progress:3}]});
      S.logging=false;S.logDraft=null;
      App.v181OpenTitleDetails('plain');await new Promise(r=>setTimeout(r,50));
      const mounted=!!document.querySelector('#v181-title-details-overlay .mf582-title-log');
      App.mf582TLStep('plain',1); // 2 episodes
      const row=window.MediaFlowV582TitleLog.row('plain').row;
      const view=S.view,before=S.sessions.length;
      App.mf582TLLog('plain');await new Promise(r=>setTimeout(r,50));
      const logged=S.sessions.length-before,progress=S.library.find(x=>x.id==='plain').progress;
      App.v181OpenTitleDetails('seas');await new Promise(r=>setTimeout(r,50));
      const seasRow=window.MediaFlowV582TitleLog.row('seas');
      const html=window.MediaFlowV582TitleLog.html('seas');
      App.mf582TLAdd('seas');
      const batch=JSON.parse(JSON.stringify(S.batchDraft.rows));
      return {mounted,row,logged,progress,view,after:S.view,seasRow,html,batch};});
    assert.ok(r.mounted,'the Log panel shows in Title Details');
    assert.equal(r.row.qty,2);assert.equal(r.row.minutes,90);
    assert.equal(r.logged,1,'Log now saved one log');assert.equal(r.progress,5);
    assert.equal(r.after,r.view,'Log now keeps you on the page');
    assert.equal(r.seasRow.mode,'progress');assert.equal(r.seasRow.end,26,'season 2: 22 + 3 + 1');
    assert.match(r.html,/Season 2/);assert.match(r.html,/Total · /);
    assert.equal(r.batch.filter(x=>x.libraryId==='seas').length,1,'Add to Logging with no form: Log any title draft');
    console.log('PASS v582 log from the title page');
  }finally{await app.close();}
})().catch(e=>{console.error(e);process.exit(1);});
