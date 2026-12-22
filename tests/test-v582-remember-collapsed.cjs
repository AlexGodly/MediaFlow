/* v582, in the real app: Logging remembers collapsed titles after reopening. */
'use strict';
const assert=require('node:assert/strict');
const {openApp,generate}=require('./harness/app.cjs');
(async()=>{
  const app=await openApp({state:generate({titles:20})});const p=app.page;
  try{
    await p.waitForTimeout(700);
    const r=await p.evaluate(()=>{const S=__MF.S(),get=__MF.get;
      const items=S.library.filter(i=>i.status!=='completed'&&i.status!=='dropped').slice(0,2);
      App.startSession?.();S.currentTask=get('generateTask')();App.openLogForm();S.logging=true;S.logDraft.v369Interface='quick';
      App.v378QuickAdd(items[0].id);App.v378QuickAdd(items[1].id);get('render')();
      App.v379ToggleQuickTitle(0);
      const map=JSON.parse(JSON.stringify(S.settings.mf582CollapsedLogs||{}));
      // Reopen: the draft lost its flags (new device / fresh draft).
      for(const e of S.logDraft.entries){delete e.v379QuickCollapsed;delete e.v369Collapsed;}
      get('render')();
      const after=S.logDraft.entries.map(e=>[!!e.v379QuickCollapsed,!!e.v369Collapsed]);
      App.v379ToggleQuickTitle(0);
      return {map,after,cleared:!!(S.settings.mf582CollapsedLogs||{})[items[0].id],id:items[0].id};});
    assert.deepEqual(Object.keys(r.map),[r.id]);
    assert.deepEqual(r.after,[[true,true],[false,false]],'collapsed again after reopening');
    assert.equal(r.cleared,false,'expanding forgets it');
    console.log('PASS v582 Logging remembers collapsed titles');
  }finally{await app.close();}
})().catch(e=>{console.error(e);process.exit(1);});
