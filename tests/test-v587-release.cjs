/* v587 release contract. */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const version=Number(read('VERSION').trim());
assert(version>=587);
const s=read('src/js/components/438-v582-systems.js');
for(const x of ['function mf587Cutoff','mf587Since','From a date','App.mf587SetSince','schedulerConsumptionSessions=function'])assert(s.includes(x),'v587 has '+x);
assert(read('src/js/components/441-v583-system-goal.js').includes('mf587Since'));
assert(read('index.html').includes(`mediaflow-v${version}.bundle.js`));
if(version===587){const wf=read('.github/workflows/publish-v587.yml');assert(wf.includes('gh release create 587')&&wf.includes('legacy/v/587'));}
assert(read('docs/release-v587.md').startsWith('## MediaFlow v587 Stable'));
assert(read('.github/workflows/deploy-pages.yml').includes('"Build archive and release MediaFlow v587"'));
console.log('v587 release contract passed');
