"""Reproduce the bilingual v0.61 release from its pinned v0.60 Git objects."""
import argparse
import copy
import json
import subprocess
from urllib.parse import urlsplit

from migrate_frontier_pacing import ROOT, event_record, pair
from migrate_stack_refresh import refresh
from migrate_v031_agent_behavior import attach_edge_links, uniq
from migrate_audit_repair import check_document, date_bounds, write_documents
from validate import references

BASE = 'fecf41b2391aa2d7fa4fa70ce3314916e137421f'
PACK = ROOT/'review/global-courts-stack-2026-11-21'
DATE = '2026-11-21'
RECORDS = json.loads((PACK/'candidates.json').read_text())['records']
EDITORIAL = json.loads((PACK/'editorial.json').read_text())
MEDICARE = 'AU_RAPID_REVIEW_MEDICARE'
GLUKHIN = 'SIG_RUSSIA_2023_GLUKHIN_FACIAL_RECOGNITION'
ID = {r['id']: 'SIG_'+r['date'][:4]+'_'+r['id'] if r['id'] != MEDICARE else r['compare_to'] for r in RECORDS}
GEO = {'CN':['China'], 'RU':['Russia'], 'IN':['India'], 'US':['US'], 'international':[],
       'KR/US':['South Korea','US'], 'SG':['Singapore'], 'AU':['Australia']}
LAYERS = {
 'SIG_2026_CALIFORNIA_OPENAI_AGENT_TESTING_LAWSUIT':['governance_law','cyber_security_patch'],
 'SIG_2026_ARKANSAS_OPENAI_TESTING_RSI_LAWSUIT':['governance_law','cyber_security_patch'],
 'SIG_2026_NGOS_FRONTIER_DEVELOPMENT_FREEZE_COMPLAINT':['governance_law','cyber_security_patch'],
 'SIG_2025_GOOGLE_SEARCH_AI_DISTRIBUTION_REMEDIES':['governance_law','data_telemetry'],
 'SIG_2026_GOOGLE_SEARCH_QUALIFIED_COMPETITOR_GATES':['governance_law','data_telemetry'],
 'SIG_2026_ANTHROPIC_SUPPLY_CHAIN_3252_RULING':['governance_law','decision_support_cognition'],
 'SIG_2026_ANTHROPIC_SUPPLY_CHAIN_4713_APPEAL':['governance_law','decision_support_cognition'],
 'SIG_2025_GEMA_OPENAI_MEMORIZATION_JUDGMENT':['governance_law','data_telemetry','model_weights'],
 'SIG_2025_GETTY_STABILITY_MODEL_COPY_LIMIT':['governance_law','model_weights']}
CASE = {'RU_VK_NBKI_SCORING':'А40-18827/2017','RU_ANDRONOVA_TBANK':'88-1123/2026',
        'IN_ANI_OPENAI_INTERIM':'2026:DHC:5900','IN_ARIJIT_SINGH_VOICE':'COM IPR (L) 23443/2024'}
# Only add a route for material thematic membership, not a mere comparison.
SECONDARY = {
 'CN_ULTRAMAN_ADAPTERS':['ARC_SOVEREIGN_FLOW_GATING'],
 'IN_ANI_OPENAI_INTERIM':['ARC_SOVEREIGN_FLOW_GATING'],
 'KR_HYUNDAI_KINEXYS_FX':['ARC_FINANCE_GOVERNED_SHUTDOWN'],
 'BIS_REMOTE_COMPUTE_RULE':['ARC_CLOUD_CAPACITY_VENDOR_LOCKIN']}
# Some records have cross-cutting relevance without belonging to another story arc.
TAGS = {'CN_DATATANG_SPEECH':['commercial_data_rights'],'RU_VK_NBKI_SCORING':['financial_authority','commercial_data_rights'],
 'CN_PLATFORM_AI_DETECTOR_REMEDY':['visibility_of_sources'],'CN_SPC_AI_DISPUTES_GUIDANCE':['institutional_review'],
 'RH_ALPOGE_CLAUDE_RELEASE':['research_workflow'],'RH_LEAN_MATHLIB_VERIFICATION':['research_workflow'],
 'SG_CIDEX_DEFENSIVE_TEAM':['institutional_review'], MEDICARE:['territorial_access']}
# Publication dates of the sources, not default dates inferred from their events.
SOURCE_INFO = {
 'CN_ULTRAMAN_ADAPTERS':[('Hangzhou judges on the Ultraman LoRA rulings','2025-02-12','secondary')],
 'CN_DATATANG_SPEECH':[('CNIPA: protection of the speech corpus','2024-07-26','primary'),('IP Court: data and AI cases','','primary')],
 'CN_PLATFORM_AI_DETECTOR_REMEDY':[('Beijing Internet Court ruling on AI-content detection','2025-07-07','secondary'),('Ministry of Justice: burden of proof in platform detection','2025-09-05','primary')],
 'RU_ANDRONOVA_TBANK':[('Second Cassation Court: 88-1123/2026','2026-01-29','primary'),('GARANT: cassation judgment','2026-01-29','primary'),('GARANT: appellate decision','2025-07-08','primary')],
 'RU_VK_NBKI_SCORING':[('Court of appeal: proceedings and 2017 settlement','2018-02-06','primary'),('RAPSI: terms agreed by NBKI','2019-02-07','secondary'),('Intellectual Property Court: separate Double Data settlement','2022-09-23','primary')],
 'IN_ANI_OPENAI_INTERIM':[('Delhi High Court: ANI v OpenAI','2026-07-24','primary'),('WIPO Lex: Delhi High Court judgment','2026-07-24','primary'),('Indian Express: appellate proceedings','','secondary')],
 'IN_ARIJIT_SINGH_VOICE':[('Bombay High Court: Arijit Singh v Codible Ventures','2024-07-26','primary')],
 'RH_ALPOGE_CLAUDE_RELEASE':[('Levent Alpöge: announcement','2026-11-20','primary'),('Lean and Mathlib: formal verification','2026-11-21','primary')],
 'RH_LEAN_MATHLIB_VERIFICATION':[('Lean and Mathlib: formal verification','2026-11-21','primary'),('Andrew Sutherland: independent verification log','','primary'),('Clay Mathematics Institute: problem statement','','primary')],
 'ANTHROPIC_IPO_CLOSE':[('Anthropic: offering and private placement close','2026-11-20','primary'),('SEC: final prospectus','','primary'),('Associated Press: market debut','','secondary')],
 'BIS_REMOTE_COMPUTE_RULE':[('Federal Register: 91 FR 74970','2026-11-19','primary'),('BIS: rule announcement','2026-11-16','primary')],
 'SG_CIDEX_DEFENSIVE_TEAM':[('MINDEF Singapore: CIDeX 2026','2026-11-19','primary')],
 'KR_HYUNDAI_KINEXYS_FX':[('J.P. Morgan: Hyundai Card proof of concept','2026-11-18','primary'),('Kinexys: trust in the agentic economy','','primary')],
 'CN_SPC_AI_DISPUTES_GUIDANCE':[("Supreme People's Court: guidance on AI disputes",'','primary')],
 MEDICARE:[('PM&C: review, recommendations and publication dates','','primary'),('Australian Government: full rapid review','2026-11-20','primary')]}
RELATIONS = [
 ('CN_DATATANG_SPEECH','IN_ANI_OPENAI_INTERIM','parallel','Коммерческая перераздача корпуса и хранение для обучения рассматривались отдельно.','Commercial redistribution and storage for training raise different legal questions.'),
 ('RU_ANDRONOVA_TBANK','IN_ARIJIT_SINGH_VOICE','parallel','Суды рассматривали договорные права на записи и имитацию личности без согласия.','The cases distinguish rights in contracted performances from unauthorized impersonation.'),
 ('CN_PLATFORM_AI_DETECTOR_REMEDY',GLUKHIN,'parallel','В двух разных юрисдикциях оспорены последствия машинной классификации для человека.','Two jurisdictions reviewed the effects of machine classification on individuals.'),
 ('CN_SPC_AI_DISPUTES_GUIDANCE','CN_DATATANG_SPEECH','context_for','Позднейшие ориентиры суда дают контекст раннему спору о данных.','Later judicial guidance provides context for the earlier data dispute.'),
 ('RH_ALPOGE_CLAUDE_RELEASE','RH_LEAN_MATHLIB_VERIFICATION','updated_by','Публикацию автора проверили независимыми реализациями проверяющих программ.','Independent checkers verified the released formal proof.'),
 ('RH_LEAN_MATHLIB_VERIFICATION','SIG_2026_FIRST_PROOF_BATCH3_EXTERNAL_EVALUATION','parallel','Независимая формальная проверка и экспертная оценка дают разные гарантии.','Independent formal verification and expert evaluation establish different things.'),
 ('ANTHROPIC_IPO_CLOSE','SIG_2026_BIS_CIRCULAR_AI_FINANCE','context_for','Поставщики инфраструктуры участвовали в отдельном размещении; круговое движение средств не установлено.','Infrastructure suppliers participated in the private placement; circular flows are not established.'),
 ('BIS_REMOTE_COMPUTE_RULE','SIG_US_2026_BIS_D5_GUIDANCE','refines','Новый режим учитывает удалённого получателя вычислений.','The new rule also considers remote recipients of compute.'),
 ('KR_HYUNDAI_KINEXYS_FX','SIG_2026_JPMORGAN_EXTERNAL_AGENTS_SMARTCASH','parallel','Два разных способа делегировать агенту финансовые операции.','Two distinct arrangements for delegating financial transactions.'),
 ('SG_CIDEX_DEFENSIVE_TEAM','SIG_2026_SINGAPORE_AGENTIC_GOVERNANCE_FRAMEWORK','context_for','Учения показывают испытание делегированной защиты, но не исполнение всех требований рамки.','The exercise tests delegated defence, not compliance with the entire framework.'),
 ('IN_ANI_OPENAI_INTERIM','SIG_2025_BARTZ_ANTHROPIC_SPLIT_FAIR_USE','parallel','Разные юрисдикции, исключения и стадии спора об использовании данных для обучения.','The jurisdictions, statutory exceptions and procedural stages differ.'),
 ('CN_ULTRAMAN_ADAPTERS','SIG_2025_GETTY_STABILITY_MODEL_COPY_LIMIT','parallel','Мера к конкретным адаптерам отлична от решения о статусе самой модели.','Relief against specified adapters differs from a ruling on the status of a model itself.')]

def baseline(lang):
    return json.loads(subprocess.check_output(['git','show',BASE+':aipower/ai_power_storygraph_'+lang+'.json'],cwd=ROOT))

def migrate(before):
    assert before['meta']['version']=='0.60'
    d=copy.deepcopy(before); lang=d['language']
    events={e['id']:e for e in d['events']}; arcs={a['id']:a for a in d['arcs']}
    for eid,layers in LAYERS.items():
        e=events[eid]; e.update(stack_layer=layers,stack_layers=layers)
    for e in events.values():
        if e.get('legal_proceeding'):
            e['legal_proceeding']['jurisdiction']=e['jurisdictions'][0]
    g=events[GLUKHIN]
    g.update(legal_topics=['rights_redress'],legal_proceeding=dict(jurisdiction='ECtHR',court='European Court of Human Rights',
        case_number='11519/20',phase='regional_rights_judgment',status_as_of=DATE,
        relief_requested_ru='Оспаривание использования распознавания лиц властями России.',relief_requested_en='Challenge to facial recognition by Russian authorities.',
        outcome_ru='ЕСПЧ установил нарушения права на частную жизнь и свободы выражения при применении распознавания лиц.',outcome_en=g['summary_en'],implementation_evidence='not_independently_established'))
    for r in RECORDS:
        k=r['id']; ed=EDITORIAL[k]; src={}
        assert len(r['sources'])==len(SOURCE_INFO[k])
        for url,(title,day,grade) in zip(r['sources'],SOURCE_INFO[k]):
            src[url]=dict(name=urlsplit(url).hostname,title=title,date=day,url=url,primary_or_secondary=grade,checked_at=DATE,
                          type=grade.capitalize()+' source',source_class='judicial reporting' if grade=='secondary' and ed.get('phase') else grade+' document')
        if k==MEDICARE:
            e=events[ID[k]]; assert not e.get('current_state')
            st={'observed_at':r['date'],'source_urls':r['sources']}
            pair(st,'summary',r['fact_ru'],ed['summary_en'],lang)
            pair(st,'title',ed['title_ru'],ed['title_en'],lang)
            e.update(current_state=st,research_updates=uniq(e.get('research_updates',[])+[PACK.name]),lens_tags=TAGS[k])
            e['sources'].extend(src.values())
            continue
        geo=GEO[r['jurisdiction']]; arc_ids=[r['arc']]+SECONDARY.get(k,[]); sg=k.startswith('SG_')
        judicial='courts' in r['lenses']; rule=k.startswith('BIS_')
        layers=uniq(([r['layer'],'governance_law'] if judicial or rule else [r['layer']])+(['energy_compute_chips'] if rule else []))
        domains=['CYBER_DOMAIN_03_NATIONAL_DEFENSE','CYBER_DOMAIN_04_SYSTEMIC_RESILIENCE'] if sg else []
        structures=['knowledge'] if judicial or k.startswith('RH_') else ['finance','production'] if r['layer']=='finance_rent' else ['security','production']
        stage='effective' if rule else 'published' if judicial or k.startswith('RH_') else 'observed'
        force='binding' if ed['artifact']=='judgment' or rule else 'not_applicable'
        ctx='governance_document' if judicial or rule else 'controlled_evaluation' if ed['artifact']=='evaluation' else 'ecosystem_measurement'
        raw=dict(ed,id=ID[k],date=r['date'],date_basis=r['date_basis'],date_status='source_backed',arcs=arc_ids,
            source_ids=r['sources'],jurisdictions=geo,stack_layers=layers,structures=structures,research_questions=[],numbers={},
            summary_ru=r['fact_ru'],caveat_ru=r['limit_ru'],safe_ru=r['fact_ru'],safe_en=ed['summary_en'],
            confidence='B' if next(iter(src.values()))['primary_or_secondary']=='secondary' else 'A',status='verified_as_reported',
            contexts=[ctx],method='document_review',domains=domains,primary_domain=domains[0] if sg else None,
            roles=['AI_ROLE_DEFENSIVE_TOOL'] if sg else [],force=force,stage=stage,
            delegation='evaluated' if ed['artifact']=='evaluation' else 'not_applicable',priority=2)
        e=event_record(raw,lang,src,d)
        e.update(story_primary_arc_id=r['arc'],story_secondary_arc_ids=arc_ids[1:],route_eligible_arc_ids=arc_ids,context_arc_ids=[],
                 actor_jurisdictions=[],geographic_scopes=['Global'] if not geo else ['National'] if len(geo)==1 else ['Cross-border'],
                 research_updates=[PACK.name],research_evidence_kind=ed['artifact'],classification_review={'date':DATE,'independent_replication':False},
                 behavioral_status=[],governance_scale='court_jurisdiction' if judicial else 'as_described',date_precision='day',lens_tags=TAGS.get(k,[]))
        if r['date_basis'].startswith('reported_by'):
            e.update(incident_date=None,incident_date_precision='unknown')
        for f in ['notes','corroboration_needed','claim_challenged','role_basis']:
            pair(e,f,'','',lang)
        if sg:pair(e,'role_basis','Защита в испытательной среде CIDeX.','Defensive role in the CIDeX exercise environment.',lang)
        pair(e,'scope',ed['title_ru'],ed['title_en'],lang)
        pair(e,'editorial_rationale',r['limit_ru'],ed['caveat_en'],lang)
        if judicial:
            e['legal_topics']=ed.get('topics',['guidance'])
            e['legal_proceeding']=dict(court=ed.get('court',ed['actors'][0]),jurisdiction=geo[0],case_number=CASE.get(k,''),
                phase=ed.get('phase','judicial_guidance'),status_as_of=DATE,
                relief_requested_ru=ed.get('relief_ru','Не применимо: ориентиры для судов.'),
                relief_requested_en=ed.get('relief_en','Not applicable: guidance to courts.'),
                outcome_ru=r['fact_ru'],outcome_en=ed['summary_en'],
                implementation_evidence='not_applicable' if k in ('RU_ANDRONOVA_TBANK','IN_ANI_OPENAI_INTERIM','CN_SPC_AI_DISPUTES_GUIDANCE') else 'not_independently_established')
        if k.startswith('RH_'):
            e['research_outcome_stage']='formal_proof_checked' if 'VERIFICATION' in k else 'formal_proof_released'
        assert e['id'] not in events
        events[e['id']]=e; d['events'].append(e)
    edges=[]
    def link(src,target,arc,rel,ru,en):
        thematic=rel=='part_of_arc'
        edge=dict(id=f'EDGE_V061_{len(edges)+1:03}',source=src,target=target,source_kind='evidence',target_kind='arc' if thematic else 'evidence',
            kind='edge',arc_id=arc,arc_family_id=arcs[arc]['family_id'],relation=rel,relationship_class='thematic' if thematic else 'editorial_relationship',
            is_auto=False,style='dashed',strength='moderate',visual_lane=events[src]['stack_layers'][0],evidence_level=events[src]['confidence'])
        pair(edge,'summary',ru,en,lang); edges.append(edge)
    for k,eid in ID.items():
        if k==MEDICARE: continue
        for aid in events[eid]['route_eligible_arc_ids']:
            link(eid,aid,aid,'part_of_arc','Событие входит в эту арку.','The event belongs to this arc.')
            a=arcs[aid]; a['key_nodes']=uniq(a['key_nodes']+[eid])
            nodes=sorted((n for n in a['key_nodes'] if n in events),key=lambda n:(events[n]['date'],n))
            it=iter(nodes); a['key_nodes']=[next(it) if n in events else n for n in a['key_nodes']]
            lo,hi=date_bounds(events[eid]['date']); a.update(start_date=min(a['start_date'],lo),end_date=max(a['end_date'],hi))
    for k,other,rel,ru,en in RELATIONS:
        src=ID[k]; link(src,ID.get(other,other),events[src]['story_primary_arc_id'],rel,ru,en)
    d['edges'].extend(edges); attach_edge_links(d,{e['id'] for e in edges})
    for e in events.values():
        if e.get('story_primary_arc_id'):
            routes=[e['story_primary_arc_id']]+e.get('story_secondary_arc_ids',[])
            e['context_arc_ids']=uniq(e.get('context_arc_ids',[])+[a for a in e.get('arcIds',[]) if a not in routes])
    d['crosscuttingViews']=json.loads((ROOT/'src/lenses.json').read_text())
    d['meta'].update(version='0.61',updated_at=DATE)
    d['meta']['changelog'].insert(0,dict(version='0.61',date=DATE,added_evidence=14,added_story_edges=len(edges),added_claims=0,added_story_arcs=0,
        description='Court remedies, open proof verification, infrastructure financing and Medicare review.'))
    d['presentation'].update(editorial_version='0.61',release_notes=[dict(title='Суды и доступ' if lang=='ru' else 'Courts and access',
        text='Китай, Россия, Индия и пределы судебных мер.' if lang=='ru' else 'China, Russia, India and the scope of judicial remedies.')])
    refresh(d); d['connectivity']['last_recomputed']=DATE
    d['auditRepair']['presentation_counts'].update(events=sum(not e.get('exclude_from_presentation') for e in d['events']),stored_events=len(d['events']))
    d['migrationAudit']['v061_global_courts']=dict(candidate_to_event_id=ID,updated_event_ids=[ID[MEDICARE],GLUKHIN],reclassified_event_ids=sorted(LAYERS),
        added_edge_ids=[e['id'] for e in edges],added_source_urls=sorted({s['url'] for s in d['sourceIndex']}-{s['url'] for s in before['sourceIndex']}))
    d['referenceIntegrity']=references(d); check_document(d)
    assert d['edges'][:len(before['edges'])]==before['edges'] and not d['connectivity']['hanging_arcs_after_fix']
    return d

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--apply',action='store_true');args=p.parse_args()
    raw={l:(ROOT/f'ai_power_storygraph_{l}.json').read_bytes() for l in ('ru','en')}
    docs={}
    for l in raw:
        old=baseline(l); docs[l]=migrate(old)
        current=json.loads(raw[l]); comparable=dict(current, crosscuttingViews=docs[l]['crosscuttingViews'])
        if current!=old and comparable!=docs[l]: raise ValueError('Concurrent changes: '+l)
    if args.apply: write_documents(ROOT,raw,docs)
    print({k:len(docs['en'][k]) for k in ('events','arcs','edges','sourceIndex')})
