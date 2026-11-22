"""Integrate the two reviewed diplomatic records; dry run by default."""
import argparse
import copy
import json
import subprocess

from migrate_audit_repair import check_document, write_documents
from migrate_frontier_pacing import ROOT, event_record, pair
from migrate_stack_refresh import refresh
from migrate_v031_agent_behavior import attach_edge_links, uniq

PACK = ROOT/'review/us-china-dialogue-2026-11-22'
P = json.loads((PACK/'packet.json').read_text())
BIS = 'SIG_2026_BIS_REMOTE_COMPUTE_RULE'


def migrate(before):
    assert before['meta']['version'] == '0.61'
    doc = copy.deepcopy(before)
    lang, date, aid = doc['language'], P['date'], P['arc']
    arc = next(a for a in doc['arcs'] if a['id'] == aid)
    sources = {k:dict(name=name, title=title, date=day, url=url, primary_or_secondary=grade,
                      type=grade.capitalize()+' source', source_class='recorded presidential remarks' if k=='nov_speech' else
                      'official readout' if grade=='primary' else 'press coverage', checked_at=date)
               for k,(name,title,day,url,grade) in P['sources'].items()}
    events = {e['id']:e for e in doc['events']}
    for r in P['events']:
        assert r['id'] not in events
        raw = dict(r, arcs=[aid], jurisdictions=['US','China'], stack_layers=['governance_law'],
                   structures=['security'], research_questions=[], numbers={}, contexts=['governance_document'],
                   method='document_review', domains=[], roles=[], primary_domain=None, delegation='not_applicable',
                   force='not_applicable', priority=2, confidence='A', status='verified_as_reported', date_status='source_backed',
                   safe_ru=r['summary_ru'], safe_en=r['summary_en'])
        e = event_record(raw, lang, sources, doc)
        e.update(date_precision='day', story_primary_arc_id=aid, story_secondary_arc_ids=[], route_eligible_arc_ids=[aid],
                 context_arc_ids=[], actor_jurisdictions=[], geographic_scopes=['Cross-border'],
                 governance_scale='bilateral', research_updates=[PACK.name], behavioral_status=[],
                 classification_review=dict(date=date, independent_replication=False, source_content_reviewed=True),
                 evidence_scope=r['evidence_scope'], exact_quote_short=r.get('exact_quote_short',''))
        for field in ('notes','corroboration_needed','claim_challenged','role_basis'):
            pair(e,field,'','',lang)
        pair(e,'scope',r['title_ru'],r['title_en'],lang)
        pair(e,'editorial_rationale',r['caveat_ru'],r['caveat_en'],lang)
        events[e['id']] = e
        doc['events'].append(e)
        arc['key_nodes'].append(e['id'])
    dated = iter(sorted((n for n in arc['key_nodes'] if n in events), key=lambda n:(events[n]['date'],n)))
    arc['key_nodes'] = [next(dated) if n in events else n for n in arc['key_nodes']]
    arc['end_date'] = max([arc['end_date']] + [r['date'] for r in P['events']])

    added = []
    for src,dst,rel,ru,en in P['links']:
        membership = rel == 'part_of_arc'
        assert src in events and ((membership and dst == aid) or (not membership and dst in events))
        edge = dict(id=f'EDGE_V062_{len(added)+1:03}', kind='edge', source=src, target=dst, relation=rel,
                    source_kind='evidence', target_kind='arc' if membership else 'evidence', arc_id=aid,
                    arc_family_id=arc['family_id'], strength='moderate', evidence_level='A', is_auto=False,
                    relationship_class='thematic' if membership else 'editorial_relationship', visual_lane='governance_law', style='dashed')
        pair(edge,'summary',ru,en,lang)
        added.append(edge)
    doc['edges'].extend(added)
    attach_edge_links(doc,{e['id'] for e in added})
    events[BIS]['context_arc_ids'] = uniq(events[BIS].get('context_arc_ids',[]) + [aid])

    doc['meta'].update(version='0.62', updated_at=date)
    doc['meta']['changelog'].insert(0,dict(version='0.62', date=date, added_evidence=len(P['events']), added_claims=0,
        added_story_arcs=0, added_story_edges=len(added), description='U.S.-China AI dialogue and attributed remarks on joint guardrails.'))
    doc['presentation'].update(editorial_version='0.62',release_notes=[dict(
        title='Диалог США и Китая' if lang=='ru' else 'U.S.–China dialogue',
        text='Договорённость о канале связи и последующее заявление Трампа.' if lang=='ru' else
             'An agreement on incident communication and subsequent remarks by Trump.')])
    refresh(doc)
    doc['connectivity']['last_recomputed'] = date
    doc['auditRepair']['presentation_counts'].update(events=sum(not e.get('exclude_from_presentation') for e in doc['events']),
                                                     stored_events=len(doc['events']))
    doc['migrationAudit']['v062_us_china_dialogue'] = dict(added_event_ids=[r['id'] for r in P['events']],
        added_edge_ids=[e['id'] for e in added], added_source_urls=sorted({s['url'] for s in doc['sourceIndex']} -
                                                                      {s['url'] for s in before['sourceIndex']}))
    check_document(doc)
    assert doc['edges'][:len(before['edges'])] == before['edges'] and not doc['connectivity']['hanging_arcs_after_fix']
    assert doc['claims']==before['claims'] and doc['claimChecks']==before['claimChecks']
    return doc


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--apply',action='store_true')
    args=parser.parse_args()
    raw,docs={},{}
    for lang in ('ru','en'):
        name=f'ai_power_storygraph_{lang}.json'
        original=json.loads(subprocess.check_output(['git','show',P['base']+':aipower/'+name],cwd=ROOT))
        raw[lang]=(ROOT/name).read_bytes()
        docs[lang]=migrate(original)
        if json.loads(raw[lang]) not in (original,docs[lang]):
            raise ValueError('Unreviewed changes: '+name)
    if args.apply: write_documents(ROOT,raw,docs)
    print({k:len(docs['en'][k]) for k in ('events','edges','sourceIndex')})
