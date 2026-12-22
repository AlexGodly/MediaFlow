/* v582 release contract. */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const version=Number(read('VERSION').trim());
assert(version>=582);
assert(JSON.parse(read('src/css-order.json')).some(r=>r.path==='assets/css/309-v582-release.css'));
const order=JSON.stringify(JSON.parse(read('src/js/runtime-order.json')));
for(const f of ['435-v582-collection-turns.js','436-v582-title-runtime.js','437-v582-remember-collapsed.js','438-v582-systems.js','439-v582-progress-bars.js','440-v582-title-log.js'])
  assert(order.includes(f),'runtime order has '+f);
const sys=read('src/js/components/438-v582-systems.js');
for(const s of ["'balanced'","'linkedA'","'linkedB'","'linkedC'","'catchup'",'mf582CategoryGroups','App.mf582AddGroup'])assert(sys.includes(s),'v582 systems has '+s);
assert(read('src/js/components/435-v582-collection-turns.js').includes('keeps its turn'));
assert(read('src/js/components/440-v582-title-log.js').includes('App.submitBatchLog'));
assert(read('index.html').includes(`mediaflow-v${version}.bundle.js`));
if(version===582){const wf=read('.github/workflows/publish-v582.yml');assert(wf.includes('gh release create 582')&&wf.includes('legacy/v/582'));}
assert(read('docs/release-v582.md').startsWith('## MediaFlow v582 Stable'));
assert(read('.github/workflows/deploy-pages.yml').includes('"Build archive and release MediaFlow v582"'));
console.log('v582 release contract passed');
