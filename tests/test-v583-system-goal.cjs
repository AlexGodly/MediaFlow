/* v583, in the real app: the MediaFlow system's own goal (to catch up / to
 * even out), task progress finishing at it, and the live system bar. */
'use strict';
const assert=require('node:assert/strict');
const {openApp,generate}=require('./harness/app.cjs');
(async()=>{
  const app=await openApp({state:generate({titles:20})});const p=app.page;
  try{
    await p.waitForTimeout(700);
    const r=await p.evaluate(()=>{const S=__MF.S(),get=__MF.get;
      const now=Date.now();
      S.categories=[
        {id:'a',name:'Anime',unit:'episodes',target:3,weight:1,enabled:true,minutesPerUnit:24},
        {id:'b',name:'Shows',unit:'episodes',target:2,weight:1,enabled:true,minutesPerUnit:45},
        {id:'d',name:'Films',unit:'movies',target:1,weight:1,enabled:true,minutesPerUnit:110}];
      S.settings.v186ControlCenter=undefined;S.settings.exactTitleRecommendations=false;
      const log=(cat,min,daysAgo)=>({id:'s'+cat+min,categoryId:cat,minutes:min,actualAmount:1,timestamp:now-daysAgo*86400000});
      S.sessions=[log('a',2640,40),log('b',1800,50),log('d',600,60)];
      S.settings.mf582System='catchup';S.settings.mf582CatchupMaxMinutes=120;
      const G=window.MediaFlowV583Goal;
      const film=G.goal({categoryId:'d'}),show=G.goal({categoryId:'b'}),lead=G.goal({categoryId:'a'});
      S.settings.mf582System='balanced';S.settings.mf582BalanceWindow='all';
      const even=G.goal({categoryId:'d'});
      S.settings.mf582System='current';
      const none=G.goal({categoryId:'d'});
      S.settings.mf582System='catchup';
      const t=get('generateTask')([]);
      const bar=G.bar(film);
      // v586: the open log counts for every category — the leader raises the bar.
      S.library.push({id:'lf',title:'LF',categoryId:'d',status:'active',progress:0,total:5},{id:'la',title:'LA',categoryId:'a',status:'active',progress:0,total:50});
      S.logging=true;S.logDraft={v369Interface:'quick',entries:[{libraryId:'lf',qty:1,minutes:110},{libraryId:'la',qty:5,minutes:120}]};
      const live=G.live(film);
      S.logging=false;S.logDraft=null;
      return {live,film,show,lead,even,none,reasons:t.reasons,goal:t.mf583Goal,bar};});
    assert.equal(r.film.kind,'catchup');assert.equal(r.film.minutes,2040);assert.equal(r.film.units,19,'2040 min of 110-min films');
    assert.equal(r.show.units,19,'840 min of 45-min episodes');
    assert.equal(r.lead.minutes,0,'the leader has nothing to catch up');
    assert.equal(r.even.kind,'even');assert.equal(Math.round(r.even.minutes),1080,'to reach the average (1680)');
    assert.equal(r.none,null,'the current system has no extra tier');
    assert.ok(r.goal&&r.goal.units>0);assert.ok(r.reasons.some(x=>/^To catch up: /.test(x)));
    assert.deepEqual([r.live.have,r.live.target,r.live.own],[710,2760,110],'live: Films +110, the leader +120');
    assert.match(r.bar,/CATCH UP 19 movies/);
    assert.match(r.bar,/Catching up Films · <b>34 h left<\/b> · 22%/);
    console.log('PASS v583 the MediaFlow system goal');
  }finally{await app.close();}
})().catch(e=>{console.error(e);process.exit(1);});
