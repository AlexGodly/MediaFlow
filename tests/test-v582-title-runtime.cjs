/* v582, in the real app: Edit title saves a runtime without its own unit, and
 * Logging (Quick and Advanced) and Batch Log use it for the minutes. */
'use strict';
const assert=require('node:assert/strict');
const {openApp,generate}=require('./harness/app.cjs');
(async()=>{
  const app=await openApp({state:generate({titles:20})});const p=app.page;
  try{
    await p.waitForTimeout(700);
    const id=await p.evaluate(()=>{const S=__MF.S();const item=S.library.find(i=>i.status!=='completed'&&i.status!=='dropped');
      delete item.mf565Unit;delete item.mf565SecondsPerUnit;item.status='active';App.openLibraryModal(item.id);return item.id;});
    await p.waitForTimeout(300);
    await p.evaluate(()=>{const root=document.querySelector('[data-mf565-editor]');const h=root.querySelectorAll('[data-mf565-hms]');
      h[0].value='0';h[1].value='12';h[2].value='0';root.querySelector('#mf565-unit').value='';});
    await p.evaluate(id=>App.saveLibraryModal(id),id);await p.waitForTimeout(500);
    const r=await p.evaluate(id=>{const S=__MF.S(),get=__MF.get;const item=S.library.find(i=>i.id===id);
      const saved=[item.mf565Unit||'',item.mf565SecondsPerUnit];
      App.startSession?.();S.currentTask=get('generateTask')();App.openLogForm();S.logging=true;S.logDraft.v369Interface='quick';S.logDraft.v179Mode='amount';
      App.v378QuickAdd(id);S.logDraft.entries[0].qty=3;get('v179SyncSingleFromEntries')();
      const quick=S.logDraft.minutes;
      const adv=get('v369DefaultSeconds')(item);
      S.batchDraft={rows:[{libraryId:id,qty:3,minutes:0}],note:'',date:'',v179Mode:'progress'};
      const batch=get('mf569Minutes')(item,get('getCategory')(item.categoryId),3);
      const factor=get('mf565UnitFactor')(item,get('getCategory')(item.categoryId));
      return {saved,quick,adv,batch,factor};},id);
    assert.deepEqual(r.saved,['',720],'runtime saved without a unit');
    assert.equal(r.quick,36,'Quick logging: 3 × 12 min');
    assert.equal(r.adv,720,'Advanced units default to 12 min');
    assert.equal(r.batch,36);
    assert.equal(r.factor,1,'no own unit: amounts still count 1 for 1');
    // Unit only (no runtime): saved too (v565 wrote into a dropped copy before).
    await p.evaluate(id=>{const S=__MF.S();const it=S.library.find(i=>i.id===id);delete it.mf565SecondsPerUnit;App.openLibraryModal(id);},id);
    await p.waitForTimeout(300);
    await p.evaluate(()=>{const root=document.querySelector('[data-mf565-editor]');root.querySelectorAll('[data-mf565-hms]').forEach(x=>x.value='');root.querySelector('#mf565-unit').value='chapters';});
    await p.evaluate(id=>App.saveLibraryModal(id),id);await p.waitForTimeout(500);
    const u=await p.evaluate(id=>{const it=__MF.S().library.find(i=>i.id===id);return [it.mf565Unit,it.mf565SecondsPerUnit||0];},id);
    assert.deepEqual(u,['chapters',0],'unit saved alone');
    console.log('PASS v582 runtime without a unit: saved and used for logging minutes');
  }finally{await app.close();}
})().catch(e=>{console.error(e);process.exit(1);});
