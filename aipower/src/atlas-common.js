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
