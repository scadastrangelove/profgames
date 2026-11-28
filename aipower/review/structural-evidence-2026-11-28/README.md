# Отбор 28 ноября 2026 / Evidence review

Исходная версия: v0.62, `b0f499d`. Двуязычный [пакет](accepted.json) содержит входные данные для миграции. В атлас принят материал по 14 новым карточкам исходного обзора; CVP и EuroHPC обновлены на старых ID. Закупка учётной платформы [армией США](https://www.army.mil/article/295461/us_army_awards_contract_to_modernize_ammunition_management) оставлена как контекст, а не свидетельство делегирования решения. Семь прогнозов, открытые вопросы и пример бюджетного теста на 5000 рублей сохранены в `selection`, отдельно от событий и их статусов.

Девять дополнительных карточек: программа OpenJS 50/50; прогноз Ашенбреннера; отдельные наблюдения Epoch для Abilene и Colossus 2; договорные условия Anthropic; июльский шлюз Genesis, октябрьский портфель проектов и ввод Lux; ноябрьское испытание METR. Дата наблюдения в каталоге не заменяет дату ввода объекта. Контракты сведены в одну карточку раскрытия. Имеющиеся карточки IPO, Berkeley Lab, Genesis и прежнего исследования METR переиспользованы через связи.

Новая карточка OpenJS о паузе датируется объявлением 11 сентября. Ноябрьское сообщение — датированное обновление на ней. Программа финансирования стартовала 25 сентября, во время первой паузы. Размер очереди, время до патча и реальные выплаты остаются открытыми. По Mandiant известен месяц публикации наблюдения, но не день сбоя. Обновления CVP и EuroHPC не переносят исходные события на ноябрьские даты наблюдений.

Release: 23 added events, two existing records enriched, one follow-up on the new pause record, 42 thematic memberships, 21 contextual links and 38 additional source URLs. Model estimates, measurements, forecasts and procurement terms have distinct scopes. No claim verdicts were promoted. The two Epoch estimates use the same methodology; the SEC spending caps are not amounts spent. The Genesis gateway and Lux do not establish a unified AGI development project.

Run from the repository root:
```sh
python3 -B aipower/scripts/migrate_structural_evidence.py
python3 -B aipower/scripts/build.py
python3 -B aipower/scripts/validate.py
node --test aipower/tests/global_courts_test.js aipower/tests/lenses_test.js aipower/tests/audit_navigation_test.js aipower/tests/audit_visuals_test.js
python3 -B aipower/tests/structural_evidence_browser_test.py
```
