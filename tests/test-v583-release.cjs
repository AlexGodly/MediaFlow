/* v583 release contract. */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const version=Number(read('VERSION').trim());
assert(version>=583);
assert(JSON.parse(read('src/css-order.json')).some(r=>r.path==='assets/css/310-v583-release.css'));
assert(JSON.stringify(JSON.parse(read('src/js/runtime-order.json'))).includes('441-v583-system-goal.js'));
const g=read('src/js/components/441-v583-system-goal.js');
for(const s of ["'system'",'To catch up','To even out','mf397ReadState','mf565FloatingRowsHtml'])assert(g.includes(s),'v583 has '+s);
assert(read('index.html').includes(`mediaflow-v${version}.bundle.js`));
if(version===583){const wf=read('.github/workflows/publish-v583.yml');assert(wf.includes('gh release create 583')&&wf.includes('legacy/v/583'));}
assert(read('docs/release-v583.md').startsWith('## MediaFlow v583 Stable'));
assert(read('.github/workflows/deploy-pages.yml').includes('"Build archive and release MediaFlow v583"'));
console.log('v583 release contract passed');
