/* v584 release contract. */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const version=Number(read('VERSION').trim());
assert(version>=584);
assert(read('src/js/components/438-v582-systems.js').includes("toLocaleString('en-US')+' h'"));
assert(read('src/js/components/441-v583-system-goal.js').includes('mf584-sys-tier'));
assert(read('assets/css/310-v583-release.css').includes('.mf584-sys-tier'));
assert(read('index.html').includes(`mediaflow-v${version}.bundle.js`));
if(version===584){const wf=read('.github/workflows/publish-v584.yml');assert(wf.includes('gh release create 584')&&wf.includes('legacy/v/584'));}
assert(read('docs/release-v584.md').startsWith('## MediaFlow v584 Stable'));
assert(read('.github/workflows/deploy-pages.yml').includes('"Build archive and release MediaFlow v584"'));
console.log('v584 release contract passed');
