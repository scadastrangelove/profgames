"""Apply the reviewed v0.63 packet to its exact bilingual v0.62 parent."""
import argparse
import copy
import json
import subprocess

from migrate_audit_repair import check_document, date_bounds, write_documents
from migrate_frontier_pacing import ROOT, add_source, event_record, pair
from migrate_stack_refresh import refresh
from migrate_v031_agent_behavior import attach_edge_links, uniq

PACK = ROOT/'review/structural-evidence-2026-11-28'
P = json.loads((PACK/'accepted.json').read_text())
DATE = P['date']


def make_event(r, lang, doc, date=DATE, packet_name=PACK.name):
    ss = {s['url']:dict(s, checked_at=date) for s in r['sources']}
    domain = r.get('primary_domain_id')
    raw = dict(r, source_ids=list(ss), structures=r['strange_structures'],
               research_questions=[], numbers=r.get('reported_measurements',{}),
               contexts=r.get('evidence_context_reviewed') or r['evidence_context'], method='primary_source_review',
               domains=[domain] if domain else [], roles=r.get('cyber_role_ids',[]), primary_domain=domain,
               delegation=r.get('delegated_authority','not_applicable'), force=r.get('normative_force','not_applicable'),
               artifact=r['artifact_kind'], stage=r.get('implementation_stage','reported'), priority=2,
               status=r.get('status','verified_as_reported'), date_status='source_backed',
               safe_ru=r['summary_ru'], safe_en=r['summary_en'])
    e=event_record(raw,lang,ss,doc)
    e.update(date_precision='month' if len(r['date'])==7 else 'day', story_primary_arc_id=r['arcs'][0],
             story_secondary_arc_ids=r['arcs'][1:], route_eligible_arc_ids=r['arcs'][:], context_arc_ids=[],
             actor_jurisdictions=r.get('actor_jurisdictions',[]), geographic_scopes=r.get('geographic_scopes',
             ['National'] if len(r['jurisdictions'])==1 else []), governance_scale=r.get('governance_scale','not_applicable'),
             research_updates=[packet_name], behavioral_status=[], classification_review=dict(date=date,
             independent_replication=False,source_content_reviewed=True))
    for k in ['notes','claim_challenged','role_basis','corroboration_needed']:
        pair(e,k,'','',lang)
    pair(e,'scope',r['title_ru'],r['title_en'],lang)
    pair(e,'editorial_rationale',r['caveat_ru'],r['caveat_en'],lang)
    if 'resilience_track_ids' in r:
        e['resilience_track_ids']=r['resilience_track_ids']
        for track in doc['cyberFramework']['resilience_tracks']:
            if track['id'] in e['resilience_track_ids']:
                track['event_ids'].append(e['id'])
    for key in ('lens_tags','legal_proceeding','legal_topics','research_evidence_kind','research_outcome_stage'):
        if key in r:
            e[key]=copy.deepcopy(r[key])
    return e


def migrate(before, packet=P, packet_name=PACK.name, parent='0.62', version='0.63', audit_key='v063_structural_evidence', notes=None, description=None):
    date = packet['date']
    prefix = 'EDGE_V' + version.replace('.', '').zfill(3) + '_'
    assert before['meta']['version']==parent
    d=copy.deepcopy(before)
    lang=d['language']
    events={e['id']:e for e in d['events']}
    arcs={a['id']:a for a in d['arcs']}
    checks={c['id']:c for c in d['claimChecks']}
    added=[]
    signatures={(e['source'],e['target'],e['relation'],e.get('arc_id')) for e in d['edges']}

    def edge(src,dst,rel,ru,en):
        member=rel=='part_of_arc'
        aid=dst if member else None
        signature=(src,dst,rel,aid)
        assert signature not in signatures, signature
        signatures.add(signature)
        target_kind='arc' if member else 'claim_check' if dst in checks else 'evidence'
        assert dst in (arcs if member else checks if dst in checks else events)
        e=dict(id=f'{prefix}{len(added)+1:03}',kind='edge',source=src,target=dst,relation=rel,
               source_kind='evidence',target_kind=target_kind,arc_id=aid,arc_family_id=arcs[aid]['family_id'] if aid else None,
               strength='moderate',evidence_level=events[src]['confidence'],is_auto=False,style='dashed',
               relationship_class='thematic' if member else 'editorial_relationship',visual_lane=events[src]['stack_layers'][0])
        pair(e,'summary',ru,en,lang)
        added.append(e)

    for r in packet['events']:
        e=make_event(r,lang,d,date,packet_name)
        assert e['id'] not in events
        events[e['id']]=e
        d['events'].append(e)
        lo,hi=date_bounds(e['date'])
        for aid in r['arcs']:
            a=arcs[aid]
            a['key_nodes'].append(e['id'])
            a['start_date']=min(a['start_date'],lo)
            a['end_date']=max(a['end_date'],hi)
            edge(e['id'],aid,'part_of_arc',r['title_ru'],r['title_en'])
    for aid in {aid for r in packet['events'] for aid in r['arcs']}:
        nodes=arcs[aid]['key_nodes']
        dates=iter(sorted((i for i in nodes if i in events),key=lambda i:(events[i]['date'],i)))
        arcs[aid]['key_nodes']=[next(dates) if i in events else i for i in nodes]
    for r in packet['updates']:
        e=events[r['id']]
        assert not e.get('current_state') and r['observed_at']>e['date']
        for source in r['sources']:
            add_source(e,source)
            old=next(s for s in e['sources'] if s['url']==source['url'])
            old.update(checked_at=date)
            if old['url']==e['url']:
                old['updated_date']=r['observed_at']
        state=dict(observed_at=r['observed_at'],source_urls=[s['url'] for s in r['sources']])
        for k in ['title','summary']:
            pair(state,k,r[k+'_ru'],r[k+'_en'],lang)
        e['current_state']=state
        e['research_updates']=uniq(e.get('research_updates',[])+[packet_name])
        if 'reported_measurements' in r:
            assert e['date']==r['date']
            e['numbers'].update(r['reported_measurements'])
            for k in ['summary','claim_supported','safe_wording']:
                pair(e,k,r['summary_ru'],r['summary_en'],lang)
    for l in packet['links']:
        edge(l['source'],l['target'],l['relation'],l['ru'],l['en'])
    d['edges'].extend(added)
    attach_edge_links(d,{e['id'] for e in added})
    for field, key in [('actors','actor_entities'),('jurisdictions','jurisdictions')]:
        d['entityRegistry'][field]=sorted(set(d['entityRegistry'][field]).union(*(set(e.get(key,[])) for e in events.values())))
    d['meta'].update(version=version,updated_at=date)
    d['meta']['changelog'].insert(0, dict(version=version,date=date,added_evidence=len(packet['events']),
        updated_evidence=len(packet['updates']),added_claims=0,added_story_arcs=0,added_story_edges=len(added),
        description=description or 'OpenJS maintenance funding, expert judgment, compute forecasts and exit terms, and scientific access.'))
    note={'ru':('Кто оплачивает поиск и исправление','OpenJS, условия закупки вычислений, Genesis и проверка прогноза о размере кластера.'),
          'en':('Who funds discovery and repair','OpenJS, compute contracts, Genesis and a check on the cluster-scale forecast.')}[lang]
    if notes: note=notes[lang]
    d['presentation']['editorial_version']=version
    d['presentation']['release_notes'].insert(0,dict(zip(('title','text'),note)))
    refresh(d)
    d['connectivity']['last_recomputed']=date
    d['auditRepair']['presentation_counts'].update(stored_events=len(events),events=sum(not e.get('exclude_from_presentation') for e in events.values()))
    audit=dict(added_event_ids=[r['id'] for r in packet['events']], updated_event_ids=[r['id'] for r in packet['updates']],
        added_edge_ids=[e['id'] for e in added], added_source_urls=sorted({s['url'] for s in d['sourceIndex']}-
        {s['url'] for s in before['sourceIndex']}))
    d['migrationAudit'][audit_key]=audit
    check_document(d)
    assert before['edges']==d['edges'][:len(before['edges'])]
    assert all(events[e['id']]['date']==e['date'] for e in before['events'])
    assert not d['connectivity']['hanging_arcs_after_fix']
    assert all(c['status']==checks[c['id']]['status'] for c in before['claimChecks'])
    return d


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--apply',action='store_true')
    args=parser.parse_args()
    docs,raw={},{}
    for lang in ['ru','en']:
        name=f'ai_power_storygraph_{lang}.json'
        before=json.loads(subprocess.check_output(['git','show',P['base']+':aipower/'+name],cwd=ROOT))
        raw[lang]=(ROOT/name).read_bytes()
        docs[lang]=migrate(before)
        if json.loads(raw[lang]) not in (before,docs[lang]):
            raise ValueError('Unexpected working data: '+name)
    if args.apply: write_documents(ROOT,raw,docs)
    print({k:len(docs['en'][k]) for k in ['events','edges','sourceIndex']})
