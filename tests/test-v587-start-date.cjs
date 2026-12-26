/* v587, in the real app: every MediaFlow system can count from a start date. */
'use strict';
const assert=require('node:assert/strict');
const {openApp,generate}=require('./harness/app.cjs');
(async()=>{
  const app=await openApp({state:generate({titles:20})});const p=app.page;
  try{
    await p.waitForTimeout(700);
    const r=await p.evaluate(()=>{const S=__MF.S(),get=__MF.get,V=window.MediaFlowV582Systems;
      const now=Date.now(),day=86400000;
      S.categories=[
        {id:'a',name:'Anime',unit:'episodes',target:3,weight:1,enabled:true,minutesPerUnit:24},
        {id:'b',name:'Shows',unit:'episodes',target:2,weight:1,enabled:true,minutesPerUnit:45},
        {id:'d',name:'Films',unit:'movies',target:1,weight:1,enabled:true,minutesPerUnit:110}];
      S.settings.v186ControlCenter=undefined;S.settings.exactTitleRecommendations=false;
      const log=(cat,min,daysAgo)=>({id:'s'+cat+min+daysAgo,categoryId:cat,minutes:min,actualAmount:1,timestamp:now-daysAgo*day});
      // Long ago Films led by far; lately Anime has the most.
      S.sessions=[log('d',5000,400),log('a',300,10),log('b',100,12),log('d',50,15)];
      const iso=new Date(now-100*day).toISOString().slice(0,10);
      S.settings.mf582System='catchup';
      const allTime=window.MediaFlowV583Goal.goal({categoryId:'a'}).minutes;
      S.settings.mf587Since={catchup:iso};
      const since=window.MediaFlowV583Goal.goal({categoryId:'a'}).minutes;
      const sinceText=V.windowText();
      S.settings.mf582System='balanced';S.settings.mf582BalanceWindow='since';S.settings.mf587Since={balanced:iso};
      const t=get('generateTask')([]);
      S.settings.mf582System='current';S.settings.mf587Since={current:iso};
      const cur=get('schedulerConsumptionSessions')().length;
      S.settings.mf587Since={};
      const curAll=get('schedulerConsumptionSessions')().length;
      S.settings.mf582System='balanced';S.settings.mf582BalanceWindow='since';
      const panel=V.panel();
      return {allTime,since,sinceText,task:t.categoryId,reasons:t.reasons,cur,curAll,panel};});
    assert.equal(r.allTime,4750,'all time: Anime is 4750 min behind Films');
    assert.equal(r.since,0,'from the date: Anime leads');
    assert.match(r.sinceText,/^since /);
    assert.equal(r.task,'d','balanced from the date: Films (50 min) is furthest behind');
    assert.ok(r.reasons.some(x=>/since /.test(x)));
    assert.equal(r.cur,3);assert.equal(r.curAll,4,'the current system counts from its date');
    assert.match(r.panel,/From a date/);
    console.log('PASS v587 every MediaFlow system counts from a start date');
  }finally{await app.close();}
})().catch(e=>{console.error(e);process.exit(1);});
