# Специфікація Компонента 2: Мультиагентний fan-out із розподілом ролей та спільним бюджетом (`docs/specs/02-multiagent-budget.md`)

## 1. Призначення
Модуль `src/multi/` реалізує мультиагентну координацію трьох ролей (`code-reader`, `docs-reader`, `audit-synthesizer`) під управлінням спільного облікового регістра бюджету `BudgetLedger`.

## 2. Контракт бюджету (`BudgetLedger`)
- Відстежує 4 метрики: `steps` (`maxSteps`), `turns` (`maxTurns`), `tokens` (`maxTokens`), `wallClockMs` (`maxWallClockMs`).
- При перевищенні будь-якого з 4 лімітів переводить стан у `stopped = true`, фіксує `stopReason` (`maxSteps exceeded`, `maxTurns exceeded`, `maxTokens exceeded`, `maxWallClockMs exceeded`) і негайно зупиняє виконання конвеєра зі статусом `status: 'stopped'`.

## 3. Межі ролей (Role Whitelist)
- Білий список інструментів ролі `reader` зберігається у `src/multi/reader-tools.json` (`["search_corpus", "read_corpus_lines", "verify_citation"]`).
- Спроба передати ролі `reader` будь-який інструмент модифікації (`write_file`, `exec_shell`, `delete_file`) негайно викликає помилку `READER_TOOL_FORBIDDEN`.
