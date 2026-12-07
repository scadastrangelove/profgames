"""Rebuild v0.65 from the published v0.64 baseline and its reviewed evidence delta."""
import argparse
import json
import subprocess

from migrate_audit_repair import write_documents
from migrate_structural_evidence import ROOT, migrate

BASE = '5a00867ae8d15fe4edf4d7abc4fd41c3affc1261'
AUDIT = 'v065_crypto_signals'
DIRECTORY = 'crypto-signals-2026-12-07'
NOTES = {
    'ru': ('Кто видел результаты криптоанализа', 'Закрытое уведомление, реакция властей, разные решения браузеров и переоценка риска на рынке BTC.'),
    'en': ('Who saw the cryptographic findings?', 'Private disclosure, government advice, two browser decisions and repricing in the bitcoin market.'),
}

def packet(root=ROOT):
    return json.loads((root/'review'/DIRECTORY/'accepted.json').read_text())

def apply(write=False):
    p = packet()
    docs, raw = {}, {}
    for lang in ('ru', 'en'):
        name = f'ai_power_storygraph_{lang}.json'
        before = json.loads(subprocess.check_output(['git','show',BASE+':aipower/'+name],cwd=ROOT))
        raw[lang] = (ROOT/name).read_bytes()
        doc = migrate(before, p, DIRECTORY, '0.64', '0.65', AUDIT, NOTES,
                      'Private crypto disclosures, government guidance, browser trust and bitcoin risk repricing.')
        doc['crosscuttingViews'] = json.loads((ROOT/'src/lenses.json').read_text())
        if json.loads(raw[lang]) not in (before, doc):
            raise ValueError('Refusing to overwrite divergent data: '+name)
        docs[lang] = doc
    if write:
        write_documents(ROOT, raw, docs)
    print({k:len(v) for k,v in docs['en']['migrationAudit'][AUDIT].items()})
    print({k:len(docs['en'][k]) for k in ('events','edges','sourceIndex')})

if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--apply', action='store_true')
    apply(cli.parse_args().apply)
