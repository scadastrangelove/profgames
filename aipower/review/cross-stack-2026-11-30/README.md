# Cross-stack evidence review · 2026-11-30

Review against v0.63, commit `886beb816ccff7f89acce312ba372f5c44bc41cc`. Source URLs, dates, bilingual summaries, qualifications and relationship rationales are in the linked packets. “Reviewed” is a coverage measure, not a claim that every arc acquired new evidence.

| Packet | Question | New events | Dated observations |
| --- | --- | ---: | ---: |
| [Cognition](cognition.json) | What changes a model's answers or the decisions of people using it? | 7 | 1 |
| [Frontier pacing](pacing.json) | Who can delay training or withhold a new model, and what dependencies does the lab seek to replace? | 3 | 0 |
| [Infrastructure](infrastructure.json) | Who finances capacity, permits transfers, and sets grid conditions? | 4 | 0 |
| [Sovereignty](sovereignty.json) | What rights come with local access to weights, data and retrieval? | 4 | 0 |
| [Knowledge](knowledge.json) | Do measured gains survive independent validation or transfer into outcomes? | 4 | 0 |
| [Data and economy](data.json) | Who licenses inputs, selects providers, bills users or revokes authority? | 4 | 0 |
| [Assurance and delegation](assurance.json) | What effect do audits, disclosure deadlines and human-review principles have? | 5 | 0 |
| [Historical controls](history.json) | Which earlier procurement, privacy and export decisions explain later changes? | 2 | 3 |
| **Total** | | **33** | **4** |

All 30 arcs appear in new-event membership or an explicit review disposition; 26 receive directly linked new events. The four without a new member are the 2016–2021 metered-access formation arc, 2021 state institutionalization, A800/H800 workaround closure and the limits of enforcement. See the historical packet for dates and rejected duplicates. Three older event cards receive observations; the fourth observation records the November 28 response on the new Fable 5.2 card.

## Editorial decisions

- The Anthropic CEO's November 30 essay is one primary source for two distinct pacing records: the lab's own delay and experimental 14-day wait, and the author's proposal for statutory oversight. The latter is not legislation. Neither record establishes compliance or a January start. A third record covers internal software substitution; the lab did not identify replaced products, total costs or savings. No commercial SaaS forecast is counted as an outcome.
- Anthropic's reported choice to limit a training gain is distinct from the disputed allegation of sabotage. A narrow independent coding experiment cannot settle the wider allegation.
- Export licences are not deliveries; financing agreements do not establish energized capacity. Support for foreign models in a local catalogue does not establish domestic ownership of the stack.
- An advocate general's opinion is not a judgment. Null clinical and educational findings are retained rather than reported as successful interventions. No claim's evidence status was promoted solely because a thematically related event was added.

## Reproduction

From the repository root: `python3 -B aipower/scripts/migrate_cross_stack.py` checks replay against the immutable baseline. The `--apply` flag writes RU/EN data only if inputs match the baseline or its expected output. Then run `python3 -B aipower/scripts/build.py`, `python3 -B aipower/scripts/validate.py` and, with Playwright and Chrome installed, `python3 -B aipower/tests/cross_stack_browser_test.py`.
