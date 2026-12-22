/* v582, in the real app: switchable MediaFlow systems and categories that
 * count as one. */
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
        {id:'c',name:'Books',unit:'pages',target:30,weight:1,enabled:true,minutesPerUnit:2},
        {id:'d',name:'Films',unit:'movies',target:1,weight:1,enabled:true,minutesPerUnit:110}];
      S.settings.v186ControlCenter=undefined;
      S.settings.exactTitleRecommendations=false;
      const log=(cat,min,daysAgo)=>({id:'s'+Math.random(),categoryId:cat,minutes:min,actualAmount:1,timestamp:now-daysAgo*86400000});
      S.sessions=[log('a',300,1),log('b',20,2),log('c',100,3),log('d',150,4)];
      const gen=get('generateTask');
      S.settings.mf582System='balanced';S.settings.mf582BalancedMinutes=45;
      const t1=gen([]);
      // b is furthest behind (20 min): 45 min of 45-min episodes = 1.
      S.settings.mf582CategoryGroups=[{id:'g',name:'Screens',categoryIds:['b','d']}];
      const t2=gen([]); // b+d pooled = 170 → c (100) is now furthest behind
      S.settings.mf582System='linkedB';
      const t3=gen([]);
      S.settings.mf582System='linkedA';S.settings.mf582BalancedMinutes=60;
      const t4=gen([]);
      S.settings.mf582System='current';
      const picks=new Set();for(let i=0;i<200;i++)picks.add(gen([]).categoryId);
      S.settings.mf582System='linkedC';S.settings.mf582Blend=100;
      const t5=gen([]);
      // Category Classes: class X (a,c) vs single b, d. X has 400 min.
      S.settings.mf582CategoryGroups=[];S.settings.mf582System='balanced';
      S.settings.v480CategoryClasses={enabled:true,classes:[{id:'x',name:'X',categoryIds:['b','d'],enabled:true,weight:1}]};
      const t6=gen([]);
      // Catch up: a 2640 min (44 h), d 600, c 1800 → b, c, d catch up toward a.
      S.settings.v480CategoryClasses={enabled:false,classes:[]};S.settings.mf582System='catchup';S.settings.mf582CatchupMaxMinutes=120;
      S.sessions=[log('a',2640,40),log('c',1800,50),log('d',600,60)];
      const seen=new Set();let lead=0,t7;for(let i=0;i<200;i++){const t=gen([]);seen.add(t.categoryId);if(t.categoryId==='a')lead++;if(t.categoryId==='b')t7=t;}
      return {seen:[...seen].sort(),lead,t7,t1,t2,t3,t4,t5,t6,picks:[...picks].sort(),panel:window.MediaFlowV582Systems.panel()};});
    assert.equal(r.t1.categoryId,'b');assert.equal(r.t1.low,1);assert.equal(r.t1.high,1);
    assert.ok(r.t1.reasons.some(x=>/Strictly balanced/.test(x)));
    assert.equal(r.t2.categoryId,'c','a group counts its pooled minutes');assert.equal(r.t2.low,23);
    assert.equal(r.t3.categoryId,'c','linked B: balanced picks');
    assert.ok(r.t3.low!==23||r.t3.high!==23,'linked B keeps current amounts');
    assert.equal(r.t4.low,r.t4.high,'linked A uses the duration goal');
    assert.ok(!r.picks.includes('d')||!r.picks.includes('b')||r.picks.length<=4);
    assert.ok(r.picks.every(x=>['a','b','c','d'].includes(x)));
    assert.equal(r.t5.categoryId,'c','a 100% blend is strictly balanced');
    assert.equal(r.t6.categoryId,'c','class first: b+d class has 170 min vs a 300, c 100');
    assert.deepEqual(r.seen,['b','c','d'],'catch up: every category behind can come, never the leader');
    assert.equal(r.lead,0);
    assert.equal(r.t7.low,3,'120 min of 45-min episodes toward the 44 h gap');
    assert.ok(r.t7.reasons.some(x=>/Catching up: 44 h/.test(x)));
    assert.match(r.panel,/Count as one/);
    console.log('PASS v582 MediaFlow systems and categories that count as one');
  }finally{await app.close();}
})().catch(e=>{console.error(e);process.exit(1);});
