/* v586 release contract. */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const version=Number(read('VERSION').trim());
assert(version>=586);
const g=read('src/js/components/441-v583-system-goal.js');
for(const s of ['function mf586Live','mf586DraftByCategory','persistSettings=function','JSON.stringify(S.categories||[])'])assert(g.includes(s),'v586 has '+s);
assert(read('src/js/components/438-v582-systems.js').includes("mf397Update==='function'"));
assert(read('index.html').includes(`mediaflow-v${version}.bundle.js`));
if(version===586){const wf=read('.github/workflows/publish-v586.yml');assert(wf.includes('gh release create 586')&&wf.includes('legacy/v/586'));}
assert(read('docs/release-v586.md').startsWith('## MediaFlow v586 Stable'));
assert(read('.github/workflows/deploy-pages.yml').includes('"Build archive and release MediaFlow v586"'));
console.log('v586 release contract passed');
