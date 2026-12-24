/* v585 release contract. */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const version=Number(read('VERSION').trim());
assert(version>=585);
const js=read('src/js/components/440-v582-title-log.js');
assert(js.includes(".v181-title-details-body"),'the Log panel goes inside the scrolling details');
assert(js.includes('mf585-tl-number')&&js.includes('v225ButtonIconName'));
assert(read('assets/css/309-v582-release.css').includes('.mf585-tl-number'));
assert(read('index.html').includes(`mediaflow-v${version}.bundle.js`));
if(version===585){const wf=read('.github/workflows/publish-v585.yml');assert(wf.includes('gh release create 585')&&wf.includes('legacy/v/585'));}
assert(read('docs/release-v585.md').startsWith('## MediaFlow v585 Stable'));
assert(read('.github/workflows/deploy-pages.yml').includes('"Build archive and release MediaFlow v585"'));
console.log('v585 release contract passed');
