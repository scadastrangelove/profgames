"""Exercise the two diplomatic records and their BIS links in each published HTML."""
import json
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
packet = json.loads((ROOT/'review/us-china-dialogue-2026-11-22/packet.json').read_text())
bis = 'SIG_2026_BIS_REMOTE_COMPUTE_RULE'
errors = []
with sync_playwright() as p:
    browser = p.chromium.launch(channel='chrome')
    for lang, name in [('ru', 'ai-power-atlas-ru.html'), ('en', 'ai-power-atlas.html')]:
        d = json.loads((ROOT/f'ai_power_storygraph_{lang}.json').read_text())
        for width in (390, 1440):
            page = browser.new_page(viewport={'width': width, 'height': 900})
            page.on('pageerror', lambda error: errors.append(str(error)))
            for r in packet['events']:
                page.goto((ROOT/name).as_uri()+'#tab=story&kind=event&id='+r['id'])
                detail = page.locator('#detail')
                detail.wait_for(state='visible')
                assert r['title_'+lang] in detail.inner_text() and r['date'] in detail.inner_text()
                assert r['caveat_'+lang] in detail.text_content()
                for key in r['source_ids']:
                    assert detail.locator('a[href="'+packet['sources'][key][3]+'"]').count()
                edge = next(e for e in d['edges'] if {e['source'],e['target']}=={r['id'],bis})
                detail.locator('[data-id="'+edge['id']+'"]').first.click()
                detail.locator('[data-id="'+bis+'"]').first.click()
                assert bis in page.url and '2026-11-19' in detail.inner_text()
            page.close()
            print(lang, width, 'OK')
    browser.close()
assert not errors, errors
