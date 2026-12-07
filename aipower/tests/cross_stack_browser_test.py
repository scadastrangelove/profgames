"""Smoke-test actual atlas HTML routes in Chrome, without a server."""
import json
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT/'scripts'))
from migrate_cross_stack import packet

from migrate_crypto_signals import packet as crypto_packet

review = packet()
review['events'].extend(crypto_packet()['events'])
views = {
    'SIG_2026_BTC_AI_CRYPTOGRAPHY_RISK_REPRICING': ('economy',),
    'SIG_2026_LABS_CLOSED_CRYPTO_DISCLOSURE': ('knowledge',),
    'SIG_2026_ANTHROPIC_INTERNAL_SOFTWARE_SUBSTITUTION': ('sovereignty','economy'),
    'SIG_2026_CORNELL_BIASED_AUTOCOMPLETE_ATTITUDES': ('knowledge','delegation'),
    'SIG_2025_CAISI_KIMI_LANGUAGE_ALIGNMENT': ('knowledge','delegation'),
    'SIG_2026_CJEU_LIKE_COMPANY_AG_RETRIEVAL': ('courts','knowledge'),
    'SIG_2026_SBER_GIGACHAT4_SPLIT_WEIGHT_LICENSES': ('sovereignty',),
    'SIG_2026_HUMAIN_INFRA_GPU_GRID_FACILITIES': ('economy','sovereignty'),
    'SIG_2026_ILC_YAHOO_SCOUT_COLLECTIVE_LICENSE': ('knowledge','economy'),
}
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome')
    for lang, name in [('ru','ai-power-atlas-ru.html'), ('en','ai-power-atlas.html')]:
        for width in (390,1440):
            page = browser.new_page(viewport={'width':width,'height':900})
            page.on('pageerror', lambda exc: errors.append(str(exc)))
            url = (ROOT/name).as_uri()
            for r in review['events']:
                ident=r['id']
                route = 'lenses&s.view='+views[ident][0] if ident in views else 'cyber' if r.get('primary_domain_id') else 'story'
                page.goto(url+'#tab='+route+'&kind=event&id='+ident)
                detail=page.locator('#detail')
                detail.get_by_text(r['title_'+lang], exact=True).first.wait_for()
                assert detail.locator('a[href="'+r['sources'][0]['url']+'"]').count(),ident
                if ident in views:
                    got=page.evaluate('id=>lensViews().filter(v=>lensTracks(EV.find(e=>e.id===id),v).length).map(v=>v.id)',ident)
                    assert set(views[ident])<=set(got),(ident,got)
                if r.get('legal_proceeding'):
                    assert detail.locator('.legal-metadata').get_by_text(r['legal_proceeding']['case_number'],exact=False).count()
            for r in review['updates']:
                page.goto(url+'#tab=story&kind=event&id='+r['id'])
                text=page.locator('#detail .state-card').inner_text()
                assert r['observed_at'] in text and r['summary_'+lang] in text
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
            page.close()
            print(lang,width,len(review['events']),'new event routes OK',flush=True)
    browser.close()
assert not errors, errors
