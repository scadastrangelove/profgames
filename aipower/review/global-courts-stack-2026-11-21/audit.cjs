// Read-only audit for the v0.60 research packet. Run: node audit.cjs
'use strict';
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib'), vm = require('node:vm');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../..');
const packet = JSON.parse(fs.readFileSync(path.join(__dirname, 'candidates.json')));
const baselineFile = name => require('node:child_process').execFileSync('git',['show','fecf41b:aipower/'+name],{cwd:root,maxBuffer:32*1024*1024,encoding:'utf8'});
const lenses = baselineFile('src/atlas-lenses.js');
const key = e => JSON.stringify([e.id,e.source,e.target,e.relation,e.arc_id||null]);
const group = (arr, f) => [...new Set(arr.map(f))].sort();
const report = {};
for (const lang of ['en','ru']) {
  const d = JSON.parse(baselineFile('ai_power_storygraph_'+lang+'.json'));
  const b = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root,'review/judicial-power-2026-11-17/baseline-'+lang+'.json.gz'))));
  assert.equal(d.meta.version,'0.60'); assert.equal(b.meta.version,'0.59');
  const c = vm.createContext({D:d,EV:d.events.filter(e=>!e.exclude_from_presentation),EDGES:d.edges,alist:x=>Array.isArray(x)?x:x==null?[]:[x]});
  vm.runInContext(lenses,c);
  const groups = {};
  for(const field of ['events','arcs','arcFamilies','claims','claimChecks','thesisNodes','counterarguments','gaps','edges','sourceIndex']){
    const signature = field==='edges'?key:field==='sourceIndex'?e=>e.url:e=>e.id;
    const old = group(b[field],signature), now = new Set(d[field].map(signature));
    groups[field] = {previous:old.length,now:now.size,lost:old.filter(x=>!now.has(x))};
    assert.deepEqual(groups[field].lost,[],field);
  }
  // Check the old memberships even when both their event and their arc still exist.
  const ids = new Map(d.events.map(e=>[e.id,e])), arcs = new Set(d.arcs.map(a=>a.id));
  const missingMemberships = b.events.flatMap(e=>(e.arcIds||[]).filter(a=>!ids.get(e.id)?.arcIds?.includes(a)).map(a=>[e.id,a]));
  assert.deepEqual(missingMemberships,[]);
  const views = {};
  for(const v of c.lensViews()){
    const all = c.lensAllEvents(v);
    views[v.id] = {all:all.length,explicitInternalEdges:c.lensExplicitEdges(all).length};
  }
  const courts = c.lensAllEvents(c.lensViews().find(v=>v.id==='courts'));
  const courtGeo = {};
  for(const e of courts) for(const g of e.jurisdictions) courtGeo[g]=(courtGeo[g]||0)+1;
  const glukhin='SIG_RUSSIA_2023_GLUKHIN_FACIAL_RECOGNITION';
  const urls = new Set(d.sourceIndex.map(s=>s.url.replace(/\/$/,'')));
  for(const r of packet.records){
    assert.ok(!ids.has(r.id),r.id); assert.ok(arcs.has(r.arc),r.arc); assert.ok(ids.has(r.compare_to),r.compare_to);
    for(const s of r.sources) assert.equal(new URL(s).protocol,'https:');
  }
  const sourceHits = Object.fromEntries(packet.records.map(r=>[r.id,r.sources.filter(s=>urls.has(s.replace(/\/$/,'')))]).filter(([,s])=>s.length));
  const cyber = c.EV.filter(e=>e.primary_domain_id && e.cyber_domain_ids?.length);
  report[lang] = {groups,missingMemberships,views,cyber:{all:cyber.length,core:cyber.filter(e=>e.editorial_priority===1).length},courtGeo,
    glukhinPresent:ids.has(glukhin),glukhinInCourts:courts.some(e=>e.id===glukhin),sameSourceURLs:sourceHits};
}
assert.deepEqual(report.en,report.ru);
assert.equal(new Set(packet.records.map(r=>r.id)).size,packet.records.length);
console.log(JSON.stringify(report.en,null,2));
