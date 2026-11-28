"""Release v0.63: bilingual deep links, actual lens predicates, chronology and follow-ups."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
packet = json.loads((ROOT/'review/structural-evidence-2026-11-28/accepted.json').read_text())
expected = [
    'cyber','cyber','cyber','cyber economy delegation','knowledge delegation','knowledge',
    'economy delegation','economy delegation','knowledge','sovereignty','economy sovereignty',
    'sovereignty','sovereignty delegation','economy knowledge','cyber economy','economy',
    'economy sovereignty','economy sovereignty','economy sovereignty','knowledge','knowledge',
    'knowledge economy','knowledge',
]
assert len(expected)==len(packet['events'])
pause='SIG_2026_OPENJS_CNA_TRIAGE_PAUSE'
fund='SIG_2026_OPENJS_SECURITY_STEWARDSHIP_FUND'
errors=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome')
    for lang,name in [('ru','ai-power-atlas-ru.html'),('en','ai-power-atlas.html')]:
        doc=json.loads((ROOT/f'ai_power_storygraph_{lang}.json').read_text())
        cross=next(e['id'] for e in doc['edges'] if (e['source'],e['target'])==(pause,fund))
        base=(ROOT/name).as_uri()
        for width in [390,1440]:
            page=browser.new_page(viewport={'width':width,'height':900})
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(base+'#tab=lenses&s.view=economy')
            for r,want in zip(packet['events'],expected):
                views=page.evaluate("""id=>{const e=EV.find(e=>e.id===id);
                 return lensViews().filter(v=>lensTracks(e,v).length).map(v=>v.id)
                  .concat(e.primary_domain_id?['cyber']:[]);}""",r['id'])
                assert set(want.split())<=set(views),(r['id'],views)
                tab=want.split()[0]
                fragment='cyber' if tab=='cyber' else 'lenses&s.period=all&s.view='+tab
                page.goto(base+'#tab='+fragment+'&kind=event&id='+r['id'])
                detail=page.locator('#detail')
                detail.wait_for(state='visible')
                assert r['title_'+lang] in detail.inner_text(),r['id']
                assert r['date'] in detail.inner_text()
                assert detail.locator('a[href="'+r['sources'][0]['url']+'"]').count()
            for r in packet['updates']:
                page.goto(base+'#tab=story&kind=event&id='+r['id'])
                state=page.locator('#detail .state-card').inner_text()
                assert r['observed_at'] in state and r['summary_'+lang] in state
            page.goto(base+'#tab=cyber&kind=event&id='+pause)
            detail=page.locator('#detail')
            detail.locator('[data-id="'+cross+'"]').first.click()
            detail.locator('[data-id="'+fund+'"]').first.click()
            assert fund in page.url and '2026-09-25' in detail.inner_text()
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
            page.close()
            print(lang,width,'23 records, 3 follow-ups, link to the stewardship fund OK',flush=True)
    browser.close()
assert not errors,errors
