"""Replay the bilingual November 30 review from its immutable v0.63 baseline."""
import argparse
import json
import subprocess

from migrate_audit_repair import write_documents
from migrate_structural_evidence import ROOT, migrate

BASE = '886beb816ccff7f89acce312ba372f5c44bc41cc'
DIRECTORY = 'cross-stack-2026-11-30'
TRACKS = ('cognition', 'pacing', 'infrastructure', 'sovereignty', 'knowledge', 'data', 'assurance', 'history')
AUDIT = 'v064_cross_stack'
NOTES = {
    'ru': ('Кто задаёт направление ответа', 'Языковые различия Kimi, влияние редактора на авторов и ограничения Anthropic. Обзор инфраструктуры, суверенитета, знаний, экономики и надзора.'),
    'en': ('Who sets the direction of an answer?', 'Language effects in Kimi, writing assistants, and Anthropic’s controls. A review across infrastructure, sovereignty, knowledge, economics and oversight.'),
}

def packet(root=ROOT):
    p = dict(date='2026-11-30', events=[], links=[], updates=[])
    for name in TRACKS:
        section = json.loads((root/'review'/DIRECTORY/(name+'.json')).read_text())
        for key in ('events','links','updates'):
            p[key].extend(section.get(key, []))
    ids = [r['id'] for r in p['events']]
    assert len(set(ids)) == len(ids)
    for r in p['events']:
        assert r['date'] <= p['date'] and r['sources'] and r['arcs'], r['id']
        for k in ('title','summary','caveat'):
            assert r[k+'_ru'].strip() and r[k+'_en'].strip(), (r['id'], k)
    return p

def assemble(before, p):
    doc = migrate(before, p, DIRECTORY, '0.63', '0.64', AUDIT, NOTES,
                  'Cross-stack review: behavioral evidence, frontier pacing and institutional controls.')
    doc['cyberFramework']['artifact_kinds'].append(dict(id='court_opinion', label_ru='Заключение по судебному делу', label_en='Advisory opinion in court proceedings'))
    doc['crosscuttingViews'] = json.loads(subprocess.check_output(['git', 'show', '5a00867ae8d15fe4edf4d7abc4fd41c3affc1261:aipower/src/lenses.json'], cwd=ROOT))
    return doc

def apply(write=False):
    p = packet()
    docs, raw = {}, {}
    for lang in ('ru','en'):
        name = f'ai_power_storygraph_{lang}.json'
        before = json.loads(subprocess.check_output(['git','show',BASE+':aipower/'+name],cwd=ROOT))
        raw[lang] = (ROOT/name).read_bytes()
        docs[lang] = assemble(before, p)
        if json.loads(raw[lang]) not in (before, docs[lang]):
            raise ValueError('Refusing to replace divergent data: '+name)
    if write:
        write_documents(ROOT, raw, docs)
    audit = docs['en']['migrationAudit'][AUDIT]
    print({k:len(v) for k,v in audit.items()})
    print({k:len(docs['en'][k]) for k in ('events','edges','sourceIndex')})

if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--apply', action='store_true')
    apply(cli.parse_args().apply)
