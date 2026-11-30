'use strict';
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const {execFileSync}=require('node:child_process'), test=require('node:test'), assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'), packet=require('../review/global-courts-stack-2026-11-21/candidates.json');
for(const lang of ['en','ru']){
 const name='ai_power_storygraph_'+lang+'.json',d=require(path.join(root,name));
 const b=JSON.parse(execFileSync('git',['show','fecf41b:aipower/'+name],{cwd:root,maxBuffer:32*1024*1024}));
 const a=d.migrationAudit.v061_global_courts,lookup=new Map(d.events.map(e=>[e.id,e]));
 const c=vm.createContext({D:d,EV:d.events.filter(e=>!e.exclude_from_presentation),EDGES:d.edges,alist:x=>Array.isArray(x)?x:x==null?[]:[x]});
 vm.runInContext(fs.readFileSync(path.join(root,'src/atlas-lenses.js'),'utf8'),c);
 test(lang+' prior evidence, dates, edges, source IDs and route membership preserved',()=>{
  for(const old of b.events){
   const e=lookup.get(old.id);assert.equal(e.date,old.date);assert.equal(e.story_primary_arc_id,old.story_primary_arc_id);
   assert.deepEqual(e.story_secondary_arc_ids,old.story_secondary_arc_ids);
   for(const id of old.arcIds||[])assert.ok(e.arcIds.includes(id));
  }
  assert.deepEqual(d.edges.slice(0,b.edges.length),b.edges);
  assert.deepEqual(d.claims,b.claims);
  const annotations=new Set(d.migrationAudit.v063_structural_evidence.added_edge_ids);
  const additions=d.edges.filter(e=>annotations.has(e.id));
  assert.deepEqual(d.claimChecks.map(c=>c.id),b.claimChecks.map(c=>c.id));
  for(const old of b.claimChecks){
   const current=d.claimChecks.find(x=>x.id===old.id);
   const links=additions.filter(e=>e.source===old.id||e.target===old.id);
   assert.deepEqual(current,{...old,edgeIds:[...old.edgeIds,...links.map(e=>e.id)],
    relationTypes:[...new Set([...old.relationTypes,...links.map(e=>e.relation)])]});
  }
  const urls=new Map(d.sourceIndex.map(s=>[s.url,s.id]));for(const s of b.sourceIndex)assert.equal(urls.get(s.url),s.id);
  const signatures=d.edges.map(e=>JSON.stringify([e.source,e.target,e.relation,e.arc_id]));
  for(const e of d.edges.slice(b.edges.length))assert.equal(signatures.filter(k=>k===JSON.stringify([e.source,e.target,e.relation,e.arc_id])).length,1);
 });
 test(lang+' every candidate visible in its reviewed slices and every citation linked back',()=>{
  for(const r of packet.records){
   const e=lookup.get(a.candidate_to_event_id[r.id]);assert.ok(e,r.id);
   for(const lens of r.lenses){
    if(lens==='cyber')assert.ok(e.primary_domain_id,r.id);
    else assert.ok(c.lensTracks(e,c.lensViews().find(v=>v.id===lens)).length,r.id+' / '+lens);
   }
   for(const url of r.sources){
    assert.ok(e.sources.some(s=>s.url===url));assert.ok(d.sourceIndex.find(s=>s.url===url).used_by.some(u=>u.id===e.id));
   }
  }
 });
 test(lang+' existing incident updated once; research result and finance not causally linked',()=>{
  const m=lookup.get(a.candidate_to_event_id.AU_RAPID_REVIEW_MEDICARE);
  assert.equal(m.id,'SIG_2026_OPENAI_AU_MEDICARE_STATISTICS_UNAUTHORIZED_ACCESS');assert.equal(m.date,'2026-06-18');
  assert.equal(m.current_state.observed_at,'2026-11-20');assert.ok(m.current_state['summary_'+lang]);
  const priorIds=new Set(b.events.map(e=>e.id));
  assert.equal(new Set(Object.values(a.candidate_to_event_id).filter(id=>!priorIds.has(id)&&lookup.has(id))).size,14);assert.equal(d.events.filter(e=>e.sources?.some(s=>s.url===m.current_state.source_urls[1])).length,1);
  const {RH_ALPOGE_CLAUDE_RELEASE:x,RH_LEAN_MATHLIB_VERIFICATION:y,ANTHROPIC_IPO_CLOSE:z}=a.candidate_to_event_id;
  assert.ok(d.edges.some(e=>e.source===x&&e.target===y));assert.ok(!d.edges.some(e=>[x,y].includes(e.source)&&e.target===z||[x,y].includes(e.target)&&e.source===z));
 });
 test(lang+' legal outcomes, institutions and regulated objects remain distinct',()=>{
  const court=c.lensViews().find(v=>v.id==='courts');c.lensState.period='all';
  for(const [country,count] of Object.entries({China:4,India:2,Russia:2,ECtHR:1,EU:1,US:11,Germany:1,UK:1})){
    c.lensState.geo=country;assert.equal(c.lensFiltered(court,false).length,count,country);
  }
  const guidance=lookup.get(a.candidate_to_event_id.CN_SPC_AI_DISPUTES_GUIDANCE);
  assert.equal(guidance.artifact_kind,'guidance');assert.deepEqual(guidance.legal_topics,['guidance']);
  const rec=a.reclassified_event_ids.map(id=>lookup.get(id));assert.equal(rec.length,9);
  assert.deepEqual(rec.filter(e=>e.stack_layers.includes('model_weights')).map(e=>e.id).sort(),['SIG_2025_GEMA_OPENAI_MEMORIZATION_JUDGMENT','SIG_2025_GETTY_STABILITY_MODEL_COPY_LIMIT']);
  for(const e of rec)assert.deepEqual(e.stack_layer,e.stack_layers);
 });
}
