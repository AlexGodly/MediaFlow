/* v582, in the real app: every title gets a progress bar in Logging; titles
 * with seasons get an extra Total bar. */
'use strict';
const assert=require('node:assert/strict');
const {openApp,generate}=require('./harness/app.cjs');
(async()=>{
  const app=await openApp({state:generate({titles:20})});const p=app.page;
  try{
    await p.waitForTimeout(700);
    const r=await p.evaluate(()=>{const S=__MF.S(),get=__MF.get;
      const cat=S.categories[0].id;
      S.library.push({id:'plain',title:'Plain',categoryId:cat,status:'active',progress:3,total:12},
        {id:'seas',title:'Seasonal',categoryId:cat,status:'active',progress:14,total:44,seasons:[{id:'s1',number:1,name:'Season 1',total:22,progress:14},{id:'s2',number:2,name:'Season 2',total:22,progress:0}]});
      const html=get('v239LoggedTitlesHtml')([{libraryId:'plain',title:'Plain',qty:2,v179StartProgress:3},{libraryId:'seas',title:'Seasonal',qty:3,v179StartProgress:14},{libraryId:'plain',title:'Plain',qty:1,isRepeat:true}]);
      const bar=window.MediaFlowV582Bars.entry(S.library.find(x=>x.id==='seas'),14,17);
      return {html,bar,count:(html.match(/mf582-total-bar/g)||[]).length};});
    assert.equal(r.count,2,'a bar for each title, none for the rewatch');
    assert.match(r.html,/3 → 5 \/ 12 \(\+2\)/);
    assert.match(r.bar,/Total · /);assert.match(r.bar,/14 → 17 \/ 44 \(\+3\)/);
    console.log('PASS v582 progress bars for every title and a Total bar for seasons');
  }finally{await app.close();}
})().catch(e=>{console.error(e);process.exit(1);});
