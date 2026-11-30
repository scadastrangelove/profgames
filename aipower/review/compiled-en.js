var ATLAS_RU=false;

var D = JSON.parse(document.getElementById('DATA').textContent);
var EV = D.events || [], ARCS = D.arcs || [], FAMILIES = D.arcFamilies || [], EDGES = D.edges || [], CLAIMS = D.claims || [], CHECKS = D.claimChecks || [], THESIS = D.thesisNodes || [], COUNTERS = D.counterarguments || [], GAPS = D.gaps || [], SOURCES = D.sourceIndex || [], SOURCE_GROUPS = D.sourceGroups || [];
var CYBER_FRAMEWORK = D.cyberFramework || {};
var byEvent = Object.fromEntries(EV.map(function(x){ return [x.id,x]; }));
var byArc = Object.fromEntries(ARCS.map(function(x){ return [x.id,x]; }));
var byFamily = Object.fromEntries(FAMILIES.map(function(x){ return [x.id,x]; }));
var byEdge = Object.fromEntries(EDGES.map(function(x){ return [x.id,x]; }));
var byClaim = Object.fromEntries(CLAIMS.map(function(x){ return [x.id,x]; }));
var byCheck = Object.fromEntries(CHECKS.map(function(x){ return [x.id,x]; }));
var byThesis = Object.fromEntries(THESIS.map(function(x){ return [x.id,x]; }));
var byCounter = Object.fromEntries(COUNTERS.map(function(x){ return [x.id,x]; }));
var byGap = Object.fromEntries(GAPS.map(function(x){ return [x.id,x]; }));
var palette = ['#365f9d','#107052','#a66f13','#6b4aa2','#a1412b','#24727a','#a34869','#46535f','#2f7161','#8b5f20','#5164a3','#8d4f75','#5c6974'];
var relationColors = {supports:'#107052',supports_with_scope:'#24727a',supports_but_limits:'#a66f13',supports_counterargument:'#6b4aa2',challenges:'#a1412b',challenges_overclaim:'#a1412b',walks_back:'#a66f13',updates:'#365f9d',sets_up:'#46535f',develops_into:'#365f9d',escalates:'#a34869',countermove:'#6b4aa2',routes_around:'#24727a',mitigates:'#107052',limits:'#a66f13',qualifies:'#a66f13',refines:'#365f9d',parallel:'#46535f',generalizes:'#365f9d',institutionalizes:'#107052',reframes:'#6b4aa2',supports_arc:'#107052',key_node:'#46535f',part_of_arc:'#747c85',weakens:'#a66f13'};
var graphState = { showAuto:false, scope:'core', preset:'', family:'', arc:'', relation:'' };
var factState = { q:'', jurisdiction:'', actor:'', family:'', layer:'', year:'', arc:'', status:'', confidence:'', region:'', location:'', institution:'', geoContext:'', geoScope:'', actorType:'', actorJurisdiction:'', source:'' };
var cyberState = { mode:'core', role:'', jurisdiction:'', principalOnly:false, showLinks:true };
var cyberRenderedEvents = [];
var cyberThreadArcIds = ['ARC_CYBER_CLAIM_TO_CAVEAT','ARC_AI_CYBER_RESILIENCE_ASSURANCE_STACK','ARC_COGSEC_LAB_TO_WILD_TO_STATE','ARC_QUIET_ACCESS_CONTROL','ARC_FINANCE_GOVERNED_SHUTDOWN','ARC_RUSSIA_SELECTIVE_SOVEREIGNTY'];
var detailHistory = [];
var currentDetail = null;
function esc(v){ return String(v == null ? '' : v).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
function arr(v){ return Array.isArray(v) ? v : (v ? [v] : []); }
function uniq(v){ return Array.from(new Set((v || []).filter(Boolean))); }
function trunc(v,n){ var s=String(v||''); return s.length>n?s.slice(0,n-1)+'...':s; }
function tag(v){ return v ? '<span class="tag">'+esc(v)+'</span>' : ''; }
function tags(v){ return arr(v).filter(Boolean).slice(0,5).map(tag).join(''); }
function statusLabel(v){ return ({verified:'Verified',verified_adopted_future_application:'Adopted; future application',verified_as_announcement:'Verified as an announcement',verified_as_reported:'Verified as reported',verified_as_reported_indictment_allegation:'Verified as an indictment allegation',verified_as_reported_not_primary_order:'Verified as reported; primary order unavailable',verified_as_reported_with_redacted_forensics:'Verified from redacted forensics',verified_as_speech_not_as_fact:'Speech verified; underlying claim unverified',verified_controlled_evaluation:'Verified controlled evaluation',verified_current_rule:'Verified current rule',verified_malicious_registry_artifacts_no_victim_prevalence:'Malicious artifacts verified; victim prevalence unknown',verified_preprint:'Verified as a preprint',verified_announcement_implementation_pending:'Announcement verified; implementation pending',verified_announcement_details_pending:'Announcement verified; details and capability pending',verified_mou_not_deployment:'MOU verified; deployment not established',verified_policy_decision_technical_detail_reported:'Policy decision verified; technical detail partly reported',reported_findings_independent_validation_pending:'Project findings reported; independent validation pending',verified_first_party_disclosure_independent_forensics_pending:'First-party victim disclosure verified; independent forensics pending',verified_first_party_operational_account:'First-party operational account verified; detailed logs unavailable',verified_preview_license_pending:'Technical report and preview verified; license pending',proposal_not_enacted:'Proposal; not enacted',verified_vendor_announcement:'Verified vendor announcement',verified_report_with_older_data_vintage:'Report verified; older data vintage',verified_public_exposure_not_compromise:'Public exposure; not compromise',verified_program_not_outcome:'Program verified; outcome not claimed',partially_verified:'Partially verified',partially_verified_contested:'Partially verified; contested',partially_verified_compliance_contested:'Partially verified; compliance contested',partially_verified_material_update:'Partially verified; materially updated',controlled_real_world_and_internal_red_team_no_wild_campaign:'Controlled and internal red team; no wild campaign',controlled_real_world_validation_no_wild_campaign:'Controlled validation; no wild campaign',reproducible_poc_no_wild_exploitation:'Reproducible PoC; no wild exploitation',lab_verified_no_wild_exploitation:'Lab verified; no wild exploitation',reproducible_self_authored_preprint_synthetic:'Self-authored reproducible preprint; synthetic',advertisement_verified_implementation_unverified:'Advertisement verified; implementation unverified',reported_unconfirmed:'Reported; unconfirmed',disputed_capability_claim:'Disputed capability claim',disputed_specific_claim_valid_general_mechanism:'Specific claim disputed; general mechanism valid'})[v] || String(v||'').replace(/_/g,' '); }
function statusShort(v){ if(v==='proposal_not_enacted') return 'Proposal'; if(v==='verified_announcement_implementation_pending'||v==='verified_announcement_details_pending') return 'Announcement'; if(v==='verified_mou_not_deployment') return 'MOU'; if(v==='verified_preview_license_pending') return 'Preview'; if(v==='verified_public_exposure_not_compromise') return 'Exposure'; if(v==='verified_report_with_older_data_vintage') return 'Report'; if(v==='reported_findings_independent_validation_pending') return 'Reported'; if(String(v).indexOf('verified')===0) return 'Verified'; if(String(v).indexOf('partially_verified')===0) return 'Partial'; if(String(v).indexOf('controlled_')===0) return 'Controlled'; if(v==='reproducible_poc_no_wild_exploitation') return 'PoC'; if(v==='lab_verified_no_wild_exploitation') return 'Lab'; if(v==='reproducible_self_authored_preprint_synthetic') return 'Self-authored'; if(v==='advertisement_verified_implementation_unverified') return 'Advertisement'; if(String(v).indexOf('disputed')===0) return 'Disputed'; if(v==='reported_unconfirmed') return 'Reported'; return String(v||'').replace(/_/g,' '); }
function dateBasisLabel(v){ return ({public_disclosure_date:'public disclosure date',public_disclosure_date_incident_date_not_disclosed:'public disclosure date; incident date not disclosed',public_beta_start_date:'public beta start',final_model_and_model_card_release_date:'final model/model-card release',product_launch_date:'product launch',license_announcement_date:'license announcement',law_enactment_date:'law enactment',official_report_release_date:'official report release',final_rule_effective_date:'final rule effective date',commission_proposal_publication_date:'Commission proposal publication',commission_action_plan_publication_date:'Commission action-plan publication',framework_contract_award_month:'framework-contract award month',european_parliament_report_adoption_date:'European Parliament report adoption',vendor_general_availability_announcement_date:'vendor general-availability announcement',commission_program_status_update_date:'Commission program-status update',qualification_framework_release_date:'qualification framework release',alliance_strategy_publication_date:'alliance strategy publication',preprint_publication_date:'preprint publication',internet_measurement_snapshot_date:'internet-measurement snapshot',security_vendor_report_publication_date:'security-vendor report publication',program_announcement_date:'program announcement',law_adoption_and_promulgation_date:'law adoption and promulgation',technical_preview_launch_date:'technical preview launch',service_announcement_date:'service announcement',waitlist_removal_date:'waitlist removal',agency_complaint_date:'agency complaint filing',public_event_date:'public event date',intergovernmental_agreement_signing_date:'intergovernmental agreement signing',head_of_state_speech_and_pledge_date:'head-of-state speech and pledge',model_preview_announcement_date:'model preview announcement',ministerial_policy_briefing_date:'ministerial policy briefing',government_mou_announcement_date:'government MOU announcement',phase_one_evaluation_announcement_date:'phase-one evaluation announcement',mou_signing_date:'MOU signing',first_results_announcement_date:'first-results announcement'})[v] || String(v||'').replace(/_/g,' '); }
function dateStatusLabel(v){ if(String(v).indexOf('scheduled_as_of_')===0) return 'scheduled as of '+String(v).replace('scheduled_as_of_',''); return String(v||'').replace(/_/g,' '); }
function moneyStatusLabel(v){ return ({contract_ceiling:'framework contract ceiling','binding_commitment; transaction_subject_to_closing':'financing commitment; transaction not yet closed'})[v] || String(v||'').replace(/_/g,' '); }
function evidenceContextLabel(v){ return ({community_registries:'Community registries',controlled_real_world_targets:'Controlled real-world targets',laboratory:'Laboratory','nine-country sample':'Nine-country sample',public_registries:'Public registries',synthetic_evaluation:'Synthetic evaluation',underground_market:'Underground market',undisclosed_red_team_client:'Undisclosed red-team client',undisclosed_victim:'Undisclosed victim',undisclosed_victims:'Undisclosed victims'})[v] || String(v||'').replace(/_/g,' '); }
function confidenceLabel(v){ return v==='D_for_capability_claim_B_for_speech_event' ? 'D for capability claim / B for speech event' : String(v||'').replace(/_/g,' '); }
function host(url){ try { return new URL(url).hostname.replace(/^www\./,''); } catch(e) { return url || ''; } }
function arcTitle(a){ a = typeof a === 'string' ? byArc[a] : a; return (a && (a.title_en || a.title || a.id)) || ''; }
function familyTitle(f){ f = typeof f === 'string' ? byFamily[f] : f; return (f && (f.label_en || f.label || f.id)) || ''; }
function actorTypeLabel(v){ return (D.actorTypeLabels && D.actorTypeLabels[v] && (D.actorTypeLabels[v].label_en || D.actorTypeLabels[v].label)) || String(v||'').replace(/_/g,' '); }
function thesisLabel(t){ t = typeof t === 'string' ? byThesis[t] : t; return (t && (t.label_en || t.label || t.id)) || ''; }
function thesisSummary(t){ t = typeof t === 'string' ? byThesis[t] : t; return (t && (t.summary_en || t.summary || '')) || ''; }
function laneLabel(id){ var lane = (D.visualLanes || []).find(function(x){ return x.id === id; }); return (lane && (lane.label_en || lane.label)) || id; }
function laneNote(id){ var lane = (D.visualLanes || []).find(function(x){ return x.id === id; }); return (lane && (lane.notes_en || lane.notes)) || ''; }
function relationColor(r){ return relationColors[r] || '#46535f'; }
function arcColor(id){ var i=ARCS.findIndex(function(a){return a.id===id;}); return palette[((i%palette.length)+palette.length)%palette.length]; }
function edgeArcId(e){ if(byArc[e.arc_id]) return e.arc_id; if(byArc[e.source]) return e.source; if(byArc[e.target]) return e.target; return ''; }
function edgeArcColor(e){ var id=edgeArcId(e); return id ? arcColor(id) : relationColor(e.relation); }
function edgeTitle(e){ return [arcTitle(edgeArcId(e)), String(e.relation||'').replace(/_/g,' '), e.summary_en||e.summary||e.summary_ru].filter(Boolean).join(' · '); }
function defaultEdge(e){ return !e.is_auto && e.style !== 'thin' && !String(e.id).startsWith('AUTO_'); }
function graphEdges(){
  var preset=(D.recipes||[]).find(function(item){return item.id===graphState.preset;});
  var allowedArcs=preset&&preset.recommended_arc_ids?preset.recommended_arc_ids:null;
  var allowedRelations=preset&&preset.recommended_relations?preset.recommended_relations:null;
  var filters=(preset&&preset.recommended_filters)||{};
  var allowedStyles=filters.edge_styles||null, hiddenArcs=filters.hide_arc_ids||[], minStrength=filters.min_strength?strengthRank(filters.min_strength):0;
  return EDGES.filter(function(e){
    if(!graphState.showAuto && !defaultEdge(e)) return false;
    if(!graphState.preset && !graphState.family && !graphState.arc && byArc[e.arc_id] && byArc[e.arc_id].arc_kind==='phase') return false;
    if(graphState.family && e.arc_family_id!==graphState.family) return false;
    if(graphState.arc && e.arc_id!==graphState.arc) return false;
    if(graphState.relation && e.relation!==graphState.relation) return false;
    if(allowedArcs && allowedArcs.indexOf(e.arc_id)===-1) return false;
    if(allowedRelations && allowedRelations.indexOf(e.relation)===-1) return false;
    if(allowedStyles && allowedStyles.indexOf(e.style)===-1) return false;
    if(hiddenArcs.indexOf(e.arc_id)!==-1) return false;
    if(minStrength && strengthRank(e.strength)<minStrength) return false;
    return true;
  });
}
function graphArcs(){
  var preset=(D.recipes||[]).find(function(item){return item.id===graphState.preset;});
  var allowedArcs=preset&&preset.recommended_arc_ids?preset.recommended_arc_ids:null;
  var hiddenArcs=(preset&&preset.recommended_filters&&preset.recommended_filters.hide_arc_ids)||[];
  return ARCS.filter(function(a){
    if(!graphState.preset && !graphState.family && !graphState.arc && a.arc_kind==='phase') return false;
    if(graphState.family && a.family_id!==graphState.family) return false;
    if(graphState.arc && a.id!==graphState.arc) return false;
    if(allowedArcs && allowedArcs.indexOf(a.id)===-1) return false;
    if(hiddenArcs.indexOf(a.id)!==-1) return false;
    return true;
  });
}
function factsForArc(arc){
  var ids=new Set(arr(arc.key_nodes).filter(function(id){return Boolean(byEvent[id]);}));
  EDGES.forEach(function(e){
    if(e.arc_id!==arc.id) return;
    if(byEvent[e.source]) ids.add(e.source);
    if(byEvent[e.target]) ids.add(e.target);
  });
  return Array.from(new Set(Array.from(ids).filter(function(id){return !arr(arc.context_nodes).includes(id);}).map(canonicalEventId))).map(function(id){return byEvent[id];}).sort(function(a,b){return String(a.date||'').localeCompare(String(b.date||''))||a.id.localeCompare(b.id);});
}
function storyBounds(){
  var years=arr(D.summary.years).map(Number).filter(Number.isFinite);
  if(!years.length) years=EV.map(function(e){return Number(String(e.date||'').slice(0,4));}).filter(Number.isFinite);
  return {min:Math.min.apply(null,years),max:Math.max.apply(null,years)};
}
function storyDateX(date,minYear,maxYear,startX,endX){
  var value=String(date||''),year=Number(value.slice(0,4))||minYear,month=Number(value.slice(5,7))||1,day=Number(value.slice(8,10))||1;
  var start=Date.UTC(minYear,0,1),end=Date.UTC(maxYear+1,0,1),current=Date.UTC(year,month-1,day);
  return startX+((current-start)/Math.max(1,end-start))*(endX-startX);
}
function strengthRank(v){ return {low:1,medium:2,high:3}[v] || 0; }
function edgeTouchesThesis(e){ return e.target_kind === 'synthetic_thesis' || e.source_kind === 'synthetic_thesis' || byThesis[e.target] || byThesis[e.source]; }
function edgeTouchesStoryArc(e){ return e.source_kind === 'story_arc' || e.target_kind === 'story_arc' || byArc[e.source] || byArc[e.target]; }
function edgeArcOrder(e){ var i=ARCS.findIndex(function(a){return a.id===e.arc_id || a.id===e.source || a.id===e.target;}); return i<0?9999:i; }
function edgePriority(e){ var rs={supports:8,supports_with_scope:7,supports_but_limits:7,challenges_overclaim:6,walks_back:6,refines:5,qualifies:5}[e.relation]||3; return (edgeTouchesStoryArc(e)?100:0)+strengthRank(e.strength)*10+rs-(e.is_auto?20:0); }
function displayedThesisEdges(edges){ var byPair=new Map(); edges.filter(function(e){return edgeTouchesThesis(e)&&edgeTouchesStoryArc(e);}).sort(function(a,b){return edgePriority(b)-edgePriority(a)||edgeArcOrder(a)-edgeArcOrder(b);}).forEach(function(e){var thesisId=byThesis[e.target]?e.target:e.source,pair=edgeArcId(e)+'|'+thesisId;if(!byPair.has(pair))byPair.set(pair,e);});return Array.from(byPair.values()).sort(function(a,b){return edgeArcOrder(a)-edgeArcOrder(b)||edgePriority(b)-edgePriority(a);}); }
function kind(id){ if(byEvent[id]) return 'event'; if(byArc[id]) return 'arc'; if(byEdge[id]) return 'edge'; if(byClaim[id]) return 'claim'; if(byCheck[id]) return 'check'; if(byThesis[id]) return 'thesis'; if(byCounter[id]) return 'counterargument'; if(byGap[id]) return 'gap'; return ''; }
function titleOf(id){ return (byEvent[id]&&byEvent[id].title)||(byArc[id]&&arcTitle(id))||(byEdge[id]&&(byEdge[id].summary_en||byEdge[id].summary))||(byClaim[id]&&(byClaim[id].claim||byClaim[id].title))||(byCheck[id]&&byCheck[id].claim)||(byThesis[id]&&thesisLabel(id))||(byCounter[id]&&(byCounter[id].objection||byCounter[id].title))||(byGap[id]&&(byGap[id].topic||byGap[id].title))||id; }
function linkButton(id){ var k=kind(id); return k ? '<button class="btn" data-kind="'+esc(k)+'" data-id="'+esc(id)+'">'+esc(trunc(titleOf(id),58))+'</button>' : tag(id); }
function renderHeader(){
  document.getElementById('subtitle').textContent = D.meta.subtitle || 'A research atlas of AI stack power.';
  document.getElementById('top-pills').innerHTML = ['v'+D.meta.version,EV.length+' events'+(D.events.length>EV.length?' · '+(D.events.length-EV.length)+' archived ID':''),D.summary.total_claims+' claims',D.summary.total_edges+' edges'].map(tag).join('');
  document.getElementById('footer').innerHTML = '<b>'+esc(D.meta.title)+'</b><br>Source pack: <code>'+esc(D.meta.source_pack)+'</code>. Connectivity: '+esc(D.connectivity.computed_arc_count || D.summary.total_arcs)+' arcs, without a direct thesis link: '+esc((D.connectivity.computed_hanging_arcs || []).length)+'. Reference integrity: '+esc(D.referenceIntegrity.checked_references)+' checked, '+esc(D.referenceIntegrity.unresolved_count)+' unresolved. JSON: <a href="ai_power_storygraph_en.json">ai_power_storygraph_en.json</a>.';
}
function renderNav(){
  var tabs=[['overview','Overview'],['story','Story map'],['cyber','Cyber 2025–26'],['timeline','Timeline'],['stack','Stack'],['facts','Facts'],['claims','Claims'],['sources','Sources']];
  document.getElementById('nav').innerHTML=tabs.map(function(t,i){return '<button type="button" class="'+(i?'':'active')+'" data-tab="'+t[0]+'">'+t[1]+'</button>';}).join('');
  document.querySelectorAll('#nav button').forEach(function(b){ b.onclick=function(){ switchTab(b.dataset.tab); }; });
}



function cyberDomainMeta(id){return cyberDomains().find(function(item){return item.id===id;})||{id:id,label_en:id,short_en:''};}
function cyberRoleMeta(id){return arr(CYBER_FRAMEWORK.roles).find(function(item){return item.id===id;})||{id:id,short_en:id};}

function cyberRoleClass(id){if(id==='AI_ROLE_PROTECTED_SYSTEM')return'protected';if(id==='AI_ROLE_DEFENSIVE_TOOL')return'defence';return'attack';}
function cyberPeriod(event){ var date=String(event.date||''); if(date.slice(0,4)==='2025') return 'y2025'; return (Number(date.slice(5,7))||1)<=6?'h1':'h2'; }
function cyberDirectEdges(events){ var ids=new Set((events||[]).map(function(event){return event.id;})); return EDGES.filter(function(edge){return byEvent[edge.source]&&byEvent[edge.target]&&ids.has(edge.source)&&ids.has(edge.target)&&!edge.is_auto&&!String(edge.id||'').startsWith('AUTO_');}); }






function renderCyberThreads(events){
  var rows=cyberThreadArcIds.map(function(arcId){var items=events.filter(function(event){return arr(event.arcIds).indexOf(arcId)!==-1;}).sort(function(a,b){return String(a.date||'').localeCompare(String(b.date||''));});return {arcId:arcId,items:items};}).filter(function(row){return row.items.length>1&&byArc[row.arcId];}),root=document.getElementById('cyber-threads');
  root.innerHTML=rows.length?rows.map(function(row){var track=row.items.map(function(event,index){return (index?'<span class="cyber-thread-arrow">→</span>':'')+'<button type="button" class="cyber-thread-event" data-kind="event" data-id="'+esc(event.id)+'"><time>'+esc(event.date||'undated')+'</time><span>'+esc(trunc(event.title,68))+'</span></button>';}).join('');return '<div class="cyber-thread"><div class="cyber-thread-title"><b>'+esc(arcTitle(row.arcId))+'</b><span>'+row.items.length+' facts · shared arc, not a proven causal chain</span></div><div class="cyber-thread-track">'+track+'</div></div>';}).join(''):'<div class="cyber-empty">The current slice has no shared arc with at least two facts.</div>';
  bindClicks(root);
}
function renderCyberEdgeList(events){
  var edges=cyberDirectEdges(events),root=document.getElementById('cyber-edge-list');
  root.innerHTML=edges.length?edges.map(function(edge){return '<article class="cyber-edge-item" data-kind="edge" data-id="'+esc(edge.id)+'"><div class="id">'+esc(edge.relation)+' · '+esc(edge.id)+'</div><div class="cyber-edge-path"><span>'+esc(trunc(titleOf(edge.source),54))+'</span><i>→</i><span>'+esc(trunc(titleOf(edge.target),54))+'</span></div><p class="small" style="margin-top:7px">'+esc(edge.summary_en||edge.summary||'')+'</p></article>';}).join(''):'<div class="cyber-empty">The current slice has no explicit event-to-event edge. Shared mechanisms are shown separately above.</div>';
  bindClicks(root);
}
function drawCyberLinks(){
  var svg=document.getElementById('cyber-links'),board=document.getElementById('cyber-board');if(!svg||!board)return;if(!cyberState.showLinks){svg.innerHTML='';return;}var boardRect=board.getBoundingClientRect();if(!boardRect.width||!boardRect.height)return;
  var cards=Array.from(board.querySelectorAll('.cyber-event')),cardById={};cards.forEach(function(card){cardById[card.dataset.id]=card;});var edges=cyberDirectEdges(cyberRenderedEvents).filter(function(edge){return cardById[edge.source]&&cardById[edge.target];});
  svg.setAttribute('viewBox','0 0 '+boardRect.width+' '+boardRect.height);svg.setAttribute('width',boardRect.width);svg.setAttribute('height',boardRect.height);
  svg.innerHTML=edges.map(function(edge){var sourceRect=cardById[edge.source].getBoundingClientRect(),targetRect=cardById[edge.target].getBoundingClientRect(),sx=sourceRect.left-boardRect.left+sourceRect.width/2,sy=sourceRect.top-boardRect.top+sourceRect.height/2,tx=targetRect.left-boardRect.left+targetRect.width/2,ty=targetRect.top-boardRect.top+targetRect.height/2,bend=Math.max(34,Math.abs(tx-sx)*.45),c1x=sx+(tx>=sx?bend:-bend),c2x=tx-(tx>=sx?bend:-bend);return '<path class="cyber-link" data-edge-id="'+esc(edge.id)+'" d="M'+sx.toFixed(1)+','+sy.toFixed(1)+' C'+c1x.toFixed(1)+','+sy.toFixed(1)+' '+c2x.toFixed(1)+','+ty.toFixed(1)+' '+tx.toFixed(1)+','+ty.toFixed(1)+'" stroke="'+esc(relationColor(edge.relation))+'"'+(edge.style==='dashed'?' stroke-dasharray="6 5"':'')+'/>';}).join('');
}
function bindCyberHover(root,edges){
  var cards=Array.from(root.querySelectorAll('.cyber-event'));cards.forEach(function(card){card.onmouseenter=function(){var related=edges.filter(function(edge){return edge.source===card.dataset.id||edge.target===card.dataset.id;}),connected=new Set();related.forEach(function(edge){connected.add(edge.source);connected.add(edge.target);});cards.forEach(function(item){item.classList.toggle('is-active',item===card);item.classList.toggle('is-connected',item!==card&&connected.has(item.dataset.id));item.classList.toggle('is-dimmed',related.length>0&&!connected.has(item.dataset.id));});document.querySelectorAll('#cyber-links [data-edge-id]').forEach(function(path){var active=related.some(function(edge){return edge.id===path.dataset.edgeId;});path.classList.toggle('is-active',active);path.classList.toggle('is-dimmed',related.length>0&&!active);});};card.onmouseleave=function(){cards.forEach(function(item){item.classList.remove('is-active','is-connected','is-dimmed');});document.querySelectorAll('#cyber-links [data-edge-id]').forEach(function(path){path.classList.remove('is-active','is-dimmed');});};});
}
function _legacySwitchTab(id){ if(!document.getElementById('view-'+id)) return; document.querySelectorAll('#nav button').forEach(function(b){ b.classList.toggle('active',b.dataset.tab===id); }); document.querySelectorAll('.view').forEach(function(v){ v.classList.toggle('active',v.id==='view-'+id); });  if(id==='overview') renderStory('overview-svg'); if(id==='story') renderStory('story-svg'); if(id==='cyber') renderCyber(); if(id==='timeline') renderTimeline(); }

function moneyB(value){ var n=Number(value||0); if(!n) return '$0B'; if(n>=1000) return '$'+(n/1000).toFixed(n%1000?2:0)+'T'; return '$'+(n>=100?Math.round(n):n.toFixed(n>=10?1:2).replace(/0$/,'').replace(/\.0$/,''))+'B'; }
function renderCapitalLedger(){
  var section=document.getElementById('capital-ledger-section'), ledger=D.summary.capital_ledger||{};
  if(!section) return;
  if(!ledger.announcement_rows){ section.style.display='none'; return; }
  var totals=ledger.announcement_totals_usd_billion||{};
  var keys=Object.keys(totals).filter(function(k){return k!=='Total';});
  document.getElementById('capital-totals').innerHTML=keys.concat(['Total']).filter(function(k){return totals[k]!=null;}).map(function(k){return '<div class="stat"><b>'+esc(moneyB(totals[k]))+'</b><span>'+esc(k==='Total'?'included total':k)+'</span></div>';}).join('');
  var wantedSpent=[['Global','Global corporate AI investment','2025'],['Global','Private AI investment subset','2025'],['US','Private AI investment','2025'],['China','Private AI investment','2025'],['China','Government venture funds into AI companies, cumulative','2000-2023'],['US','Google AI infrastructure capex','2025']];
  var spent=wantedSpent.map(function(m){return (ledger.spent_rows||[]).find(function(r){return r.region_en===m[0]&&r.metric_en===m[1]&&r.period===m[2];});}).filter(Boolean);
  var announced=(ledger.announcement_rows||[]).filter(function(r){return r.include_in_total;}).slice(0,10);
  var rows=spent.map(function(r){return '<tr><td>spent</td><td>'+esc(r.region_en||'')+'</td><td>'+esc(r.metric_en||'')+'</td><td>'+esc(r.period||'')+'</td><td><b>'+esc(moneyB(r.amount_usd_billion).replace('$','').replace('B',''))+'</b></td><td>'+esc(statusLabel(r.status||''))+'</td></tr>';}).join('')+
    announced.map(function(r){return '<tr><td>announced</td><td>'+esc(r.region_en||'')+'</td><td>'+esc(r.initiative_en||'')+'</td><td>'+esc(r.horizon_en||'')+'</td><td><b>'+esc(moneyB(r.amount_usd_billion).replace('$','').replace('B',''))+'</b></td><td>'+esc(statusLabel(r.status||''))+'</td></tr>';}).join('');
  document.getElementById('capital-table').innerHTML='<thead><tr><th>Mode</th><th>Region</th><th>Line</th><th>Period</th><th>$B</th><th>Status</th></tr></thead><tbody>'+rows+'</tbody>';
}
function initGraphControls(){
  document.getElementById('family-select').innerHTML='<option value="">Family: all</option>'+FAMILIES.map(function(f){return '<option value="'+esc(f.id)+'">'+esc(familyTitle(f))+'</option>';}).join('');
  document.getElementById('arc-select').innerHTML='<option value="">Exact story: all</option>'+FAMILIES.slice().sort(function(a,b){return(a.display_order||99)-(b.display_order||99);}).map(function(f){var options=ARCS.filter(function(a){return a.family_id===f.id;}).sort(function(a,b){return(a.display_order||999)-(b.display_order||999);}).map(function(a){return '<option value="'+esc(a.id)+'">'+esc(arcRoleLabel(a)+' · '+trunc(arcTitle(a),66))+'</option>';}).join('');return '<optgroup label="'+esc(familyTitle(f))+'">'+options+'</optgroup>';}).join('');
  document.getElementById('relation-select').innerHTML='<option value="">Relation: all</option>'+Object.keys(D.relationTypes||{}).sort().map(function(r){return '<option value="'+esc(r)+'">'+esc(r.replace(/_/g,' '))+'</option>';}).join('');
  document.getElementById('toggle-auto').onclick=function(){ graphState.showAuto=!graphState.showAuto; this.classList.toggle('active',graphState.showAuto); this.textContent=graphState.showAuto?'Hide auto/thin links':'Show auto/thin links'; renderStory('story-svg'); };
  document.getElementById('toggle-arc-levels').onclick=function(){graphState.scope=graphState.scope==='all'?'core':'all';this.classList.toggle('active',graphState.scope==='all');this.textContent=graphState.scope==='all'?'Hide cases and qualifiers':'Show cases and qualifiers';renderStory('story-svg');};
  document.getElementById('family-select').onchange=function(){ graphState.preset=''; graphState.family=this.value; graphState.arc=''; document.getElementById('arc-select').value=''; renderStory('story-svg'); renderRecipes(); };
  document.getElementById('arc-select').onchange=function(){ graphState.preset=''; graphState.arc=this.value; if(this.value){ graphState.family=(byArc[this.value]&&byArc[this.value].family_id)||''; document.getElementById('family-select').value=graphState.family; } renderStory('story-svg'); renderRecipes(); };
  document.getElementById('relation-select').onchange=function(){ graphState.preset=''; graphState.relation=this.value; renderStory('story-svg'); renderRecipes(); };
}
function renderStory(id){
  var svg=document.getElementById(id); if(!svg) return;
  var arcs=graphArcs(),top=62,labelX=28,bandStartX=480,bandEndX=1000,pathStartX=1022,thesisX=1138,width=1400,rows=[],familyIds=hierarchyFamilyIds(arcs),cursor=top,arcY={};
  familyIds.forEach(function(familyId){var family=byFamily[familyId];if(!family)return;rows.push({type:'family',family:family});arcs.filter(function(arc){return arc.family_id===familyId;}).forEach(function(arc){rows.push({type:'arc',arc:arc});});});
  var bounds=storyBounds(),axis=atlasTimeAxis(bounds.min,bounds.max,bandStartX,bandEndX);
  rows.forEach(function(row){if(row.type==='family'){row.top=cursor;row.y=cursor+19;cursor+=43;}else{row.layout=packDatedFacts(factsForArc(row.arc),axis,12);row.height=Math.max(62,row.layout.levels*12+20);row.top=cursor;row.y=cursor+row.height/2;arcY[row.arc.id]=row.y;cursor+=row.height;}});
  var thesisBottom=THESIS.length?150+(THESIS.length-1)*124+58:0,height=Math.max(620,cursor+34,thesisBottom),edges=graphEdges(),thesisEdges=displayedThesisEdges(edges);
  if(document.getElementById('edge-count')) document.getElementById('edge-count').textContent='arc→thesis: '+thesisEdges.length+' · graph: '+edges.length+' / '+EDGES.length;
  var hierarchySummary=document.getElementById('story-hierarchy-summary');if(hierarchySummary)hierarchySummary.textContent=hierarchySummaryText();
  var thesisY={}; THESIS.forEach(function(t,i){ thesisY[t.id]=150+i*124; });
  svg.setAttribute('viewBox','0 0 '+width+' '+height);
  var out='<rect width="'+width+'" height="'+height+'" fill="transparent"/><text x="'+labelX+'" y="30" class="svg-label">families and mechanisms</text><text x="'+bandStartX+'" y="30" class="svg-label">facts by event date</text><text x="'+thesisX+'" y="30" class="svg-label">thesis nodes</text>';
  out+=timeAxisSvg(axis,52,height-36);
  out+='<line class="story-grid" x1="'+bandEndX+'" y1="48" x2="'+bandEndX+'" y2="'+(height-36)+'"/>';
  rows.forEach(function(row,i){
    if(row.type==='family'){
      var family=row.family,familyArcs=arcs.filter(function(a){return a.family_id===family.id;}),allFamilyArcs=ARCS.filter(function(a){return a.family_id===family.id;}),hidden=Math.max(0,allFamilyArcs.length-familyArcs.length),meta=familyArcs.length+' shown'+(hidden?' · '+hidden+' hidden':'');
      if(family.id==='ARC_FAMILY_FORMATION_TIMELINE'&&!familyArcs.length)meta=allFamilyArcs.length+' timeline lenses · select to open';
      out+='<g class="family-row" data-family-filter="'+esc(family.id)+'" tabindex="0" role="button"><rect x="18" y="'+row.top+'" width="'+(width-42)+'" height="34" rx="6" fill="'+familyColor(family.id)+'" opacity=".09"/><rect x="18" y="'+row.top+'" width="5" height="34" rx="2" fill="'+familyColor(family.id)+'"/><text x="'+labelX+'" y="'+(row.y+2)+'" class="family-title">'+esc(trunc(familyTitle(family),54))+'</text><text x="'+bandStartX+'" y="'+(row.y+2)+'" class="family-sub">'+esc(meta)+'</text></g>';return;
    }
    var a=row.arc,y=row.y,c=familyColor(a.family_id),facts=factsForArc(a),first=facts[0],last=facts[facts.length-1],firstX=first?storyDateX(first.date,bounds.min,bounds.max,bandStartX,bandEndX):bandStartX,lastX=last?storyDateX(last.date,bounds.min,bounds.max,bandStartX,bandEndX):bandStartX,range=first&&last?String(first.date).slice(0,4)+'-'+String(last.date).slice(0,4):'undated',nested=Boolean(a.parent_arc_id)||a.display_role!=='mechanism',titleX=labelX+(nested?22:0);
    out+='<g class="arc-row '+(nested?'is-nested':'is-root')+'" data-kind="arc" data-id="'+esc(a.id)+'"><rect x="16" y="'+(row.top+3)+'" width="'+(width-38)+'" height="'+(row.height-6)+'" rx="7" fill="'+(i%2?'rgba(255,255,255,.26)':'rgba(255,255,255,.48)')+'"/>'+(nested?'<path class="hierarchy-branch" d="M'+(labelX+7)+','+(y-21)+' V'+(y-7)+' H'+(titleX-5)+'" stroke="'+c+'"/>':'')+'<text x="'+titleX+'" y="'+(y-7)+'" class="arc-title">'+esc(trunc(arcTitle(a),nested?47:52))+'</text><text x="'+titleX+'" y="'+(y+13)+'" class="arc-sub">'+esc(arcRoleLabel(a))+' · '+facts.length+' facts · '+range+'</text>'+(facts.length?'<rect class="arc-band" x="'+firstX.toFixed(1)+'" y="'+(row.top+6)+'" width="'+Math.max(8,lastX-firstX).toFixed(1)+'" height="'+(row.height-12)+'" rx="8" fill="'+c+'" opacity=".14"/>':'')+'</g>';
    row.layout.points.forEach(function(p){var e=p.event,dotX=p.x,dotY=y+packedLevelOffset(p.level)*12,confidence=confidenceClass(e.confidence);out+='<circle class="event-dot '+esc(confidence)+'" data-kind="event" data-id="'+esc(e.id)+'" data-arc="'+esc(a.id)+'" data-date="'+esc(e.date)+'" cx="'+dotX.toFixed(1)+'" cy="'+dotY+'" r="4.7"><title>'+esc(e.date+' · '+e.title)+'</title></circle>';});
  });
  THESIS.forEach(function(t){ var y=thesisY[t.id]; out+='<g data-kind="thesis" data-id="'+esc(t.id)+'"><rect x="'+(thesisX-18)+'" y="'+(y-32)+'" width="238" height="66" rx="10" fill="#fffefa" stroke="rgba(28,32,38,.18)"/><text x="'+(thesisX-2)+'" y="'+(y-8)+'" class="arc-title">'+esc(trunc(thesisLabel(t),30))+'</text><text x="'+(thesisX-2)+'" y="'+(y+12)+'" class="arc-sub">'+esc(t.id)+'</text></g>'; });
  thesisEdges.forEach(function(e){var y1=arcY[edgeArcId(e)];if(y1==null)return;y1-=8;var tid=byThesis[e.target]?e.target:e.source,y2=thesisY[tid]||120;out+='<path class="edge-path '+esc(e.style||'')+(e.is_auto?' thin':'')+'" data-kind="edge" data-id="'+esc(e.id)+'" data-arc="'+esc(edgeArcId(e))+'" d="M'+pathStartX+','+y1+' C1070,'+y1+' 1085,'+y2+' '+(thesisX-22)+','+y2+'" stroke="'+edgeArcColor(e)+'" opacity="'+(e.is_auto?'.22':'.5')+'"><title>'+esc(edgeTitle(e))+'</title></path>'; });
  svg.innerHTML=out; bindClicks(svg);
  svg.querySelectorAll('[data-family-filter]').forEach(function(node){var activate=function(){graphState.preset='';graphState.arc='';graphState.family=graphState.family===node.dataset.familyFilter?'':node.dataset.familyFilter;var familySelect=document.getElementById('family-select');if(familySelect)familySelect.value=graphState.family;var arcSelect=document.getElementById('arc-select');if(arcSelect)arcSelect.value='';if(id==='overview-svg')switchTab('story');else renderStory(id);renderRecipes();writeAtlasHash();};node.onclick=activate;node.onkeydown=function(event){if(event.key==='Enter'||event.key===' '){event.preventDefault();activate();}};});
}
function renderRecipes(){
  document.getElementById('recipe-list').innerHTML=(D.recipes||[]).map(function(r){return '<button type="button" class="card recipe-card '+(graphState.preset===r.id?'active':'')+'" data-recipe="'+esc(r.id)+'"><div class="id">'+esc(r.id)+'</div><h3>'+esc(r.title_en||r.title||r.id)+'</h3><p class="small">'+esc(r.description_en||r.description||'')+'</p></button>';}).join('');
  document.querySelectorAll('.recipe-card').forEach(function(card){card.onclick=function(){graphState.preset=graphState.preset===card.dataset.recipe?'':card.dataset.recipe;graphState.family='';graphState.arc='';graphState.relation='';document.getElementById('family-select').value='';document.getElementById('arc-select').value='';document.getElementById('relation-select').value='';renderStory('story-svg');renderRecipes();};});
}
function confidenceClass(v){ return String(v || 'D').slice(0,1).toUpperCase(); }
function renderTimeline(){ renderLayerTimeline(); }

function renderStack(){
  var years=D.summary.years||[], layers=Object.keys(D.counts.stack_layers||{}).sort(), heat=function(c){return c===0?0:c===1?1:c<=3?2:c<=6?3:c<=10?4:5;};
  var html='<thead><tr><th>Layer</th>'+years.map(function(y){return '<th>'+y+'</th>';}).join('')+'<th>Total</th></tr></thead><tbody>';
  layers.forEach(function(l){ var events=EV.filter(function(e){return arr(e.stack_layer).indexOf(l)!==-1;}); html+='<tr data-kind="layer" data-id="'+esc(l)+'"><td><b>'+esc(laneLabel(l))+'</b><br><span class="id">'+esc(l)+'</span></td>'; years.forEach(function(y){ var c=events.filter(function(e){return e.year===y;}).length; html+='<td class="heat'+heat(c)+'"><b>'+c+'</b></td>'; }); html+='<td><b>'+events.length+'</b></td></tr>'; });
  document.getElementById('stack-table').innerHTML=html+'</tbody>';
  document.getElementById('layer-cards').innerHTML=layers.map(function(l){ var events=EV.filter(function(e){return arr(e.stack_layer).indexOf(l)!==-1;}); return '<article class="card" data-kind="layer" data-id="'+esc(l)+'"><div class="id">'+esc(l)+'</div><h3>'+esc(laneLabel(l))+'</h3><p class="small">'+esc(laneNote(l))+'</p><div>'+tag(events.length+' facts')+'</div></article>'; }).join('');
  bindClicks(document.getElementById('stack-table')); bindClicks(document.getElementById('layer-cards'));
}
function initFilters(){
  function opts(values,label,format){ return '<option value="">'+label+'</option>'+values.map(function(v){return '<option value="'+esc(v)+'">'+esc(format?format(v):v)+'</option>';}).join(''); }
  document.getElementById('filter-jurisdiction').innerHTML=opts(Object.keys(D.counts.jurisdictions||{}).sort(),'Jurisdiction: all');
  document.getElementById('filter-actor').innerHTML=opts(Object.entries(D.counts.actor_entities||{}).map(function(x){return x[0];}).sort(),'Actor: all');
  document.getElementById('filter-family').innerHTML=opts(FAMILIES.map(function(f){return f.id;}),'Story family: all',familyTitle);
  document.getElementById('filter-layer').innerHTML='<option value="">Layer: all</option>'+Object.keys(D.counts.stack_layers||{}).sort().map(function(l){return '<option value="'+esc(l)+'">'+esc(laneLabel(l))+'</option>';}).join('');
  document.getElementById('filter-year').innerHTML=opts((D.summary.years||[]).map(String),'Year: all');
  document.getElementById('filter-arc').innerHTML='<option value="">Exact arc: all</option>'+ARCS.map(function(a){return '<option value="'+esc(a.id)+'">'+esc(trunc(familyTitle(a.family_id)+' · '+arcTitle(a),78))+'</option>';}).join('');
  document.getElementById('filter-status').innerHTML=opts(Object.keys(D.summary.by_status||{}).sort(),'Status: all',statusLabel);
  document.getElementById('filter-confidence').innerHTML=opts(Object.keys(D.summary.by_confidence||{}).sort(),'Confidence: all',confidenceLabel);
  document.getElementById('filter-region').innerHTML=opts(Object.keys(D.counts.regions||{}).sort(),'Region: all');
  document.getElementById('filter-location').innerHTML=opts(Object.keys(D.counts.locations||{}).sort(),'Place / territory: all');
  document.getElementById('filter-institution').innerHTML=opts(Object.keys(D.counts.institutional_scopes||{}).sort(),'Institutional scope: all');
  document.getElementById('filter-geo-context').innerHTML=opts(Object.keys(D.counts.geo_context||{}).sort(),'Context tag: all');
  document.getElementById('filter-geo-scope').innerHTML=opts(Object.keys(D.counts.geographic_scopes||{}).sort(),'Geographic scope: all');
  document.getElementById('filter-actor-type').innerHTML=opts(Object.keys(D.counts.actor_types||{}).sort(),'Actor type: all',actorTypeLabel);
  document.getElementById('filter-actor-jurisdiction').innerHTML=opts(Object.keys(D.counts.actor_jurisdictions||{}).sort(),'Actor jurisdiction: all');
  document.getElementById('filter-source').innerHTML=opts(Object.keys(D.counts.source_types||{}).sort(),'Source: all');
  var map={'filter-jurisdiction':'jurisdiction','filter-actor':'actor','filter-family':'family','filter-layer':'layer','filter-year':'year','filter-arc':'arc','filter-status':'status','filter-confidence':'confidence','filter-region':'region','filter-location':'location','filter-institution':'institution','filter-geo-context':'geoContext','filter-geo-scope':'geoScope','filter-actor-type':'actorType','filter-actor-jurisdiction':'actorJurisdiction','filter-source':'source'};
  Object.keys(map).forEach(function(id){ document.getElementById(id).onchange=function(){ factState[map[id]]=this.value; renderFacts(); }; });
  document.getElementById('search').oninput=function(){ factState.q=this.value.trim().toLowerCase(); renderFacts(); };
  document.getElementById('reset-filters').onclick=function(){ Object.keys(factState).forEach(function(k){factState[k]='';}); document.getElementById('search').value=''; Object.keys(map).forEach(function(id){document.getElementById(id).value='';}); renderFacts(); };
}
function eventText(e){ return [e.id,e.title,e.date,e.actor,e.source_name,e.source_type,e.status,e.confidence,e.claim_supported,e.claim_challenged,arr(e.geography_raw).join(' '),arr(e.jurisdictions).join(' '),arr(e.regions).join(' '),arr(e.locations).join(' '),arr(e.institutional_scopes).join(' '),arr(e.geo_context).join(' '),arr(e.geographic_scopes).join(' '),arr(e.evidence_context).join(' '),arr(e.actors_raw).join(' '),arr(e.actor_entities).join(' '),arr(e.actor_types).join(' '),arr(e.actor_jurisdictions).join(' '),arr(e.stack_layer).join(' '),arr(e.arcIds).join(' '),arr(e.arcFamilyIds).join(' ')].join(' ').toLowerCase(); }
function eventPass(e){ if(factState.q && eventText(e).indexOf(factState.q)===-1) return false; if(factState.jurisdiction && arr(e.jurisdictions).indexOf(factState.jurisdiction)===-1) return false; if(factState.actor && (factState.actor==='__unresolved__'?e.actor_classification_status!=='review_required':arr(e.actor_entities).indexOf(factState.actor)===-1))return false; if(factState.family && arr(e.arcFamilyIds).indexOf(factState.family)===-1) return false; if(factState.layer && arr(e.stack_layer).indexOf(factState.layer)===-1) return false; if(factState.year && String(e.year)!==factState.year) return false; if(factState.arc && arr(e.arcIds).indexOf(factState.arc)===-1) return false; if(factState.status && e.status!==factState.status) return false; if(factState.confidence && e.confidence!==factState.confidence) return false; if(factState.region && arr(e.regions).indexOf(factState.region)===-1) return false; if(factState.location && arr(e.locations).indexOf(factState.location)===-1) return false; if(factState.institution && arr(e.institutional_scopes).indexOf(factState.institution)===-1) return false; if(factState.geoContext && arr(e.geo_context).indexOf(factState.geoContext)===-1) return false; if(factState.geoScope && arr(e.geographic_scopes).indexOf(factState.geoScope)===-1) return false; if(factState.actorType && arr(e.actor_types).indexOf(factState.actorType)===-1) return false; if(factState.actorJurisdiction && arr(e.actor_jurisdictions).indexOf(factState.actorJurisdiction)===-1) return false; if(factState.source && e.source_type!==factState.source) return false; return true; }
function renderFacts(){ var list=EV.filter(eventPass).sort(function(a,b){return String(b.date).localeCompare(String(a.date));}); document.getElementById('fact-count').textContent=list.length+' of '+EV.length+' facts'; document.getElementById('fact-list').innerHTML=list.map(function(e){ return '<article class="row" data-kind="event" data-id="'+esc(e.id)+'"><div class="id">'+esc(e.date)+'<br>'+esc(confidenceLabel(e.confidence))+' · '+esc(statusShort(e.status))+'</div><div><div class="row-title">'+esc(e.title)+'</div><div>'+tag(e.source_type)+arr(e.stack_layer).slice(0,3).map(function(l){return tag(laneLabel(l));}).join('')+tags(e.jurisdictions)+'</div></div><div class="badge">arcs: '+arr(e.arcIds).length+' · edges: '+arr(e.edgeIds).length+'</div></article>'; }).join('') || '<p class="small">No matching facts.</p>'; bindClicks(document.getElementById('fact-list')); }
function renderClaims(){ document.getElementById('check-cards').innerHTML=CHECKS.map(function(c){return '<article class="card" data-kind="check" data-id="'+esc(c.id)+'"><div class="id">'+esc(c.id)+'</div><h3>'+esc(c.claim||c.title)+'</h3><div>'+tag(statusLabel(c.status))+tag(c.confidence)+tag(arr(c.supporting_evidence).length+' facts')+'</div><p class="small">'+esc(c.safe_wording||'')+'</p></article>';}).join(''); document.getElementById('claim-cards').innerHTML=CLAIMS.map(function(c){return '<article class="card" data-kind="claim" data-id="'+esc(c.id)+'"><div class="id">'+esc(c.id)+'</div><h3>'+esc(c.claim||c.title)+'</h3><div>'+tag(statusLabel(c.status))+tag(c.evidence_level||c.confidence)+'</div><p class="small">'+esc(c.recommended_phrasing||'')+'</p></article>';}).join(''); bindClicks(document.getElementById('check-cards')); bindClicks(document.getElementById('claim-cards')); }
function renderSources(){
 var groups=SOURCE_GROUPS.length?SOURCE_GROUPS:SOURCES.map(function(s){return {family:s.name||s.title||host(s.url),sources:[s],types:[s.type],used_by:s.used_by||[]};});
 document.getElementById('source-list').innerHTML=groups.map(function(g){return '<div class="source-item"><b>'+esc(g.family)+'</b><br><span class="small">'+esc(arr(g.types).slice(0,3).join(', ')||'source')+' · materials: '+arr(g.sources).length+' · uses: '+arr(g.used_by).length+'</span>'+sourceGroupLinks(g)+'</div>';}).join('');
}
function taxonomyDetail(e){ var groups=[['Regions',e.regions],['Places / territories',e.locations],['Institutional scopes',e.institutional_scopes],['Context tags',e.geo_context],['Geographic scope',e.geographic_scopes],['Actors',e.actor_entities],['Actor types',arr(e.actor_types).map(actorTypeLabel)]]; return groups.filter(function(g){return arr(g[1]).length;}).map(function(g){return '<div class="block"><h4>'+esc(g[0])+'</h4>'+tags(g[1])+'</div>';}).join(''); }
function eventMeta(e){ return tag(e.date)+(e.date_basis?tag(dateBasisLabel(e.date_basis)):'')+(e.date_status?tag(dateStatusLabel(e.date_status)):'')+(e.status_update_date?tag('updated: '+e.status_update_date):'')+(e.current_legal_status?tag(e.current_legal_status):'')+(e.money_status?tag(moneyStatusLabel(e.money_status)):'')+tag(confidenceLabel(e.confidence))+tag(statusLabel(e.status))+tag(e.source_type)+tags(e.jurisdictions); }
function primaryArcBlockEn(e){
  if(!e.story_primary_arc_id)return '';
  return '<div class="block"><h4>Reading route</h4><p class="small">The primary story places this card in the map; it does not outweigh the other thematic or evidentiary links.</p>'+linkButton(e.story_primary_arc_id)+(arr(e.story_secondary_arc_ids).length?'<details><summary>Other thematic stories ('+arr(e.story_secondary_arc_ids).length+')</summary><div class="block">'+arr(e.story_secondary_arc_ids).map(linkButton).join(' ')+'</div></details>':'')+'</div>';
}
function detailHtml(k,id){
  if(k==='layer'){
    var ev=EV.filter(function(e){return arr(e.stack_layer).indexOf(id)!==-1;});
    return '<h2>'+esc(laneLabel(id))+'</h2><div class="id">'+esc(id)+'</div><p>'+esc(laneNote(id))+'</p><div>'+tag(ev.length+' facts')+'</div><div class="block"><button class="btn" type="button" data-filter-layer="'+esc(id)+'">Show layer facts in catalog</button></div><div class="block"><h4>Top facts</h4>'+ev.slice(0,14).map(function(e){return linkButton(e.id);}).join(' ')+'</div>';
  }
  if(k==='event'){
    var e=byEvent[id], contexts=arr(e.evidence_context), caveats=arr(e.caveats);
    var cyberBlock=arr(e.cyber_domain_ids).length?'<div class="block"><h4>Cyber framework</h4>'+arr(e.cyber_domain_ids).map(function(value){return tag(cyberDomainMeta(value).label_en||value);}).join('')+arr(e.cyber_role_ids).map(function(value){var meta=cyberRoleMeta(value);return tag(meta.label_en||value);}).join('')+(e.cyber_access_principal?tag((CYBER_FRAMEWORK.access_principal||{}).label_en||'Agent with delegated authority'):'')+'</div>':'';
    var statusUpdate=e.legal_update_en||e.independent_review_summary_en||'';
    var statusBlock=statusUpdate?'<div class="block quote"><h4>Status update'+(e.status_update_date?' · '+esc(e.status_update_date):'')+'</h4><p>'+esc(statusUpdate)+'</p></div>':'';
    if(e.attribution_summary_en)statusBlock+='<div class="block"><h4>Attribution and acknowledgement</h4><p>'+esc(e.attribution_summary_en)+'</p></div>';
    if(e.observation_period_en)statusBlock+='<div class="block"><h4>Observation period</h4><p>'+esc(e.observation_period_en)+'</p></div>';
    return '<h2>'+esc(e.title)+'</h2><div class="id">'+esc(e.id)+'</div><div>'+eventMeta(e)+'</div>'+cyberBlock+statusBlock+'<div class="block"><h4>Supported claim</h4><p>'+esc(e.claim_supported||e.summary||'')+'</p></div>'+(e.claim_challenged||e.caveat?'<div class="quote block"><h4>Caveat</h4><p>'+esc(e.claim_challenged||e.caveat)+'</p></div>':'')+(e.safe_wording?'<div class="quote block"><h4>Safe wording</h4><p>'+esc(e.safe_wording)+'</p></div>':'')+(contexts.length?'<div class="block"><h4>Evidence context</h4>'+contexts.map(function(v){return tag(evidenceContextLabel(v));}).join('')+'</div>':'')+(caveats.length?'<div class="quote block"><h4>Evidence-tier limitations</h4><ul>'+caveats.map(function(v){return '<li>'+esc(v)+'</li>';}).join('')+'</ul></div>':'')+taxonomyDetail(e)+primaryArcBlockEn(e)+sourceBlock(e)+edgeBlock(e.edgeIds)+(e.story_primary_arc_id?'':arcBlock(e.arcIds));
  }
  if(k==='arc'){
    var a=byArc[id],facts=factsForArc(a),arcEdges=EDGES.filter(function(e){return e.arc_id===a.id;}),children=ARCS.filter(function(item){return item.parent_arc_id===a.id;}).sort(function(left,right){return(left.display_order||999)-(right.display_order||999);});
    return '<h2>'+esc(arcTitle(a))+'</h2><div class="id">'+esc(a.id)+'</div><div>'+tag(familyTitle(a.family_id))+tag(arcRoleLabel(a))+tag(arcMetadataLabel(a.arc_type))+tag(arcMetadataLabel(a.status))+tags(arr(a.visual_lanes).map(laneLabel))+'</div>'+(a.parent_arc_id?'<div class="block hierarchy-detail"><h4>Parent story</h4>'+linkButton(a.parent_arc_id)+'</div>':'')+(children.length?'<div class="block hierarchy-detail"><h4>Nested stories</h4>'+children.map(function(item){return linkButton(item.id);}).join(' ')+'</div>':'')+'<div class="block"><h4>Arc thesis</h4><p>'+esc(a.thesis_en||a.thesis||'')+'</p></div><div class="quote block"><h4>Limits of the inference</h4><p>'+esc(a.safe_wording_en||a.safe_wording||'')+'</p></div><div class="block"><h4>Dated facts</h4>'+facts.map(function(e){return linkButton(e.id);}).join(' ')+'</div><div class="block"><h4>What the evidence does not establish</h4><p>'+esc(arr(a.counterpoints_en||a.counterpoints).join(' · '))+'</p></div><details class="block"><summary>Technical graph links ('+arcEdges.length+')</summary><div class="block">'+arcEdges.slice(0,36).map(function(e){return linkButton(e.id);}).join(' ')+'</div></details>';
  }
  if(k==='edge'){
    var ed=byEdge[id];
    return '<h2>'+esc(ed.summary_en||ed.summary||ed.id)+'</h2><div class="id">'+esc(ed.id)+'</div><div>'+tag(familyTitle(ed.arc_family_id))+tag(ed.relation)+tag(ed.strength)+tag(ed.evidence_level)+'</div><div class="block"><h4>From</h4>'+linkButton(ed.source)+'</div><div class="block"><h4>To</h4>'+linkButton(ed.target)+'</div>';
  }
  if(k==='claim'){
    var c=byClaim[id];
    var legalUpdate=c.legal_update_en?'<div class="block quote"><h4>Status update'+(c.status_update_date?' · '+esc(c.status_update_date):'')+'</h4><p>'+esc(c.legal_update_en)+'</p>'+(c.legal_update_caveat_en?'<p class="small">'+esc(c.legal_update_caveat_en)+'</p>':'')+'</div>':'';
    return '<h2>'+esc(c.claim||c.title)+'</h2><div class="id">'+esc(c.id)+'</div><div>'+tag(statusLabel(c.status))+tag(confidenceLabel(c.evidence_level||c.confidence))+tags(c.geography)+'</div>'+legalUpdate+'<div class="block"><h4>Recommended phrasing</h4><p>'+esc(c.recommended_phrasing||'')+'</p></div>'+(arr(c.caveats).length?'<div class="block caveat"><h4>Limitations</h4><p>'+esc(arr(c.caveats).join(' · '))+'</p></div>':'')+claimEvidenceSections(c,linkButton)+sourceBlock(c);
  }
  if(k==='check'){
    var cc=byCheck[id];
    return '<h2>'+esc(cc.claim||cc.title)+'</h2><div class="id">'+esc(cc.id)+'</div><div>'+tag(statusLabel(cc.status))+tag(confidenceLabel(cc.confidence))+'</div><div class="quote block"><h4>Safe wording</h4><p>'+esc(cc.safe_wording_en||cc.safe_wording||'')+'</p></div>'+(cc.what_could_break_it?'<div class="quote block"><h4>What could weaken the claim</h4><p>'+esc(cc.what_could_break_it)+'</p></div>':'')+claimEvidenceSections(cc,linkButton);
  }
  if(k==='thesis'){
    var t=byThesis[id];
    return '<h2>'+esc(thesisLabel(t))+'</h2><div class="id">'+esc(t.id)+'</div><p>'+esc(thesisSummary(t))+'</p>';
  }
  if(k==='counterargument'){
    var ca=byCounter[id];
    return '<h2>'+esc(ca.objection||ca.title)+'</h2><div class="id">'+esc(ca.id)+'</div><div>'+tag(ca.evidence_status)+'</div>'+(ca.steelman?'<div class="quote block"><h4>Strongest version of the objection</h4><p>'+esc(ca.steelman)+'</p></div>':'')+(ca.how_to_handle?'<div class="block"><h4>How to handle it</h4><p>'+esc(ca.how_to_handle)+'</p></div>':'')+(arr(ca.evidence).length?'<div class="block"><h4>Related facts</h4>'+arr(ca.evidence).map(linkButton).join(' ')+'</div>':'');
  }
  if(k==='gap'){
    var gap=byGap[id];
    return '<h2>'+esc(gap.topic||gap.title)+'</h2><div class="id">'+esc(gap.id)+'</div><div>'+tag(gap.priority)+tag(gap.status)+'</div>'+(gap.why?'<div class="quote block"><h4>Why it matters</h4><p>'+esc(gap.why)+'</p></div>':'')+(gap.what_would_close?'<div class="block"><h4>What would close the gap</h4><p>'+esc(gap.what_would_close)+'</p></div>':'')+(gap.resolution?'<div class="block"><h4>Resolution</h4><p>'+esc(gap.resolution)+'</p></div>':'');
  }
  return '<p>Not found.</p>';
}
function sourceBlock(x){ var ss=arr(x.sources); if(!ss.length && x.url) ss=[{name:x.source_name||host(x.url),url:x.url,type:x.source_type,date:x.source_date||x.date}]; if(!ss.length) return ''; return '<div class="block"><h4>Sources</h4>'+ss.map(function(s){var label=s.name||s.title||s.url; return '<p class="small">'+(s.url?'<a href="'+esc(s.url)+'" target="_blank" rel="noopener">'+esc(label)+'</a>':esc(label))+' '+tag(s.type)+' '+tag(s.date)+'</p>';}).join('')+'</div>'; }
function edgeBlock(ids){ return arr(ids).length?'<div class="block"><h4>Related edges</h4>'+arr(ids).slice(0,18).map(linkButton).join(' ')+'</div>':''; }
function arcBlock(ids){ return arr(ids).length?'<div class="block"><h4>Story arcs</h4>'+arr(ids).map(linkButton).join(' ')+'</div>':''; }
function updateDetailBack(){ document.getElementById('detail-back').hidden=!detailHistory.length; }
function _legacyCloseDetail(){ document.getElementById('modal').classList.remove('open'); detailHistory=[]; currentDetail=null; updateDetailBack(); }
function _legacyOpenDetail(k,id,options){ options=options||{}; if(currentDetail && !options.replace && (currentDetail.k!==k || currentDetail.id!==id)) detailHistory.push(currentDetail); currentDetail={k:k,id:id}; document.getElementById('detail').innerHTML=detailHtml(k,id); bindClicks(document.getElementById('detail')); bindDetailActions(document.getElementById('detail')); updateDetailBack(); document.getElementById('modal').classList.add('open'); }

function bindDetailActions(root){ if(!root) return; root.querySelectorAll('[data-filter-layer]').forEach(function(button){ button.onclick=function(ev){ ev.stopPropagation(); factState.layer=button.dataset.filterLayer; document.getElementById('filter-layer').value=factState.layer; renderFacts(); closeDetail(); switchTab('facts'); }; }); }

/* v0.38 shared presentation, navigation and story-hierarchy helpers. */
var atlasRestoring = true;
var atlasReturnFocus = null;
var atlasReady = false;
var atlasDefaults = null;
var atlasHashWrite = null;
var atlasAppliedHash = null;
var resilienceState = { track:'RES_TRACK_MAINTENANCE_CAPACITY', open:false };
var behaviorState = { subdomain:'all', track:'', mechanism:'' };
// Keep archived IDs addressable while presenting one event with all its provenance.
function canonicalEventId(id){return byEvent[id]&&byEvent[id].canonical_event_id||id;}
function initCanonicalPresentation(){
 EV=EV.filter(function(e){return !e.exclude_from_presentation;}).map(function(e){
  var aliases=alist(e.alias_event_ids).map(function(id){return byEvent[id];}).filter(Boolean);
  if(!aliases.length)return e;
  var out=Object.assign({},e);
  ['sources','caveats','edgeIds','arcIds','story_secondary_arc_ids'].forEach(function(key){
   var seen=new Set();out[key]=[e].concat(aliases).flatMap(function(item){return alist(item[key]);}).filter(function(item){var value=JSON.stringify(item);if(seen.has(value))return false;seen.add(value);return true;});
  });
  byEvent[e.id]=out;return out;
 });
 EDGES=EDGES.map(function(edge){return Object.assign({},edge,{source:canonicalEventId(edge.source),target:canonicalEventId(edge.target)});});
}
function tx(ru,en){ return ATLAS_RU ? ru : en; }
function alist(x){ return Array.isArray(x) ? x : (x == null ? [] : [x]); }
function lf(x,key){ return x && (x[key+'_'+(ATLAS_RU?'ru':'en')] || x[key] || '') || ''; }
function vocab(group,id){ var x=alist(CYBER_FRAMEWORK[group]).find(function(v){return v.id===id;}); return x?lf(x,'label'):String(id||''); }
function relationLabel(id){var label=(D.relationLabels||{})[id];return label?label[ATLAS_RU?'ru':'en']:String(id||'').replace(/_/g,' ');}
function arcMetadataLabel(value){
 var labels={knowledge_and_institutional_outcomes:tx('Знание и институциональные результаты','Knowledge and institutional outcomes'),scoped_mixed_evidence:tx('Разные методы и границы проверки','Mixed methods and bounded evidence')};
 return labels[value]||String(value||'').replace(/_/g,' ');
}
function arcRoleLabel(arcOrRole){
 var role=typeof arcOrRole==='string'?arcOrRole:(arcOrRole&&arcOrRole.display_role)||'mechanism';
 var item=alist((D.arcHierarchy||{}).role_definitions).find(function(x){return x.id===role;});
 return item?lf(item,'label'):String(role).replace(/_/g,' ');
}
function familyColor(id){
 return ({ARC_FAMILY_ACCESS_CONTROL:'#365f9d',ARC_FAMILY_COUNTERSTACK_SOVEREIGNTY:'#107052',ARC_FAMILY_CYBER_COGNITION_WAR:'#a1412b',ARC_FAMILY_INFRASTRUCTURE_CAPITAL:'#a66f13',ARC_FAMILY_DECISION_DATA_FINANCE:'#24727a',ARC_FAMILY_FORMATION_TIMELINE:'#6b4aa2'})[id]||'#46535f';
}
function arcColor(id){return familyColor(byArc[id]&&byArc[id].family_id);}
function isTimelineArc(arc){return ['timeline_lens','timeline_marker'].includes((arc&&arc.display_role)||'')||arc&&arc.arc_kind==='phase';}
function hierarchyFamilyIds(arcs){
 var order=alist((D.arcHierarchy||{}).family_order);
 if(graphState.arc&&byArc[graphState.arc])return[byArc[graphState.arc].family_id];
 if(graphState.family)return[graphState.family];
 if(graphState.preset)return order.filter(function(id){return arcs.some(function(arc){return arc.family_id===id;});});
 return order.length?order:FAMILIES.slice().sort(function(a,b){return(a.display_order||99)-(b.display_order||99);}).map(function(f){return f.id;});
}
function graphArcs(){
 var preset=alist(D.recipes).find(function(item){return item.id===graphState.preset;});
 var allowed=preset&&preset.recommended_arc_ids?preset.recommended_arc_ids:null;
 var hidden=alist(preset&&preset.recommended_filters&&preset.recommended_filters.hide_arc_ids);
 return ARCS.filter(function(arc){
  if(graphState.arc)return arc.id===graphState.arc;
  if(graphState.family&&arc.family_id!==graphState.family)return false;
  if(allowed&&allowed.indexOf(arc.id)===-1)return false;
  if(hidden.indexOf(arc.id)!==-1)return false;
  if(graphState.preset)return true;
  if(graphState.family==='ARC_FAMILY_FORMATION_TIMELINE')return isTimelineArc(arc);
  if(isTimelineArc(arc))return false;
  if(graphState.scope!=='all'&&arc.default_visible===false)return false;
  return true;
 }).sort(function(a,b){
  var af=byFamily[a.family_id],bf=byFamily[b.family_id];
  return ((af&&af.display_order)||99)-((bf&&bf.display_order)||99)||(a.display_order||999)-(b.display_order||999)||a.id.localeCompare(b.id);
 });
}
function graphEdges(){
 var preset=alist(D.recipes).find(function(item){return item.id===graphState.preset;});
 var allowedRelations=preset&&preset.recommended_relations?preset.recommended_relations:null;
 var filters=(preset&&preset.recommended_filters)||{};
 var allowedStyles=filters.edge_styles||null,minStrength=filters.min_strength?strengthRank(filters.min_strength):0;
 var visible=new Set(graphArcs().map(function(arc){return arc.id;}));
 return EDGES.filter(function(edge){
  var isDefault=!edge.is_auto&&edge.style!=='thin'&&!String(edge.id||'').startsWith('AUTO_');
  if(!graphState.showAuto&&!isDefault)return false;
  if(!byArc[edge.arc_id]||!visible.has(edge.arc_id))return false;
  if(graphState.relation&&edge.relation!==graphState.relation)return false;
  if(allowedRelations&&allowedRelations.indexOf(edge.relation)===-1)return false;
  if(allowedStyles&&allowedStyles.indexOf(edge.style)===-1)return false;
  if(minStrength&&strengthRank(edge.strength)<minStrength)return false;
  return true;
 });
}
function hierarchySummaryText(){
 var h=(D.summary||{}).arc_hierarchy||{};
 return tx(
  (h.families||FAMILIES.length)+' семейств · '+(h.core_mechanisms||0)+' основных механизмов · '+(h.nested_cases_and_qualifiers||0)+' вложенных кейсов и уточнений · '+(h.timeline_records||0)+' временные линзы',
  (h.families||FAMILIES.length)+' families · '+(h.core_mechanisms||0)+' core mechanisms · '+(h.nested_cases_and_qualifiers||0)+' nested cases and qualifiers · '+(h.timeline_records||0)+' timeline lenses'
 );
}
function syncGraphControls(){
 var scope=document.getElementById('toggle-arc-levels');
 if(scope){scope.classList.toggle('active',graphState.scope==='all');scope.textContent=graphState.scope==='all'?tx('Скрыть кейсы и уточнения','Hide cases and qualifiers'):tx('Показать кейсы и уточнения','Show cases and qualifiers');}
 var auto=document.getElementById('toggle-auto');
 if(auto){auto.classList.toggle('active',!!graphState.showAuto);auto.textContent=graphState.showAuto?tx('Скрыть авто-связи','Hide auto/thin links'):tx('Показать авто-связи','Show auto/thin links');}
}
function cyberFocusEvents(){ return EV.filter(function(e){return !!e.primary_domain_id && alist(e.cyber_domain_ids).length>0;}).sort(function(a,b){return String(a.date).localeCompare(String(b.date))||a.id.localeCompare(b.id);}); }
function cyberDomains(){return alist(CYBER_FRAMEWORK.domains);}
function cyberDomain(e){return e.primary_domain_id;}
function cyberCoreIds(events){return new Set(events.filter(function(e){return e.editorial_priority===1;}).map(function(e){return e.id;}));}
function bindAtlasCards(root){
 if(!root)return;
 root.querySelectorAll('[data-kind][data-id]').forEach(function(n){
  n.onclick=function(e){e.stopPropagation();openDetail(n.dataset.kind,n.dataset.id);};
  if(!['BUTTON','A'].includes(n.tagName)){
   n.setAttribute('tabindex','0');n.setAttribute('role','button');
   n.onkeydown=function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();openDetail(n.dataset.kind,n.dataset.id);}};
  }
 });
}
function bindClickable(root){bindAtlasCards(root);}
function bindClicks(root){bindAtlasCards(root);}
function fillSelect(id,values,caption,label){var n=document.getElementById(id);if(!n)return;n.innerHTML='<option value="">'+esc(caption)+'</option>'+values.map(function(v){return'<option value="'+esc(v)+'">'+esc(label?label(v):v)+'</option>';}).join('');}
function initCyberControls(){
 cyberState.domain='';cyberState.force='';cyberState.stage='';cyberState.authority='';
 var events=cyberFocusEvents();
 fillSelect('cyber-jurisdiction',Array.from(new Set(events.flatMap(function(e){return alist(e.jurisdictions);}))).sort(),tx('Все юрисдикции','All jurisdictions'));
 fillSelect('cyber-domain',cyberDomains().map(function(d){return d.id;}),tx('Все домены','All domains'),function(id){return lf(cyberDomainMeta(id),'label');});
 [['force','normative_forces'],['stage','implementation_stages'],['authority','delegated_authority_states']].forEach(function(pair){
  fillSelect('cyber-'+pair[0],alist(CYBER_FRAMEWORK[pair[1]]).map(function(v){return v.id;}),tx({force:'Любая обязательность',stage:'Любая стадия',authority:'Любое делегирование'}[pair[0]],{force:'Any enforceability',stage:'Any stage',authority:'Any delegation'}[pair[0]]),function(id){return vocab(pair[1],id);});
 });
 document.querySelectorAll('[data-cyber-mode]').forEach(function(n){n.onclick=function(){cyberState.mode=n.dataset.cyberMode;renderCyber();};});
 document.querySelectorAll('[data-cyber-role]').forEach(function(n){n.onclick=function(){cyberState.role=n.dataset.cyberRole;renderCyber();};});
 ['jurisdiction','domain','force','stage','authority'].forEach(function(k){document.getElementById('cyber-'+k).onchange=function(){cyberState[k]=this.value;renderCyber();};});
 document.getElementById('cyber-principal-toggle').onclick=function(){cyberState.principalOnly=!cyberState.principalOnly;renderCyber();};
 document.getElementById('cyber-links-toggle').onclick=function(){cyberState.showLinks=!cyberState.showLinks;renderCyber();};
 var reset=document.getElementById('cyber-reset');if(reset)reset.onclick=function(){Object.assign(cyberState,{mode:'core',role:'',jurisdiction:'',domain:'',force:'',stage:'',authority:'',principalOnly:false,showLinks:true});Object.assign(behaviorState,{subdomain:'all',track:'',mechanism:''});Object.assign(resilienceState,{track:'RES_TRACK_MAINTENANCE_CAPACITY',open:false});renderCyber();};
 var note=document.getElementById('cyber-framework-note');if(note)note.textContent=lf(CYBER_FRAMEWORK,'summary');
 var method=document.getElementById('cyber-method');if(method)method.textContent=lf(CYBER_FRAMEWORK,'method_note');
 window.addEventListener('resize',function(){if(document.getElementById('view-cyber').classList.contains('active'))drawCyberLinks();});
}
function syncCyberControls(){
 document.querySelectorAll('[data-cyber-mode]').forEach(function(n){n.classList.toggle('active',n.dataset.cyberMode===cyberState.mode);n.setAttribute('aria-pressed',n.dataset.cyberMode===cyberState.mode);});
 document.querySelectorAll('[data-cyber-role]').forEach(function(n){n.classList.toggle('active',n.dataset.cyberRole===cyberState.role);n.setAttribute('aria-pressed',n.dataset.cyberRole===cyberState.role);});
 ['jurisdiction','domain','force','stage','authority'].forEach(function(k){var n=document.getElementById('cyber-'+k);if(n)n.value=cyberState[k]||'';});
 var p=document.getElementById('cyber-principal-toggle');p.classList.toggle('active',!!cyberState.principalOnly);p.setAttribute('aria-pressed',!!cyberState.principalOnly);p.textContent=tx('Наблюдавшиеся / тестовые полномочия','Observed / tested authority');
 var l=document.getElementById('cyber-links-toggle');l.classList.toggle('active',!!cyberState.showLinks);l.setAttribute('aria-pressed',!!cyberState.showLinks);l.textContent=cyberState.showLinks?tx('Прямые связи','Direct links'):tx('Связи скрыты','Links hidden');
}
function cyberEventCard(e){
 var future=String(e.date||'')>String(D.meta.updated_at||'2026-09-06');
 var roles=alist(e.cyber_role_ids).map(function(id){return'<span class="cyber-role '+cyberRoleClass(id)+'">'+esc(lf(cyberRoleMeta(id),'short')||lf(cyberRoleMeta(id),'label'))+'</span>';}).join('');
 var authority={observed:tx('доступ: наблюдался','access: observed'),evaluated:tx('доступ: тест','access: evaluated'),control_requirement:tx('требования к правам','authority controls')}[e.delegated_authority];
 if(authority)roles+='<span class="cyber-role principal">'+esc(authority)+'</span>';
 alist(e.cyber_subdomain_ids).forEach(function(id){var meta=alist(CYBER_FRAMEWORK.subdomains).find(function(x){return x.id===id;});if(meta)roles+='<span class="cyber-role behavior-domain">'+esc(String(lf(meta,'label')).split('·')[0].trim())+'</span>';});
 return'<article class="cyber-event '+(future?'is-future':'')+'" role="button" tabindex="0" data-kind="event" data-id="'+esc(e.id)+'" data-cyber-domain="'+esc(e.primary_domain_id)+'">'+
 '<div class="cyber-event-head"><time>'+esc(e.date)+'</time><span>'+esc(vocab('artifact_kinds',e.artifact_kind))+'</span></div>'+
 '<div class="cyber-event-title">'+esc(e.title)+'</div><div class="cyber-event-roles">'+roles+'</div>'+
 '<div class="cyber-event-meta"><span class="force-'+esc(e.normative_force)+'">'+esc(vocab('normative_forces',e.normative_force))+'</span></div>'+
 '<div class="cyber-event-meta">'+esc(vocab('implementation_stages',e.implementation_stage))+' · '+esc(alist(e.jurisdictions).slice(0,2).join(' / '))+(future?' · '+tx('будущая дата','future date'):'')+'</div></article>';
}
function behaviorMeta(group,id){return alist(CYBER_FRAMEWORK[group]).find(function(x){return x.id===id;})||null;}
function atlasStatusLabel(id){return ATLAS_RU?statusLabelRu(id):statusLabel(id);}
function atlasEvidenceContextLabel(id){return ATLAS_RU?evidenceContextLabelRu(id):evidenceContextLabel(id);}
function behaviorEvents(events){
 return events.filter(function(e){
  if(!alist(e.behavioral_mechanism_ids).length)return false;
  if(behaviorState.subdomain!=='all'&&!alist(e.cyber_subdomain_ids).includes(behaviorState.subdomain))return false;
  return !behaviorState.track||alist(e.behavior_track_ids).includes(behaviorState.track);
 });
}
function behaviorEvidenceCard(e){
 var statuses=alist(e.behavioral_status).map(function(id){var m=behaviorMeta('behavioral_statuses',id);return'<span class="behavior-evidence-chip status-'+esc(id)+'">'+esc(m?lf(m,'label'):String(id).replace(/_/g,' '))+'</span>';}).join('');
 var contexts=alist(e.evidence_context).map(function(id){var m=behaviorMeta('evidence_contexts',id);return m?lf(m,'label'):atlasEvidenceContextLabel(id);}).filter(Boolean).join(' · ');
 var origin=e.behavior_origin?vocab('behavior_origins',e.behavior_origin):'';
 var media=alist(e.persistence_media).map(function(id){return vocab('persistence_media',id);}).filter(Boolean).join(' · ');
 var facets=[origin,media].filter(Boolean).join(' / ');
 return '<article class="behavior-evidence-card" role="button" tabindex="0" data-kind="event" data-id="'+esc(e.id)+'"><div class="behavior-evidence-head"><time>'+esc(e.date)+'</time><span>'+esc(e.evidence_level||e.confidence||'')+'</span></div><h4>'+esc(e.title)+'</h4><div class="behavior-evidence-tags">'+(statuses||'<span class="behavior-evidence-chip">'+tx('Контекстная запись','Context record')+'</span>')+'</div>'+(contexts?'<p>'+esc(contexts)+'</p>':'')+(facets?'<p class="behavior-evidence-facets">'+esc(facets)+'</p>':'')+'</article>';
}
function renderBehaviorLayer(events,allCyber){
 var root=document.getElementById('behavior-map'),list=document.getElementById('behavior-evidence-list'),controls=document.getElementById('behavior-subdomains'),trackControls=document.getElementById('behavior-tracks');
 if(!root||!list||!controls||!trackControls)return;
 var subdomains=alist(CYBER_FRAMEWORK.subdomains),groups=alist(CYBER_FRAMEWORK.behavior_groups),mechanisms=alist(CYBER_FRAMEWORK.behavioral_mechanisms),tracks=alist(CYBER_FRAMEWORK.behavior_tracks);
 var activeTrack=tracks.find(function(x){return x.id===behaviorState.track;})||null;
 var eligible=behaviorEvents(events),allEligible=behaviorEvents(allCyber);
 controls.innerHTML=[{id:'all',label:tx('5A + 5B','5A + 5B')}].concat(subdomains.map(function(x){return{id:x.id,label:lf(x,'short')};})).map(function(x){return'<button type="button" data-behavior-subdomain="'+esc(x.id)+'" class="'+(behaviorState.subdomain===x.id?'active':'')+'" aria-pressed="'+(behaviorState.subdomain===x.id)+'">'+esc(x.label)+'</button>';}).join('');
 controls.querySelectorAll('[data-behavior-subdomain]').forEach(function(button){button.onclick=function(){behaviorState.subdomain=button.dataset.behaviorSubdomain;behaviorState.mechanism='';renderBehaviorLayer(cyberRenderedEvents,cyberFocusEvents());writeAtlasHash();};});
 trackControls.innerHTML=[{id:'',label:tx('Вся модель','Full model')}].concat(tracks.map(function(x){return{id:x.id,label:lf(x,'short')||lf(x,'label')};})).map(function(x){return'<button type="button" data-behavior-track="'+esc(x.id)+'" class="'+(behaviorState.track===x.id?'active':'')+'" aria-pressed="'+(behaviorState.track===x.id)+'">'+esc(x.label)+'</button>';}).join('');
 trackControls.querySelectorAll('[data-behavior-track]').forEach(function(button){button.onclick=function(){behaviorState.track=button.dataset.behaviorTrack;behaviorState.mechanism='';renderBehaviorLayer(cyberRenderedEvents,cyberFocusEvents());writeAtlasHash();};});
 var displayGroups=activeTrack?alist(activeTrack.stages):groups;
 root.classList.toggle('is-track',!!activeTrack);
 root.innerHTML=displayGroups.map(function(group,index){
  var groupMechanisms=alist(group.mechanism_ids).map(function(id){return mechanisms.find(function(m){return m.id===id;});}).filter(Boolean).filter(function(m){return behaviorState.subdomain==='all'||alist(m.subdomain_ids).includes(behaviorState.subdomain);});
  var rows=groupMechanisms.map(function(m){var count=eligible.filter(function(e){return alist(e.behavioral_mechanism_ids).includes(m.id);}).length;return'<button type="button" class="behavior-mechanism '+(behaviorState.mechanism===m.id?'active':'')+'" data-behavior-mechanism="'+esc(m.id)+'" '+(count?'':'disabled')+'><span>'+esc(lf(m,'label'))+'</span><b>'+count+'</b></button>';}).join('');
  return'<section class="behavior-stage" data-stage="'+(index+1)+'"><div class="behavior-stage-index">0'+(index+1)+'</div><h3>'+esc(lf(group,'label').replace(/^\d+\s*·\s*/,''))+'</h3><p>'+esc(lf(group,'description'))+'</p><div class="behavior-mechanisms">'+(rows||'<span class="behavior-stage-empty">'+tx('Нет механизмов в масштабе','No mechanisms at this scale')+'</span>')+'</div></section>';
 }).join('');
 root.querySelectorAll('[data-behavior-mechanism]').forEach(function(button){button.onclick=function(){behaviorState.mechanism=behaviorState.mechanism===button.dataset.behaviorMechanism?'':button.dataset.behaviorMechanism;renderBehaviorLayer(cyberRenderedEvents,cyberFocusEvents());writeAtlasHash();};});
 var selected=behaviorState.mechanism?mechanisms.find(function(m){return m.id===behaviorState.mechanism;}):null;
 var shown=eligible.filter(function(e){return!selected||alist(e.behavioral_mechanism_ids).includes(selected.id);}).sort(function(a,b){return(a.editorial_priority||3)-(b.editorial_priority||3)||String(b.date).localeCompare(String(a.date));});
 var limit=selected?20:12,total=shown.length;shown=shown.slice(0,limit);
 var title=document.getElementById('behavior-evidence-title');if(title)title.textContent=selected?lf(selected,'label'):tx('Опорные наблюдения','Anchor evidence');
 var count=document.getElementById('behavior-evidence-count');if(count)count.textContent=total?tx('Показано ','Showing ')+shown.length+tx(' из ',' of ')+total:tx('Нет записей в текущей выборке','No records in the current selection');
 list.innerHTML=shown.length?shown.map(behaviorEvidenceCard).join(''):'<div class="atlas-notice">'+tx('Для этого сочетания фильтров нет размеченных наблюдений.','No classified observations match this combination of filters.')+'</div>';
 bindAtlasCards(list);
 var trackNote=document.getElementById('behavior-track-note');if(trackNote)trackNote.textContent=activeTrack?lf(activeTrack,'description'):tx('Базовый вид связывает пять зон контроля; специализированная дорожка перестраивает карту по одному исследовательскому вопросу.','The base view links five control zones; a specialised track reorganises the map around one research question.');
 var claim=byClaim[CYBER_FRAMEWORK.behavior_claim_id],claimRoot=document.getElementById('behavior-claim');
 if(claimRoot&&claim){claimRoot.dataset.kind='claim';claimRoot.dataset.id=claim.id;claimRoot.innerHTML='<div><span class="behavior-claim-label">'+tx('Калиброванный тезис','Calibrated claim')+'</span><h3>'+esc(lf(claim,'title'))+'</h3><p>'+esc(lf(claim,'claim'))+'</p></div><span class="behavior-claim-status">'+esc(atlasStatusLabel(claim.status))+'</span>';bindAtlasCards(claimRoot);}
 var summary=document.getElementById('behavior-selection-summary');if(summary)summary.textContent=eligible.length+'/'+allEligible.length+' '+tx('размеченных записей в текущей кибервыборке','classified records in the current cyber selection');
}
function renderCyber(){
 var all=cyberFocusEvents(),core=cyberCoreIds(all);
 var events=all.filter(function(e){
  if(cyberState.mode==='core'&&!core.has(e.id))return false;
  if(cyberState.role&&!alist(e.cyber_role_ids).includes(cyberState.role))return false;
  if(cyberState.jurisdiction&&!alist(e.jurisdictions).includes(cyberState.jurisdiction))return false;
  if(cyberState.domain&&!alist(e.cyber_domain_ids).includes(cyberState.domain))return false;
  if(cyberState.force&&e.normative_force!==cyberState.force)return false;
  if(cyberState.stage&&e.implementation_stage!==cyberState.stage)return false;
  if(cyberState.authority&&e.delegated_authority!==cyberState.authority)return false;
  if(cyberState.principalOnly&&!['observed','evaluated'].includes(e.delegated_authority))return false;
  return true;
 });
 cyberRenderedEvents=events;syncCyberControls();
 var periods=[{id:'y2025',label:'2025'},{id:'h1',label:tx('2026 · январь–июнь','2026 · January–June')},{id:'h2',label:tx('2026 · июль–6 сентября / будущие сроки','2026 · July–6 September / future deadlines')}];
 var html='<div class="cyber-period-row"><div class="cyber-corner">'+tx('Основной домен','Primary domain')+'</div>'+periods.map(function(p){return'<div class="cyber-period">'+esc(p.label)+'<small>'+events.filter(function(e){return cyberPeriod(e)===p.id;}).length+' '+tx('записей','records')+'</small></div>';}).join('')+'</div>';
 cyberDomains().forEach(function(d){
  if(events.length && !events.some(function(e){return e.primary_domain_id===d.id;}))return;
  var ref=d.control_reference_url?'<a class="domain-reference" href="'+esc(d.control_reference_url)+'" target="_blank" rel="noopener">'+esc(d.control_reference||'ASAMM')+' · '+tx('независимый draft','independent draft')+'</a>':'';
  html+='<div class="cyber-domain-row"><div class="cyber-domain-label"><b>'+esc(lf(d,'label'))+'</b><details><summary>'+tx('Границы домена','Domain scope')+'</summary><p>'+esc(lf(d,'description'))+'</p>'+ref+'</details></div>';
  periods.forEach(function(p){var cell=events.filter(function(e){return e.primary_domain_id===d.id&&cyberPeriod(e)===p.id;});html+='<div class="cyber-cell" data-period-label="'+esc(p.label)+'"><div class="cyber-event-grid">'+(cell.length?cell.map(cyberEventCard).join(''):'<div class="cyber-empty">'+tx('Нет записей в выборке','No records in selection')+'</div>')+'</div></div>';});html+='</div>';
 });
 if(!events.length)html='<div class="atlas-notice">'+tx('Нет совпадений. Сбросьте часть фильтров или переключитесь на все факты.','No matches. Reset filters or switch to all facts.')+'</div>';
 var grid=document.getElementById('cyber-grid');grid.innerHTML=html;
 var edges=cyberDirectEdges(events);
 document.getElementById('cyber-kpis').innerHTML=[[events.length+'/'+all.length,tx('записей видно','records shown')],[edges.length,tx('явных связей между событиями','explicit event links')]].map(function(x){return'<div class="cyber-kpi"><b>'+esc(x[0])+'</b><span>'+esc(x[1])+'</span></div>';}).join('');
 bindAtlasCards(grid);bindCyberHover(grid,edges);renderBehaviorLayer(events,all);renderResilienceLayer(events,all);renderCyberThreads(events);renderCyberEdgeList(events);requestAnimationFrame(drawCyberLinks);writeAtlasHash();
}
function renderAtlasStats(){
 var hierarchy=(D.summary||{}).arc_hierarchy||{};
 document.getElementById('stats').innerHTML=[[EV.length,tx('фактов','facts')],[CLAIMS.length,tx('тезисов','claims')],[(hierarchy.core_mechanisms||ARCS.length)+' / '+ARCS.length,tx('основных / всех сюжетов','core / all story records')],[SOURCES.length,tx('URL источников','source URLs')]].map(function(x){return'<div class="stat"><b>'+esc(x[0])+'</b><span>'+esc(x[1])+'</span></div>';}).join('');
 var s=D.summary.claim_status_counts||{};
 var n=document.getElementById('claim-status-summary');if(n)n.textContent=tx('Статусы '+CLAIMS.length+' тезиса: '+(s.verified||0)+' подтверждены · '+(s.partially_verified||0)+' частично · '+(s.disputed||0)+' спорны. Это не показатель точности всех событий.', 'Status of the '+CLAIMS.length+' claims only: '+(s.verified||0)+' verified · '+(s.partially_verified||0)+' partial · '+(s.disputed||0)+' disputed. Not an accuracy score for all events.');
 var rail=document.getElementById('correction-rail');if(rail)rail.innerHTML=alist((D.presentation||{}).corrections).map(function(x){return'<p class="small">'+esc(x)+'</p>';}).join('');
 var r=document.getElementById('release-notes');if(r)r.innerHTML='<div class="release-heading">v'+esc(D.meta.version)+' · '+tx('Что изменилось','What changed')+'</div><div class="release-grid">'+alist((D.presentation||{}).release_notes).map(function(x){return'<div><b>'+esc(x.title)+'</b><p>'+esc(x.text)+'</p></div>';}).join('')+'</div>';
}
function renderDashboard(){
 document.getElementById('core-thesis').textContent=lf(byThesis.THESIS_CORE,'summary');
 document.getElementById('thesis-grid').innerHTML=THESIS.map(function(n){return'<article class="thesis-node" data-kind="thesis" data-id="'+esc(n.id)+'"><h3>'+esc(lf(n,'label'))+'</h3><p>'+esc(lf(n,'summary'))+'</p></article>';}).join('');
 renderAtlasStats();renderCapitalMix();
}
function renderOverview(){
 document.getElementById('core-thesis').textContent=lf(byThesis.THESIS_CORE,'summary');
 document.getElementById('thesis-grid').innerHTML=THESIS.map(function(n){return'<article class="card" data-kind="thesis" data-id="'+esc(n.id)+'"><h3>'+esc(lf(n,'label'))+'</h3><p class="small">'+esc(lf(n,'summary'))+'</p></article>';}).join('');
 renderAtlasStats();renderStory('overview-svg');bindAtlasCards(document.getElementById('thesis-grid'));
}
function researchMetadata(e){
 if(!e.research_track)return '';
 var labels={science:tx('Научное знание','Scientific knowledge'),medicine:tx('Медицина','Medicine'),work:tx('Труд и производство','Work and production'),education:tx('Обучение','Education')};
 var pending=/pending|discrepancy/.test(e.research_review_status||'');
 var method=e.research_evidence_kind||'';
 var methodLabel=/randomized/.test(method)?tx('Рандомизированное исследование или сообщение о нём','Randomized study or a report of one'):/observational|survey|bibliometric|metascience|field_study/.test(method)?tx('Наблюдения или опрос; ограничения причинного вывода указаны в карточке','Observational study or survey; causal limits are stated in the record'):/report|disclosure|company|operator|infrastructure|policy|access/.test(method)?tx('Раскрытие, документация или сообщение участника','Disclosure, documentation or participant report'):tx('Исследование; метод и границы результата указаны в карточке','Research; methods and limits are stated in the record');
 var html='<section class="block research-metadata"><h3>'+esc(labels[e.research_track])+'</h3><p>'+esc(methodLabel)+'</p>';
 if(pending)html+='<p class="atlas-notice">'+tx('Проверка ограничена: полный методический разбор не завершён или источники расходятся. Подробности указаны в оговорках.','Limited review: full methods review is pending or sources disagree. See the caveats.')+'</p>';
 if(e.date_basis==='source_observation_not_publication')html+='<p class="atlas-notice">'+tx('Дата на шкале обозначает наблюдение страницы. Дата публикации не установлена.','The timeline date records observation of the page. Publication date is unknown.')+'</p>';
 if(e.research_revision_date)html+='<p>'+tx('Обновление исследования: ','Study revision: ')+esc(e.research_revision_date)+'. '+esc(lf(e,'date_note'))+'</p>';
 if(e.geo_roles){
  var g=e.geo_roles, countryNames=function(codes){return alist(codes).map(function(code){try{return new Intl.DisplayNames([ATLAS_RU?'ru':'en'],{type:'region'}).of(code);}catch(_){return code;}}).join(' · ');};
  var rows=[[tx('Организации','Organizations'),alist(g.developer_organizations).join(' · ')],[tx('Аффилиации разработчиков','Developer affiliations'),countryNames(g.developer_country_codes)],[tx('Где проверяли','Validation locations'),countryNames(g.validation_country_codes)],[tx('Модели и методы','Models and methods'),alist(g.upstream_models).join(' · ')]];
  html+='<details class="research-geography"><summary>'+tx('География и условия доступа','Geography and access terms')+'</summary><dl class="behavior-metadata-grid">'+rows.filter(function(x){return x[1];}).map(function(x){return'<div><dt>'+esc(x[0])+'</dt><dd>'+esc(x[1])+'</dd></div>';}).join('')+'</dl><p>'+esc(lf(g,'access_notes'))+'</p><p class="small">'+esc(lf(g,'interpretation_limit'))+'</p></details>';
 }
 if(lf(e,'mechanism'))html+='<details><summary>'+tx('Связь с рамкой: интерпретация','Framework connection: interpretation')+'</summary><p>'+esc(lf(e,'mechanism'))+'</p></details>';
 if(alist(e.historical_versions).length)html+='<details><summary>'+tx('Предыдущая версия исследования','Previous study version')+'</summary>'+e.historical_versions.map(function(v){return'<p><b>'+esc(v.date)+'</b> '+esc(lf(v,'summary'))+'</p>';}).join('')+'</details>';
 return html+'</section>';
}
function legalPhaseLabel(phase){
 var labels={complaint_filed:['Иск подан; решение по требованиям в проверенных источниках не установлено','Complaint filed; no grant of relief established in reviewed sources'],remedies_order:['Судебные меры предписаны','Remedies ordered'],implementation_report:['Отчёт об исполнении','Implementation report'],district_court_ruling:['Решение окружного суда','District court ruling'],appellate_ruling:['Апелляционное решение','Appellate ruling'],first_instance_nonfinal:['Первая инстанция; решение не окончательное','First instance; judgment not final'],appeal_pending:['Обжалование продолжается','Appeal pending'],historical_ruling:['Историческое решение; полный ход дела не отслежен','Historical ruling; full case history not tracked'],historical_order_vacated:['Исторический приказ отменён','Historical order vacated']};
 Object.assign(labels,{advocate_general_opinion:['Заключение генерального адвоката; не решение суда','Opinion of the Advocate General; not a judgment'],upheld:['Решение оставлено в силе','Judgment upheld'],effective_judgment:['Решение вступило в силу','Judgment in force'],cassation_refusal:['Кассация сохранила отказ в иске','Dismissal upheld on cassation'],approved_settlement:['Мировое соглашение утверждено','Settlement approved'],interim_refused:['В обеспечительной мере отказано','Interim relief denied'],interim_order:['Временный судебный приказ','Interim order'],judicial_guidance:['Руководство для судов, не решение по делу','Judicial guidance, not a case ruling'],regional_rights_judgment:['Решение международного суда','International court judgment']});
 var value=labels[phase];return value?tx(value[0],value[1]):tx('Стадия не установлена','Stage not established');
}
function legalMetadata(e){
 var p=e.legal_proceeding;if(!p)return '';
 if(p.phase==='judicial_guidance')return '<section class="block legal-metadata"><h3>'+esc(legalPhaseLabel(p.phase))+'</h3><p>'+esc(p.court)+'</p><p>'+esc(lf(p,'outcome'))+'</p></section>';
 return '<section class="block legal-metadata"><h3>'+tx('Судебное производство','Legal proceedings')+'</h3><p><b>'+esc(legalPhaseLabel(p.phase))+'</b></p><p>'+esc([p.court,p.case_number].filter(Boolean).join(' · '))+'</p><dl><dt>'+tx('Требования','Requested relief')+'</dt><dd>'+esc(lf(p,'relief_requested'))+'</dd><dt>'+tx('Установленный результат','Established outcome')+'</dt><dd>'+esc(lf(p,'outcome'))+'</dd></dl><p class="small">'+tx('Срез источников: ','Sources reviewed as of: ')+esc(p.status_as_of)+'. '+(p.implementation_evidence==='not_applicable'?tx('Предписания об исполнении нет.','No implementation order.'):p.implementation_evidence==='not_independently_established'?tx('Фактическое исполнение независимо не установлено.','Implementation not independently established.'):esc(lf(p,'implementation_note')||''))+'</p></section>';
}
function metadataBlock(e){
 var html=legalMetadata(e)+researchMetadata(e);
 if(e.primary_domain_id){
  html+='<section class="block governance-card"><h3>'+tx('Тип, сила и область применения','Type, force and scope')+'</h3><dl class="governance-grid">';
  [[tx('Документ / событие','Document / event'),vocab('artifact_kinds',e.artifact_kind)],[tx('Нормативная сила','Normative force'),vocab('normative_forces',e.normative_force)],[tx('Стадия','Stage'),vocab('implementation_stages',e.implementation_stage)],[tx('Основной домен','Primary domain'),lf(cyberDomainMeta(e.primary_domain_id),'label')]].forEach(function(x){html+='<div><dt>'+esc(x[0])+'</dt><dd>'+esc(x[1])+'</dd></div>';});
  html+='</dl><p><b>'+tx('Сфера: ','Scope: ')+'</b>'+esc(lf(e,'scope'))+'</p><p><b>'+tx('Роли ИИ: ','AI roles: ')+'</b>'+esc(alist(e.cyber_role_ids).map(function(id){return lf(cyberRoleMeta(id),'label');}).join(' · ')||tx('Не установлены для контекстной записи','Not established for this context record'))+'</p><p>'+esc(lf(e,'role_basis'))+'</p><p><b>'+tx('Делегирование: ','Delegation: ')+'</b>'+esc(vocab('delegated_authority_states',e.delegated_authority))+'</p>';
  if(e.intended_normative_force)html+='<p class="atlas-notice">'+tx('Предлагаемая сила (не действующая): ','Intended force (not current): ')+esc(vocab('normative_forces',e.intended_normative_force))+'</p>';
  html+='<details><summary>'+tx('Редакционная разметка и отбор','Editorial classification and selection')+'</summary><p>'+esc(lf(e,'editorial_rationale'))+'</p><p class="small">'+tx('Разметка пересмотрена по сохранённым свидетельствам; это не новый независимый фактчек всех первоисточников.','Classification reviewed against stored evidence; this is not a fresh independent fact-check of every source.')+'</p></details></section>';
 }
 if(alist(e.behavioral_mechanism_ids).length){
  var valueLabels=function(group,values){return alist(values).map(function(id){var m=behaviorMeta(group,id);if(m)return lf(m,'label');if(group==='evidence_contexts')return atlasEvidenceContextLabel(id);return String(id||'').replace(/_/g,' ');}).filter(Boolean).join(' · ');};
  var rows=[
   [tx('Масштаб','Scale'),valueLabels('subdomains',e.cyber_subdomain_ids)],
   [tx('Механизмы','Mechanisms'),valueLabels('behavioral_mechanisms',e.behavioral_mechanism_ids)],
   [tx('Что установлено','What is established'),valueLabels('behavioral_statuses',e.behavioral_status)],
   [tx('Контекст','Evidence context'),valueLabels('evidence_contexts',e.evidence_context)],
   [tx('Популяция агентов','Agent population'),valueLabels('agent_population_scopes',e.agent_population_scope)],
   [tx('Общая записываемая среда','Shared writable state'),valueLabels('shared_writable_states',e.shared_writable_state)],
   [tx('Цель контроля','Oversight target'),valueLabels('oversight_targets',e.oversight_target)],
   [tx('Основание вывода о мотивации','Basis for motive inference'),valueLabels('motivation_bases',e.motivation_basis)],
   [tx('Исследовательская дорожка','Research track'),valueLabels('behavior_tracks',e.behavior_track_ids)],
   [tx('Происхождение поведения','Behaviour origin'),valueLabels('behavior_origins',e.behavior_origin)],
   [tx('Перед кем скрывается','Concealment target'),valueLabels('concealment_targets',e.concealment_targets)],
   [tx('Носитель преемственности','Persistence medium'),valueLabels('persistence_media',e.persistence_media)],
   [tx('Источник цели','Objective source'),valueLabels('goal_sources',e.goal_source)]
  ].filter(function(row){return row[1];});
  html+='<section class="block behavior-metadata"><h3>'+tx('Поведение, контроль и автономия','Behaviour, control and autonomy')+'</h3><dl class="behavior-metadata-grid">'+rows.map(function(row){return'<div><dt>'+esc(row[0])+'</dt><dd>'+esc(row[1])+'</dd></div>';}).join('')+'</dl>'+(e.evidence_method?'<p class="small"><b>'+tx('Метод: ','Method: ')+'</b>'+esc(String(e.evidence_method).replace(/_/g,' '))+'</p>':'')+'</section>';
 }
 var st=stateObservation(e);if(st){html+='<section class="block state-card"><h3>'+tx('Уточнение · ','Update · ')+esc(st.date)+'</h3><p>'+esc(st.summary)+'</p><p class="small">'+tx('Исходное событие: ','Original event: ')+esc(e.date)+'. '+esc(st.note)+'</p></section>';}
 html+=resilienceMetadata(e);
 if(alist(e.mechanism_effects).length)html+='<section class="block effect-card"><h3>'+tx('Эффект на конкретный механизм','Effect on a specific mechanism')+'</h3>'+e.mechanism_effects.map(function(x){return'<p><b>'+esc(relationLabel(x.direction))+' · '+esc(x.actor)+'</b></p><p>'+esc(lf(x,'interpretation'))+'</p>';}).join('')+'<p class="small">'+tx('Редакционная интерпретация, не измеренный причинный эффект.','Editorial interpretation, not a measured causal effect.')+'</p></section>';
 if(e.actor_classification_status==='review_required')html+='<section class="block atlas-notice"><h3>'+tx('Актор требует уточнения','Actor needs review')+'</h3><p>'+esc(alist(e.actor_unclassified).join(' · '))+'</p><p>'+tx('Исходная метка сохранена и доступна поиском и фильтром «Не разобраны». Организация не угадана автоматически.','The raw label is searchable and included in the unresolved filter. No organisation was guessed.')+'</p></section>';
 return html;
}
function openDetail(k,id,options){
 if(k==='event')id=canonicalEventId(id);
 if(ATLAS_RU&&k==='check')k='claimCheck';if(!ATLAS_RU&&k==='claimCheck')k='check';
 var maps={event:byEvent,arc:byArc,edge:byEdge,claim:byClaim,claimCheck:byCheck,check:byCheck,thesis:byThesis,counterargument:byCounter,gap:byGap};
 if(maps[k]&&!maps[k][id])return;
 if(!currentDetail)atlasReturnFocus=document.activeElement;
 _legacyOpenDetail(k,id,options);
 if(!currentDetail)return;
 var root=document.getElementById('detail'),h=root.querySelector('h2');if(h){h.id='detail-title';if(k==='event')h.insertAdjacentHTML('afterend',metadataBlock(byEvent[id]));}
 var link=ATLAS_RU?detailLink:linkButton;
 if(k==='arc'&&alist(byArc[id].context_nodes).length)root.insertAdjacentHTML('beforeend','<section class="block historical-context"><h4>'+tx('Исторические предпосылки вне периода','Historical context outside this period')+'</h4>'+byArc[id].context_nodes.map(link).join(' ')+'</section>');
 if(k==='event'){
  var event=byEvent[id],review=event.audit_actor_types;
  if(alist(event.alias_event_ids).length)root.insertAdjacentHTML('beforeend','<section class="block alias-provenance"><h4>'+tx('Объединённая запись','Consolidated record')+'</h4><p>'+esc(lf(event,'dedupe_note'))+'</p><code>'+esc(event.alias_event_ids.join(', '))+'</code></section>');
  if(alist(event.context_arc_ids).length)root.insertAdjacentHTML('beforeend','<section class="block context-arcs"><h4>'+tx('Контекстные связи','Contextual associations')+'</h4>'+event.context_arc_ids.map(link).join(' ')+'</section>');
  if(review&&review.status!=='resolved')root.insertAdjacentHTML('beforeend','<section class="block actor-review"><h4>'+tx('Тип актора требует уточнения','Actor type needs review')+'</h4><p>'+esc(alist(review.unresolved_entities).join(' · ')||tx('В справочнике этой карточки нет именованного актора.','This record has no named actor in its entity registry.'))+'</p></section>');
 }
 bindAtlasCards(root);
 var modal=document.getElementById('modal');modal.setAttribute('aria-hidden','false');document.body.style.overflow='hidden';
 var drawer=modal.querySelector('.drawer');drawer.setAttribute('role','dialog');drawer.setAttribute('aria-modal','true');drawer.setAttribute('aria-labelledby','detail-title');drawer.scrollTop=0;
 writeAtlasHash();
 var copy=document.getElementById('copy-record-link');if(copy)copy.disabled=false;
 var focus=modal.querySelector('button[data-close]');if(focus)focus.focus({preventScroll:true});
}
function closeDetail(){var had=!!currentDetail;_legacyCloseDetail();document.body.style.overflow='';document.getElementById('modal').setAttribute('aria-hidden','true');writeAtlasHash();if(had&&atlasReturnFocus&&atlasReturnFocus.isConnected)atlasReturnFocus.focus({preventScroll:true});}
function switchTab(id){if(!document.getElementById('view-'+id))return;_legacySwitchTab(id);if(typeof syncLensNavigation==='function')syncLensNavigation(id);writeAtlasHash();}
function filterMap(){return {'filter-jurisdiction':'jurisdiction','filter-actor':'actor','filter-family':'family','filter-lane':'lane','filter-layer':'layer','filter-year':'year','filter-arc':'arc','filter-relation':'relation','filter-status':'status','filter-confidence':'confidence','filter-region':'region','filter-location':'location','filter-institution':'institution','filter-geo-context':'geoContext','filter-geo-scope':'geoScope','filter-actor-type':'actorType','filter-actor-jurisdiction':'actorJurisdiction','filter-source':'source'};}
function activeFacts(){return ATLAS_RU?catalogState:factState;}
function atlasStateGroups(){return [['c.',cyberState],['b.',behaviorState],['r.',resilienceState],['f.',activeFacts()],['g.',graphState],['s.',lensState]];}
function atlasLanguageParams(params,ru){
 var p=new URLSearchParams(params),nativeKey=ru?'f.lane':'f.layer',otherKey=ru?'f.layer':'f.lane';
 if(!p.has(nativeKey)&&p.has(otherKey))p.set(nativeKey,p.get(otherKey));p.delete(otherKey);
 var tab=p.get('tab');if(ru&&tab==='facts')p.set('tab','catalog');if(!ru&&tab==='catalog')p.set('tab','facts');if(ru&&tab==='overview')p.set('tab','story');
 if(ru&&p.get('kind')==='check')p.set('kind','claimCheck');if(!ru&&p.get('kind')==='claimCheck')p.set('kind','check');
 return p;
}
function initAtlasNavigation(){
 var view=document.querySelector('.view.active');atlasDefaults={tab:view?view.id.slice(5):tx('story','overview'),states:{}};
 atlasStateGroups().forEach(function(pair){atlasDefaults.states[pair[0]]=Object.assign({},pair[1]);});
 document.addEventListener('change',function(e){writeAtlasHash(e.target.id==='search'?'replace':'push');});
 document.addEventListener('input',function(e){if(e.target.id==='search')writeAtlasHash('replace');});
 document.addEventListener('click',function(e){if(e.target.closest('button'))writeAtlasHash();});
 window.addEventListener('popstate',restoreAtlasHash);window.addEventListener('hashchange',restoreAtlasHash);
 atlasReady=true;restoreAtlasHash();
}
function writeAtlasHash(mode){
 if(atlasRestoring||!atlasReady)return;
 mode=mode==='replace'?'replace':'push';
 // A drawer action can change filters, close the drawer and switch tabs together.
 if(atlasHashWrite){if(mode==='push')atlasHashWrite.mode=mode;return;}
 var pending={mode:mode};atlasHashWrite=pending;
 queueMicrotask(function(){if(atlasHashWrite!==pending)return;atlasHashWrite=null;commitAtlasHash(pending.mode);});
}
function commitAtlasHash(mode){
 if(atlasRestoring||!atlasReady)return;
 var p=new URLSearchParams(),view=document.querySelector('.view.active');p.set('tab',view?view.id.slice(5):tx('story','overview'));
 atlasStateGroups().forEach(function(pair){Object.keys(pair[1]).sort().forEach(function(k){var v=pair[1][k];if(v!==''&&v!=null)p.set(pair[0]+k,String(v));});});
 if(currentDetail){p.set('kind',currentDetail.kind||currentDetail.k);p.set('id',currentDetail.id);if((currentDetail.kind||currentDetail.k)==='event')p.set('event',currentDetail.id);}
 var hash='#'+p.toString(),saved={hash:hash,detailHistory:detailHistory.map(function(item){return Object.assign({},item);})};
 try{
  if(location.hash!==hash)history[mode==='replace'?'replaceState':'pushState'](Object.assign({},history.state,{atlasNavigation:saved}),'',hash);
  else if(JSON.stringify(history.state&&history.state.atlasNavigation)!==JSON.stringify(saved))history.replaceState(Object.assign({},history.state,{atlasNavigation:saved}),'',hash);
  atlasAppliedHash=hash;
 }catch(e){console.warn('Atlas navigation history could not be updated.',e);}
 document.querySelectorAll('a[data-language-link]').forEach(function(a){var base=(a.getAttribute('href')||'').split('#')[0],ru=base.split('?')[0].endsWith('ai-power-atlas-ru.html');a.setAttribute('href',base+'#'+atlasLanguageParams(p,ru).toString());});
}
function restoreAtlasHash(event){
 if(event&&location.hash===atlasAppliedHash)return;
 atlasHashWrite=null;atlasRestoring=true;
 var raw=location.hash.slice(1),p=new URLSearchParams(raw.includes('=')?raw:'');if(raw&&!raw.includes('='))p.set('tab',raw);p=atlasLanguageParams(p,ATLAS_RU);
 var tab=p.get('tab')||atlasDefaults.tab,saved=history.state&&history.state.atlasNavigation;
 if(!document.getElementById('view-'+tab))tab=atlasDefaults.tab;
 atlasStateGroups().forEach(function(pair){var defaults=atlasDefaults.states[pair[0]];Object.keys(defaults).forEach(function(k){var key=pair[0]+k,v=p.has(key)?p.get(key):defaults[k];pair[1][k]=typeof defaults[k]==='boolean'?(p.has(key)?v==='true':v):v;});});
 if(!p.has('s.period')&&lensState.view==='courts')lensState.period='all';
 if(!p.has('s.active')&&p.has('s.view'))lensState.active='lenses';
 var map=filterMap(),f=activeFacts();Object.keys(map).forEach(function(id){var n=document.getElementById(id);if(n)n.value=f[map[id]]||'';});
 var search=document.getElementById('search');if(search)search.value=f.q||'';
 ['family','arc','relation'].forEach(function(k){var n=document.getElementById(k+'-select');if(n)n.value=graphState[k]||'';});
 syncGraphControls();renderRecipes();
 syncCyberControls();if(ATLAS_RU){renderCatalog();renderStoryMap();}else{renderFacts();renderStory('story-svg');renderStory('overview-svg');}
 renderCyber();
 renderLens();
 switchTab(tab);
 var id=p.get('event')||p.get('id'),kind=p.get('event')?'event':p.get('kind');
 // URL restoration must not inherit a previous drawer or its internal Back chain.
 if(currentDetail)closeDetail();detailHistory=[];
 if(id&&kind){if(saved&&saved.hash===location.hash&&Array.isArray(saved.detailHistory))detailHistory=saved.detailHistory.map(function(item){return Object.assign({},item);});openDetail(kind,id,{replace:true});if(!currentDetail)detailHistory=[];}
 atlasRestoring=false;commitAtlasHash('replace');
}
function initAtlasReview(){
 initLenses();
 var actor=document.getElementById('filter-actor');
 if(actor&&!actor.querySelector('[value="__unresolved__"]'))actor.insertAdjacentHTML('beforeend','<option value="__unresolved__">'+tx('Не разобраны · ','Unresolved · ')+(D.classificationReviewQueue||[]).length+'</option>');
 var notice=document.getElementById('actor-review-notice');if(notice)notice.innerHTML=tx('Неразобранные исходные обозначения: ','Unresolved raw labels: ')+(D.classificationReviewQueue||[]).length+'. '+tx('Они сохранены в поиске и отдельном фильтре, а не исключены из набора.','They remain searchable and have a dedicated filter rather than disappearing.');
 renderChronologyUpdates();
 var modal=document.getElementById('modal'),tools=modal.querySelector('.drawer-tools');var btn=document.createElement('button');btn.type='button';btn.id='copy-record-link';btn.className=tx('ghost-btn','btn');btn.textContent=tx('Ссылка на запись','Copy record link');btn.onclick=async function(){var u=location.href;try{await navigator.clipboard.writeText(u);btn.textContent=tx('Скопировано','Copied');}catch(e){var box=document.getElementById('permalink-fallback');if(!box){box=document.createElement('input');box.id='permalink-fallback';box.readOnly=true;box.setAttribute('aria-label',tx('Постоянная ссылка','Permalink'));tools.after(box);}box.value=u;box.focus();box.select();}setTimeout(function(){btn.textContent=tx('Ссылка на запись','Copy record link');},1500);};tools.insertBefore(btn,tools.lastElementChild);
 document.querySelectorAll('a[href$="ai-power-atlas.html"],a[href$="ai-power-atlas-ru.html"]').forEach(function(a){a.dataset.languageLink='1';});
 document.addEventListener('keydown',function(e){if(e.key!=='Tab'||!currentDetail)return;var nodes=Array.from(modal.querySelectorAll('button:not([disabled]),a[href],input,[tabindex="0"]')).filter(function(n){return n.getClientRects().length;});if(!nodes.length)return;var first=nodes[0],last=nodes[nodes.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}});
 initAtlasNavigation();
}


function resMeta(group,id){return alist(CYBER_FRAMEWORK[group]).find(function(x){return x.id===id;});}
function renderResilienceLayer(events,all){
 var box=document.getElementById('resilience-section');if(!box)return;
 var tracks=alist(CYBER_FRAMEWORK.resilience_tracks);
 if(!tracks.some(function(t){return t.id===resilienceState.track;}))resilienceState.track=tracks.length?tracks[0].id:'';
 var selected=tracks.find(function(t){return t.id===resilienceState.track;});
 var tagged=events.filter(function(e){return alist(e.resilience_track_ids).length;});
 var shown=tagged.filter(function(e){return alist(e.resilience_track_ids).includes(resilienceState.track);}).sort(function(a,b){return (a.editorial_priority||2)-(b.editorial_priority||2)||String(b.date).localeCompare(String(a.date));});
 box.open=!!resilienceState.open;
 var count=document.getElementById('resilience-count');count.textContent=tagged.length+' / '+all.filter(function(e){return alist(e.resilience_track_ids).length;}).length;
 document.getElementById('resilience-note').textContent=lf(CYBER_FRAMEWORK,'resilience_note');
 document.getElementById('resilience-tracks').innerHTML=tracks.map(function(t){var n=tagged.filter(function(e){return alist(e.resilience_track_ids).includes(t.id);}).length;return '<button type="button" class="resilience-track'+(resilienceState.track===t.id?' active':'')+'" data-resilience-track="'+esc(t.id)+'" aria-pressed="'+String(resilienceState.track===t.id)+'"><b>'+esc(lf(t,'label'))+'</b><span>'+n+' '+tx('записей','records')+'</span></button>';}).join('');
 document.getElementById('resilience-tracks').querySelectorAll('[data-resilience-track]').forEach(function(n){n.onclick=function(){resilienceState.track=n.dataset.resilienceTrack;resilienceState.open=true;renderResilienceLayer(cyberRenderedEvents,cyberFocusEvents());writeAtlasHash();};});
 document.getElementById('resilience-description').textContent=selected?lf(selected,'description'):'';
 var claimIds=selected&&alist(selected.claim_ids).length?selected.claim_ids:[CYBER_FRAMEWORK.resilience_claim_id];
 document.getElementById('resilience-claim').innerHTML=claimIds.map(function(id){var claim=alist(D.claims).find(function(c){return c.id===id;});if(!claim)return '';return '<button type="button" class="resilience-claim" data-kind="claim" data-id="'+esc(id)+'">'+tx('Тезис: ','Claim: ')+esc(lf(claim,'title'))+'</button>';}).join('');
 var cards=document.getElementById('resilience-events');
 cards.innerHTML=shown.length?shown.map(function(e){var m=resMeta('defense_evidence_kinds',e.defense_evidence_kind);return '<article class="resilience-evidence-card" data-kind="event" data-id="'+esc(e.id)+'"><div class="resilience-card-meta"><time>'+esc(e.date)+'</time><span>'+esc(m?lf(m,'label'):tx('Ранее проверенная запись','Previously reviewed record'))+'</span></div><h4>'+esc(e.title)+'</h4><p>'+esc(lf(e,'summary'))+'</p><small>'+esc(vocab('implementation_stages',e.implementation_stage))+(stateObservation(e)?' · '+tx('обновлено наблюдением ','state observed ')+esc(stateObservation(e).date):'')+(e.editorial_priority===3?' · '+tx('предыстория','historical context'):'')+(e.date_basis==='observation_date_publication_unknown'?' · '+tx('дата наблюдения','observation date'):'')+'</small></article>';}).join(''):'<p class="atlas-notice">'+tx('В этой дорожке нет совпадений с верхними фильтрами.','This track has no matches under the current filters.')+'</p>';
 box.ontoggle=function(){if(resilienceState.open!==box.open){resilienceState.open=box.open;writeAtlasHash();}};
 bindAtlasCards(cards);bindAtlasCards(document.getElementById('resilience-claim'));
}
function resilienceMetadata(e){
 if(!alist(e.resilience_track_ids).length)return '';
 var tracks=alist(e.resilience_track_ids).map(function(id){var m=resMeta('resilience_tracks',id);return m?lf(m,'label'):id;});
 var m=resMeta('defense_evidence_kinds',e.defense_evidence_kind);
 var h='<section class="block resilience-metadata"><h3>'+tx('Защитный цикл и устойчивость','Defensive lifecycle and resilience')+'</h3><p>'+esc(tracks.join(' · '))+'</p>';
 if(m)h+='<p><b>'+tx('Тип свидетельства: ','Evidence kind: ')+'</b>'+esc(lf(m,'label'))+'</p>';
 if(alist(e.defense_stage_ids).length){h+='<p><b>'+tx('Предмет свидетельства: ','Evidence concerns: ')+'</b>'+esc(e.defense_stage_ids.map(function(id){var st=resMeta('defense_stages',id);return st?lf(st,'label'):id;}).join(' · '))+'</p><p class="small">'+tx('Теги этапов не означают, что все результаты уже достигнуты; читайте стадию, сферу и ограничения.','Stage tags do not mean every outcome has been achieved; read implementation stage, scope and limitations.')+'</p>';}
 if(e.date_basis==='observation_date_publication_unknown')h+='<p class="atlas-notice">'+tx('6 сентября — дата наблюдения страницы. Дата спринта и первой публикации не установлена.','6 September is the page-observation date. The sprint and first-publication dates are not established.')+'</p>';
 if(e.pipeline_semantics&&e.pipeline_semantics.sequential_funnel===false)h+='<p class="atlas-notice">'+tx('Не последовательная воронка: проверенная ветка и прямая передача мейнтейнерам различаются. 91,4% — только проверенный поднабор; ответы мейнтейнеров не равны подтверждениям, upstream не равен установке.','Not a sequential funnel: the reviewed route differs from direct maintainer disclosure. 91.4% applies only to the reviewed subset; replies are not validation, and upstream fixes are not deployment.')+'</p>';
 if(alist(e.pipeline_metrics).length)h+='<div class="resilience-metrics">'+e.pipeline_metrics.map(function(v){return '<div class="resilience-metric"><strong>'+esc(v.value)+'</strong><b>'+esc(lf(v,'label'))+'</b><small>'+esc(v.as_of)+' · '+esc(lf(v,'unit'))+'</small><p>'+esc(lf(v,'population'))+'</p><a href="'+esc(v.source_url)+'" target="_blank" rel="noopener">'+tx('Источник','Source')+'</a></div>';}).join('')+'</div>';
 h+='<p class="small">'+tx('Проверенная находка ≠ принятый патч ≠ выпуск ≠ установка ≠ восстановленная услуга.','Validated finding ≠ accepted patch ≠ release ≠ deployment ≠ restored service.')+'</p></section>';
 return h;
}

function stateObservation(event){
 var raw=event.current_state,object=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:null;
 var summary=object?lf(object,'summary'):lf(event,'current_state');
 if(typeof summary!=='string'||!summary.trim())return null;
 return {event:event,date:(object?object.observed_at:event.current_state_as_of)||'',title:(object&&lf(object,'title'))||event.title,summary:summary,
  note:(object&&lf(object,'date_note'))||tx('Дата уточнения не заменяет дату исходного события.','The update date does not replace the original event date.')};
}
function renderChronologyUpdates(){
 var box=document.getElementById('state-observations');
 if(box){
  var updates=EV.map(stateObservation).filter(Boolean).sort(function(a,b){return b.date.localeCompare(a.date)||a.event.id.localeCompare(b.event.id);});
  box.innerHTML=updates.map(function(s){return '<article class="block state-card" data-kind="event" data-id="'+esc(s.event.id)+'"><h3><time>'+esc(s.date||tx('Дата не установлена','Date unknown'))+'</time> · '+esc(s.title)+'</h3><p>'+esc(s.summary)+'</p><p class="small">'+tx('Исходное событие: ','Original event: ')+esc(s.event.date)+'. '+esc(s.note)+'</p></article>';}).join('');
  bindAtlasCards(box);
 }
 var recent=document.getElementById('recent-events');if(!recent)return;
 var events=EV.slice().sort(function(a,b){return String(b.date).localeCompare(String(a.date))||a.id.localeCompare(b.id);}),limit=24;
 function draw(){
  recent.innerHTML=events.slice(0,limit).map(function(e){return '<button type="button" class="chronology-row" data-kind="event" data-id="'+esc(e.id)+'"><time>'+esc(e.date)+'</time><span>'+esc(e.title)+'</span></button>';}).join('');bindAtlasCards(recent);
  var more=document.getElementById('recent-more');if(more){more.hidden=limit>=events.length;more.textContent=tx('Показать ещё 24','Show 24 more')+' · '+Math.min(limit,events.length)+' / '+events.length;more.onclick=function(){limit+=24;draw();};}
 }
 draw();
}

// Piecewise time is linear inside each labelled segment; the latest year has four wider quarters.
function atlasTimeAxis(minYear,maxYear,left,right){
 var segments=[],span=maxYear-minYear;
 function add(start,end,label,weight){segments.push({start:start,end:end,label:label,weight:weight});}
 if(span>3){add(Date.UTC(minYear,0,1),Date.UTC(maxYear-3,0,1),String(minYear)+'–'+String(maxYear-4).slice(2),1.25);}
 for(var year=Math.max(minYear,maxYear-3);year<maxYear;year++)add(Date.UTC(year,0,1),Date.UTC(year+1,0,1),String(year),.85);
 for(var q=0;q<4;q++)add(Date.UTC(maxYear,q*3,1),Date.UTC(maxYear,(q+1)*3,1),String(maxYear)+' '+tx(['I','II','III','IV'][q],'Q'+(q+1)),2.2);
 var total=segments.reduce(function(n,s){return n+s.weight;},0),cursor=left;
 segments.forEach(function(s){s.x0=cursor;s.x1=cursor+(right-left)*s.weight/total;cursor=s.x1;});
 function x(date){
  var value=String(date||''),time=Date.UTC(Number(value.slice(0,4))||minYear,(Number(value.slice(5,7))||1)-1,Number(value.slice(8,10))||1);
  var s=segments.find(function(item){return time>=item.start&&time<item.end;})||(time<segments[0].start?segments[0]:segments[segments.length-1]);
  return Math.max(left,Math.min(right,s.x0+(time-s.start)/(s.end-s.start)*(s.x1-s.x0)));
 }
 return {segments:segments,x:x,left:left,right:right};
}
function storyDateX(date,minYear,maxYear,startX,endX){return atlasTimeAxis(minYear,maxYear,startX,endX).x(date);}
function timeAxisSvg(axis,top,bottom){
 return axis.segments.map(function(s,i){return '<rect class="time-segment" x="'+s.x0.toFixed(2)+'" y="'+top+'" width="'+(s.x1-s.x0).toFixed(2)+'" height="'+(bottom-top)+'" fill="'+(i%2?'#edf3f8':'#fafbfc')+'" opacity=".55"/><line class="story-grid" x1="'+s.x0.toFixed(2)+'" y1="'+top+'" x2="'+s.x0.toFixed(2)+'" y2="'+bottom+'"/><text class="time-label" text-anchor="middle" x="'+((s.x0+s.x1)/2).toFixed(2)+'" y="'+(top-10)+'">'+esc(s.label)+'</text>';}).join('');
}
function packDatedFacts(events,axis,gap){
 var ends=[],points=events.slice().sort(function(a,b){return String(a.date).localeCompare(String(b.date))||a.id.localeCompare(b.id);}).map(function(event){
  var x=axis.x(event.date),level=ends.findIndex(function(previous){return x-previous>=gap;});
  if(level<0)level=ends.length;
  ends[level]=x;return {event:event,x:x,level:level};
 });
 return {points:points,levels:Math.max(1,ends.length)};
}
function packedLevelOffset(level){return level===0?0:Math.ceil(level/2)*(level%2?-1:1);}
function renderLayerTimeline(){
 var svg=document.getElementById('timeline-svg');if(!svg)return;
 var bounds=storyBounds(),width=1400,left=310,right=width-30,axis=atlasTimeAxis(bounds.min,bounds.max,left,right),cursor=70;
 var rows=alist(D.visualLanes).map(function(lane){
  var facts=EV.filter(function(e){return alist(e.stack_layer).includes(lane.id);}),layout=packDatedFacts(facts,axis,16),height=Math.max(82,layout.levels*16+28);
  var row={lane:lane,layout:layout,top:cursor,height:height,y:cursor+height/2};cursor+=height;return row;
 });
 var height=cursor+20;svg.setAttribute('viewBox','0 0 '+width+' '+height);
 var out=timeAxisSvg(axis,50,height-20);
 rows.forEach(function(row){
  var label=ATLAS_RU?laneLabelRu(row.lane):laneLabel(row.lane.id);
  out+='<line class="axis" x1="'+left+'" y1="'+row.y+'" x2="'+right+'" y2="'+row.y+'"/>';
  out+='<foreignObject x="18" y="'+(row.y-28)+'" width="272" height="70"><div xmlns="http://www.w3.org/1999/xhtml" class="timeline-lane-label">'+esc(label)+'<small>'+row.layout.points.length+' '+tx('событий','events')+'</small></div></foreignObject>';
  row.layout.points.forEach(function(p){var e=p.event,y=row.y+packedLevelOffset(p.level)*16;
   out+='<circle class="timeline-dot '+esc(confidenceClass(e.confidence))+'" data-kind="event" data-id="'+esc(e.id)+'" data-lane="'+esc(row.lane.id)+'" data-date="'+esc(e.date)+'" cx="'+p.x.toFixed(2)+'" cy="'+y.toFixed(2)+'" r="6"><title>'+esc(e.date+' · '+e.title)+'</title></circle>';
  });
 });
 svg.innerHTML=out;bindAtlasCards(svg);if(ATLAS_RU)bindSvgTooltips(svg);
}
function claimEvidenceSections(claim,link){
 return [['supporting_evidence',tx('Связанные свидетельства','Linked evidence')],['qualifying_evidence',tx('Уточнения и ограничения','Qualifying evidence')]].map(function(pair){
  var ids=alist(claim[pair[0]]);return ids.length?'<section class="block '+pair[0]+'"><h4>'+pair[1]+'</h4>'+ids.map(link).join(' ')+'</section>':'';
 }).join('');
}
function sourceGroupLinks(group){
 var sources=alist(group.sources),link=function(s){var label=s.title||s.name||host(s.url);return '<p>'+(s.url?'<a href="'+esc(s.url)+'" target="_blank" rel="noopener">'+esc(label)+'</a>':esc(label))+'</p>';};
 return '<div class="source-links">'+sources.slice(0,4).map(link).join('')+'</div>'+(sources.length>4?'<details class="source-more"><summary>'+tx('Ещё источники','More sources')+' · '+(sources.length-4)+'</summary><div class="source-links">'+sources.slice(4).map(link).join('')+'</div></details>':'');
}

/* Cross-cutting views reuse canonical evidence and explicit arc memberships. */
var lensState={active:'cyber',view:'knowledge',period:'recent',geo:'',context:'',track:'',bucket:'',q:'',page:'1'};
var lensPageSize=18;
function lensViews(){return alist((D.crosscuttingViews||{}).views);}
function lensDefinition(){return lensViews().find(function(v){return v.id===lensState.view;})||lensViews()[0];}
function lensTrackMatches(e,t){
 if(alist(t.legal_topics).length)return !!e.legal_proceeding&&t.legal_topics.some(function(topic){return alist(e.legal_topics).includes(topic);});
 if(t.review_tag&&alist(e.lens_tags).includes(t.review_tag))return true;
 var ids=alist(e.arcIds);
 return alist(t.arc_ids).some(function(id){return ids.includes(id);})&&alist(t.required_arc_ids).every(function(id){return ids.includes(id);})&&(!alist(t.outcome_stages).length||t.outcome_stages.includes(e.research_outcome_stage));
}
function lensTracks(e,v){return v.tracks.filter(function(t){return lensTrackMatches(e,t);});}
function lensAllEvents(v){return EV.filter(function(e){return lensTracks(e,v).length;});}
function lensQuarter(e){var m=/^(\d{4})-(\d{2})/.exec(e.date||'');return m?m[1]+'-Q'+Math.ceil(Number(m[2])/3):'';}
function lensBuckets(v){
 var years=Array.from(new Set(lensAllEvents(v).map(function(e){return String(e.date||'').slice(0,4);}))).filter(function(y){return /^\d{4}$/.test(y);}).sort();
 var latest=String(D.meta.updated_at).slice(0,4),previous=String(Number(latest)-1),out=[];
 if(lensState.period==='all')years.filter(function(y){return y<previous;}).forEach(function(y){out.push(y);});
 if(lensState.period!=='latest'&&years.includes(previous))out.push(previous);
 [1,2,3,4].forEach(function(q){out.push(latest+'-Q'+q);});
 if(lensState.period==='all')years.filter(function(y){return y>latest;}).forEach(function(y){out.push(y);});
 return out;
}
function lensBucketContains(e,b){return b.includes('-Q')?lensQuarter(e)===b:String(e.date||'').startsWith(b);}
function lensGeos(e,v){if(v&&v.id==='courts')return alist((e.legal_proceeding||{}).jurisdiction);return Array.from(new Set(alist(e.jurisdictions).concat(alist(e.regions),alist(e.geographic_scopes).filter(function(x){return x==='Global';}))));}
function lensContextLabel(id){
 var labels={governance_document:['Документ управления','Governance document'],ecosystem_measurement:['Исследование экосистемы','Ecosystem measurement'],internal_deployment:['Внутреннее внедрение','Internal deployment'],production:['Рабочая эксплуатация','Production'],training:['Обучение модели','Model training'],benchmark:['Испытание на бенчмарке','Benchmark'],evaluation:['Оценка в испытании','Evaluation'],controlled_evaluation:['Контролируемое испытание','Controlled evaluation'],'nine-country sample':['Выборка из девяти стран','Nine-country sample']};
 var value=labels[id];return value?tx(value[0],value[1]):atlasEvidenceContextLabel(id);
}
function lensFiltered(v,selection){
 var buckets=lensBuckets(v),query=lensState.q.trim().toLocaleLowerCase();
 return lensAllEvents(v).filter(function(e){
  return buckets.some(function(b){return lensBucketContains(e,b);})&&(!lensState.geo||lensGeos(e,v).includes(lensState.geo))&&
   (!lensState.context||alist(e.evidence_context).includes(lensState.context))&&
   (!query||[e.title,lf(e,'summary'),alist(e.actor_entities).join(' ')].join(' ').toLocaleLowerCase().includes(query))&&
   (!selection||!lensState.track||lensTracks(e,v).some(function(t){return t.id===lensState.track;}))&&
   (!selection||!lensState.bucket||lensBucketContains(e,lensState.bucket));
 }).sort(function(a,b){return String(b.date).localeCompare(String(a.date))||a.id.localeCompare(b.id);});
}
function lensExplicitEdges(events){
 var ids=new Set(events.map(function(e){return e.id;}));
 return EDGES.filter(function(edge){return !edge.is_auto&&ids.has(edge.source)&&ids.has(edge.target)&&edge.relation!=='part_of_arc';});
}
function lensOptions(values,label){return '<option value="">'+esc(label)+'</option>'+values.map(function(x){return '<option value="'+esc(x[0])+'">'+esc(x[1])+'</option>';}).join('');}
function initLenses(){
 if(!lensViews().length)return;
 var nav=document.querySelector('#nav [data-tab="cyber"]');
 nav.textContent=tx('Сквозные срезы','Cross-cutting views');
 nav.onclick=function(){var select=document.getElementById('lens-switch');switchTab(select.value==='cyber'?'cyber':'lenses');};
 var picker=document.createElement('label');picker.className='lens-picker';picker.innerHTML='<span>'+tx('Срез','View')+'</span><select id="lens-switch"><option value="cyber">'+tx('Киберустойчивость ИИ','AI Cyber Resilience')+'</option>'+lensViews().map(function(v){return '<option value="'+esc(v.id)+'">'+esc(lf(v,'label'))+'</option>';}).join('')+'</select>';
 document.getElementById('nav').after(picker);
 picker.querySelector('select').onchange=function(){
  if(this.value==='cyber'){switchTab('cyber');return;}
  Object.assign(lensState,{view:this.value,period:this.value==='courts'?'all':'recent',geo:'',context:'',track:'',bucket:'',page:'1'});renderLens();switchTab('lenses');
 };
 var section=document.createElement('section');section.id='view-lenses';section.className='view lens-view';
 section.innerHTML='<header class="lens-heading"><h2 id="lens-title"></h2><p id="lens-question"></p></header>'+
 '<div class="lens-filters"><label>'+tx('Период','Period')+'<select id="lens-period"><option value="recent">'+tx('Последние два года','Latest two years')+'</option><option value="latest">'+tx('Последний год','Latest year')+'</option><option value="all">'+tx('Вся хронология','Full chronology')+'</option></select></label>'+
 '<label><span id="lens-geo-label">'+tx('География события','Event geography')+'</span><select id="lens-geo"></select></label><label>'+tx('Свидетельство','Evidence')+'<select id="lens-context"></select></label>'+
 '<label>'+tx('Поиск','Search')+'<input id="lens-query" type="search"></label><button id="lens-reset" type="button">'+tx('Сбросить','Reset')+'</button></div>'+
 '<div id="lens-totals" class="lens-totals" aria-live="polite"></div><div id="lens-map" class="lens-map"></div>'+
 '<div class="lens-results-heading"><h3 id="lens-selection"></h3><button id="lens-clear" type="button">'+tx('Все темы и даты','All themes and dates')+'</button></div>'+
 '<div id="lens-records" class="lens-records"></div><div id="lens-pagination" class="lens-pagination"></div>'+
 '<details class="lens-relations"><summary id="lens-relations-title"></summary><div id="lens-relations"></div></details>';
 var main=document.querySelector('main'),footer=main.querySelector('#footer');if(footer)main.insertBefore(section,footer);else main.append(section);
 ['period','geo','context'].forEach(function(k){document.getElementById('lens-'+k).onchange=function(){lensState[k]=this.value;if(k==='period')lensState.bucket='';lensState.page='1';renderLens();writeAtlasHash();};});
 document.getElementById('lens-query').oninput=function(){lensState.q=this.value;lensState.page='1';renderLens();writeAtlasHash('replace');};
 document.getElementById('lens-reset').onclick=function(){Object.assign(lensState,{period:lensState.view==='courts'?'all':'recent',geo:'',context:'',track:'',bucket:'',q:'',page:'1'});renderLens();writeAtlasHash();};
 document.getElementById('lens-clear').onclick=function(){lensState.track='';lensState.bucket='';lensState.page='1';renderLens();writeAtlasHash();};
 renderLens();
}
function syncLensNavigation(tab){
 var select=document.getElementById('lens-switch');if(!select)return;
 if(tab==='cyber'||tab==='lenses')lensState.active=tab;
 if(!['cyber','lenses'].includes(lensState.active))lensState.active='cyber';
 if(!lensViews().some(function(v){return v.id===lensState.view;}))lensState.view=lensViews()[0].id;
 select.value=lensState.active==='lenses'?lensState.view:'cyber';
 if(tab==='lenses'){document.querySelector('#nav [data-tab="cyber"]').classList.add('active');renderLens();}
}
function renderLensMap(v,events,buckets){
 var map=document.getElementById('lens-map');
 map.innerHTML='<table class="lens-matrix"><caption>'+tx('События по темам и времени','Events by theme and date')+'</caption><thead><tr><th scope="col">'+tx('Тема','Theme')+'</th>'+buckets.map(function(b){return '<th scope="col">'+esc(b.replace('-Q',tx(' · кв. ',' · Q')))+'</th>';}).join('')+'</tr></thead><tbody>'+v.tracks.map(function(t){return '<tr><th scope="row"><button data-lens-track="'+esc(t.id)+'" style="--track-color:'+t.color+'" aria-pressed="'+(lensState.track===t.id&&!lensState.bucket)+'">'+esc(lf(t,'label'))+'</button></th>'+buckets.map(function(b){var n=events.filter(function(e){return lensTrackMatches(e,t)&&lensBucketContains(e,b);}).length,selected=lensState.track===t.id&&lensState.bucket===b;return '<td><button data-lens-track="'+esc(t.id)+'" data-lens-bucket="'+b+'" aria-label="'+esc(lf(t,'label')+' · '+b+' · '+n)+'" aria-pressed="'+selected+'" '+(!n?'disabled':'')+' style="--track-color:'+t.color+';--fill:'+Math.min(88,12+n*6)+'%"><b>'+n+'</b></button></td>';}).join('')+'</tr>';}).join('')+'</tbody></table>';
 map.querySelectorAll('[data-lens-track]').forEach(function(button){button.onclick=function(){var track=this.dataset.lensTrack,bucket=this.dataset.lensBucket||'';var same=lensState.track===track&&lensState.bucket===bucket;lensState.track=same?'':track;lensState.bucket=same?'':bucket;lensState.page='1';renderLens();writeAtlasHash();};});
 map.querySelectorAll('[data-lens-bucket]').forEach(function(button){button.dataset.periodLabel=button.dataset.lensBucket.replace('-Q',tx(' · К',' · Q'));});
}
function lensOutcomeLabel(e){
 var labels={
  worker_productivity:['Производительность работников','Worker productivity'],public_research_resource:['Открытый исследовательский ресурс','Public research resource'],research_tool_access:['Доступ к инструменту','Research tool access'],mathematical_benchmark:['Математическое испытание','Mathematical benchmark'],reported_operational_result:['Заявленный операционный результат','Reported operational result'],physical_validation:['Физическая проверка','Physical validation'],research_workflow:['Исследовательский процесс','Research workflow'],institutional_practice:['Институциональная практика','Institutional practice'],clinical_screening_endpoint:['Клинический скрининг','Clinical screening endpoint'],patient_vascular_outcome:['Сосудистые исходы пациентов','Patient vascular outcomes'],early_clinical_translation:['Ранняя клиническая проверка','Early clinical translation'],care_access:['Доступ к помощи','Care access'],patient_outcome_null:['Нулевой эффект на исходы','Null patient-outcome effect'],patient_experience:['Опыт пациентов','Patient experience'],clinical_workflow:['Клинический процесс','Clinical workflow'],patient_reported_symptoms:['Симптомы со слов пациентов','Patient-reported symptoms'],employment_hiring_distribution:['Занятость и найм','Employment and hiring'],earnings_hours_null:['Нулевой эффект на заработок и часы','Null earnings and hours effect'],team_task_performance:['Результаты командной задачи','Team task performance'],exposure_not_realized_effect:['Оценка подверженности','Estimated exposure'],reported_firm_effects_and_expectations:['Опрос: эффекты и ожидания','Survey: effects and expectations'],statistical_validation:['Статистическая проверка','Statistical validation'],candidate_catalog_not_confirmed_discoveries:['Каталог кандидатов','Candidate catalogue'],expert_reviewed_catalog_with_candidate_classes:['Каталог с экспертной проверкой','Expert-reviewed catalogue'],expert_assistance_evaluation:['Оценка помощи экспертам','Expert-assistance evaluation'],physical_source_text_recovery:['Чтение физического источника','Physical source-text recovery'],probabilistic_historical_dating:['Вероятностная датировка','Probabilistic historical dating'],historical_text_reconstruction:['Реконструкция текста','Text reconstruction'],field_validated_discovery:['Проверка в полевых условиях','Field-validated discovery'],operational_service:['Действующий сервис','Operational service'],research_validation:['Исследовательская проверка','Research validation'],forecast_validation_and_operational_service:['Прогноз и действующий сервис','Forecast validation and service'],reported_large_scale_deployment:['Заявленное масштабное внедрение','Reported large-scale deployment'],physical_lab_validation:['Лабораторный эксперимент','Physical lab validation'],experimental_control:['Экспериментальное управление','Experimental control'],computational_validation:['Вычислительная проверка','Computational validation'],computational_discovery_with_subset_lab_validation:['Поиск и частичная лабораторная проверка','Discovery and subset lab validation'],computational_validation_against_field_inventories:['Сверка с полевыми измерениями','Validation against field inventories'],retrospective_signal_detection:['Ретроспективное обнаружение','Retrospective detection'],measured_learning_outcomes:['Измеренные результаты обучения','Measured learning outcomes'],bibliometric_association:['Библиометрическая связь','Bibliometric association'],engineering_workflow:['Инженерный процесс','Engineering workflow'],reported_workload_equivalent:['Заявленный эквивалент нагрузки','Reported workload equivalent']
 };
 Object.assign(labels,{
  formal_proof_released:['Формальное доказательство опубликовано','Formal proof released'],
  formal_proof_checked:['Независимая формальная проверка','Independent formal verification'],
  reported_realized_cash_flows_and_debt_stock:['Денежные потоки и долг','Cash flows and debt'],
  tariff_approval_and_reported_effectiveness:['Тариф и условия подключения','Tariff and connection terms'],
  self_reported_firm_performance:['Показатели бизнеса со слов участников','Self-reported business outcomes'],
  job_posting_demand_not_employment:['Спрос на задания','Demand for posted tasks'],
  completed_development_tasks:['Выполненные задачи разработки','Completed development tasks'],
  application_time_and_task_activity:['Время в приложениях и задачи','Application time and tasks'],
  expert_scored_solutions_not_formal_verification:['Экспертная оценка решений','Expert-scored solutions'],
  realized_revenue_not_marketwide_sustainability:['Выручка сервиса','Service revenue'],
  estimated_referral_effect_not_revenue_loss:['Оценка поисковых переходов','Estimated search referrals'],
  historical_answer_and_attribution_quality:['Качество ответов и источников','Answer and sourcing quality'],
  released_artifacts_and_budget_matched_evaluation:['Открытые материалы и испытание','Open artifacts and evaluation'],
  reported_physical_testing_with_disputed_structure_and_novelty:['Испытание; новизна оспаривается','Testing; novelty disputed']
 });
 var value=labels[e.research_outcome_stage];return value?tx(value[0],value[1]):'';
}
function lensCard(e,v){
 var tracks=lensTracks(e,v),stage=lensOutcomeLabel(e),contexts=alist(e.evidence_context).map(lensContextLabel).join(' · ');
 var geo=lensGeos(e,v).join(' · '),caveat=lf(e,'caveat')||alist(lf(e,'caveats')).join(' ');
 return '<article class="lens-record" style="--track-color:'+tracks[0].color+'"><div class="lens-record-meta"><time>'+esc(e.date)+'</time><span>'+esc(geo||tx('География не указана','Geography unspecified'))+'</span></div>'+
 '<h4><button type="button" data-kind="event" data-id="'+esc(e.id)+'">'+esc(e.title)+'</button></h4><p>'+esc(lf(e,'safe_wording')||lf(e,'summary'))+'</p>'+
 '<div class="lens-evidence">'+esc(e.legal_proceeding?legalPhaseLabel(e.legal_proceeding.phase):stage||contexts||tx('Тип не указан','Type unspecified'))+' · '+esc(atlasStatusLabel(e.status))+'</div>'+
 (caveat?'<details><summary>'+tx('Границы результата','Scope and limitations')+'</summary><p>'+esc(caveat)+'</p></details>':'')+
 '<div class="lens-record-footer"><span>'+esc(tracks.map(function(t){return lf(t,'label');}).join(' · '))+'</span><span>'+alist(e.sources).length+' '+tx('ист.','sources')+'</span></div></article>';
}
function renderLens(){
 var root=document.getElementById('view-lenses'),v=lensDefinition();if(!root||!v)return;
 lensState.view=v.id;
 if(!v.tracks.some(function(t){return t.id===lensState.track;}))lensState.track='';
 if(!['all','recent','latest'].includes(lensState.period))lensState.period='recent';
 var buckets=lensBuckets(v);if(!buckets.includes(lensState.bucket))lensState.bucket='';
 var all=lensAllEvents(v),geos=Array.from(new Set(all.flatMap(function(e){return lensGeos(e,v);}))).sort(),contexts=Array.from(new Set(all.flatMap(function(e){return alist(e.evidence_context);}))).sort();
 if(lensState.geo&&!geos.includes(lensState.geo))lensState.geo='';
 if(lensState.context&&!contexts.includes(lensState.context))lensState.context='';
 document.getElementById('lens-geo-label').textContent=v.id==='courts'?tx('Юрисдикция суда','Court jurisdiction'):tx('География события','Event geography');
 document.getElementById('lens-geo').innerHTML=lensOptions(geos.map(function(g){return[g,g];}),tx('Все территории','All territories'));
 document.getElementById('lens-context').innerHTML=lensOptions(contexts.map(function(c){return[c,lensContextLabel(c)];}),tx('Все свидетельства','All evidence'));
 ['period','geo','context'].forEach(function(k){document.getElementById('lens-'+k).value=lensState[k];});
 document.getElementById('lens-query').value=lensState.q;
 document.getElementById('lens-title').textContent=lf(v,'label');document.getElementById('lens-question').textContent=lf(v,'question');
 var events=lensFiltered(v,false),selected=lensFiltered(v,true),sources=new Set(events.flatMap(function(e){return alist(e.sources).map(function(s){return s.url;}).filter(Boolean);}));
 document.getElementById('lens-totals').textContent=events.length+' '+tx('уникальных событий','unique events')+' · '+sources.size+' '+tx('URL источников','source URLs')+' · '+buckets[0]+' – '+buckets[buckets.length-1];
 renderLensMap(v,events,buckets);
 var track=v.tracks.find(function(t){return t.id===lensState.track;});
 document.getElementById('lens-selection').textContent=(track?lf(track,'label'):tx('Все темы','All themes'))+(lensState.bucket?' · '+lensState.bucket:'')+' · '+selected.length;
 document.getElementById('lens-clear').hidden=!lensState.track&&!lensState.bucket;
 var pages=Math.max(1,Math.ceil(selected.length/lensPageSize)),page=Math.min(pages,Math.max(1,parseInt(lensState.page,10)||1));lensState.page=String(page);
 var records=document.getElementById('lens-records');records.innerHTML=selected.slice((page-1)*lensPageSize,page*lensPageSize).map(function(e){return lensCard(e,v);}).join('')||'<p class="lens-empty">'+tx('Нет событий для выбранных условий.','No events match these filters.')+'</p>';bindAtlasCards(records);
 var pagination=document.getElementById('lens-pagination');pagination.innerHTML='<button type="button" data-lens-page="'+(page-1)+'" '+(page===1?'disabled':'')+'>'+tx('Предыдущие','Previous')+'</button><span>'+page+' / '+pages+'</span><button type="button" data-lens-page="'+(page+1)+'" '+(page===pages?'disabled':'')+'>'+tx('Следующие','Next')+'</button>';
 pagination.querySelectorAll('button').forEach(function(b){b.onclick=function(){lensState.page=this.dataset.lensPage;renderLens();writeAtlasHash();document.getElementById('lens-selection').scrollIntoView({block:'start'});};});
 var edges=lensExplicitEdges(selected);document.getElementById('lens-relations-title').textContent=tx('Явные связи между событиями','Explicit inter-event relationships')+' · '+edges.length;
 var links=document.getElementById('lens-relations');links.innerHTML=edges.map(function(edge){return '<article class="lens-relation"><button data-kind="event" data-id="'+esc(edge.source)+'">'+esc(byEvent[edge.source].title)+'</button><span>'+esc(relationLabel(edge.relation))+'</span><button data-kind="event" data-id="'+esc(edge.target)+'">'+esc(byEvent[edge.target].title)+'</button><p>'+esc(lf(edge,'summary'))+'</p></article>';}).join('')||'<p>'+tx('В выбранной группе нет явных связей между событиями.','This selection has no explicit inter-event relationships.')+'</p>';bindAtlasCards(links);
}

initCanonicalPresentation();
document.getElementById('detail-back').onclick=function(){ var previous=detailHistory.pop(); if(previous) openDetail(previous.k,previous.id,{replace:true}); };
document.getElementById('modal').onclick=function(e){ if(e.target.dataset.close) closeDetail(); };
document.addEventListener('keydown',function(e){ if(e.key==='Escape') closeDetail(); });
renderHeader(); renderNav(); renderOverview(); renderCapitalLedger(); initGraphControls(); renderStory('story-svg'); renderRecipes(); renderTimeline(); initCyberControls(); renderCyber(); renderStack(); initFilters(); renderFacts(); renderClaims(); renderSources(); initAtlasReview();
