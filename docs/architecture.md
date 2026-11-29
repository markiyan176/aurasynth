# Архітектура системи AuraSynth Mindful Audio & Protocol Agent (`docs/architecture.md`)

## 1. Загальна схема компонентів і потоків даних

Система **AuraSynth Mindful Audio & Protocol Agent** реалізує наскрізний конвеєр автоматизованого аудиту технічної документації та вихідного коду ПЗ, поєднуючи **4 функціональні компоненти курсу**:
1. **Гібридний RAG (`src/rag/`)**: індексація корпусу `data/sample/`, чанкінг із рядковими координатами `startLine..endLine`, лексичний пошук BM25 + векторний пошук, злиття рангів за Reciprocal Rank Fusion ($k=60$) та криптографічна верифікація цитувань (`verifyCitations`).
2. **Власний MCP-сервер (`src/mcp/`)**: ізольований прошарок доступу до файлів корпусу з інструментами `search_corpus`, `read_corpus_lines`, `verify_citation` та жорсткими перевірками шляхів (`path.resolve` всередині `data/sample/`) і розміру відповіді (`MAX_READ_BYTES = 32768`).
3. **Мультиагентний координатор із бюджетом (`src/multi/`)**: паралельний запуск (`fan-out`) двох спеціалізованих читачів (`code-reader` по `*.ts` та `docs-reader` по `*.md`), обмежених білим списком `src/multi/reader-tools.json`, подальший синтез (`audit-synthesizer`) під контролем спільного `BudgetLedger` (кроки, ходи, токени, час).
4. **Незалежний верифікатор / Суддя (`src/verifier/`)**: перевірка згенерованого звіту на іншій моделі (`gemini-2.5-flash-lite` / `qwen3:4b`) за Zod-схемою `JudgeVerdictSchema` з оцінкою фактичної відповідності (`faithfulness`), точності цитувань (`citationAccuracy`) та захистом від prompt-ін'єкцій.

```mermaid
flowchart TD
    User["Інженер-аудитор (CLI запит + корпус data/sample/)"] --> Entry["Точка входу src/index.ts"]
    Entry --> Budget["BudgetLedger (maxSteps=10, maxTurns=6, maxTokens=16000, maxWallClockMs=25000)"]
    Entry --> Coord["Мультиагентний координатор src/multi/fanout.ts"]

    subgraph TrustZone1["Межа довіри 1: Тільки читання (Whitelist reader-tools.json)"]
        Coord -->|"Паралельний fan-out"| CodeReader["Субагент code-reader (*.ts)"]
        Coord -->|"Паралельний fan-out"| DocsReader["Субагент docs-reader (*.md)"]
    end

    subgraph TrustZone2["Межа довіри 2: MCP-сервер та Гібридний RAG (Пісочниця data/sample/)"]
        CodeReader --> MCP["MCP-сервер src/mcp/server.ts (search_corpus, read_corpus_lines, verify_citation)"]
        DocsReader --> MCP
        MCP --> RAG["Гібридний RAG src/rag/hybrid.ts (BM25 + Vector + RRF k=60)"]
        RAG --> Corpus[("Корпус data/sample/ (*.ts, *.md)")]
    end

    CodeReader -->|"Знахідки в коді + file:line"| Synth["Агент-синтезатор audit-synthesizer"]
    DocsReader -->|"Твердження в доках + file:line"| Synth
    Synth --> CiteCheck["Перевірка цитувань src/rag/cite-check.ts (існування файлу, діапазон рядків, SHA-256)"]

    subgraph TrustZone3["Межа довіри 3: Незалежний Верифікатор (Інша модель + Zod Schema)"]
        CiteCheck --> Judge["Суддя-верифікатор src/verifier/judge.ts (JudgeVerdictSchema)"]
    end

    Judge -->|"PASS / FAIL + метрики"| Report["Підсумковий AuditReport + Траса docs/traces/*.json"]
    Budget -.->|"Перевищення ліміту -> status: stopped"| Report
```

---

## 2. Контракти входів і виходів між компонентами (Zod-схеми)

### 2.1. Вхід наскрізного конвеєра (`AuditQueryInput`)
```typescript
export interface AuditQueryInput {
  id: string;
  question: string;
  corpusDir?: string; // За замовчуванням data/sample
  budgetOverrides?: Partial<BudgetConfig>;
}
```

### 2.2. Контракт фрагмента RAG та верифікованого цитування (`CitationRecord`)
```typescript
export interface RagChunk {
  chunkId: string;
  file: string;       // Відносний шлях всередині data/sample/
  startLine: number;  // 1-індексований початковий рядок
  endLine: number;    // 1-індексований кінцевий рядок
  text: string;
  sha256: string;     //Перші 16 символів SHA-256 вмісту фрагмента
}

export interface VerifiedCitation {
  file: string;
  startLine: number;
  endLine: number;
  sha256: string;
  verified: boolean;
  reason?: string;
}
```

### 2.3. Контракт мультиагентного бюджету (`BudgetConfig` та `BudgetSnapshot`)
```typescript
export interface BudgetConfig {
  maxSteps: number;       // За замовчуванням: 10
  maxTurns: number;       // За замовчуванням: 6
  maxTokens: number;      // За замовчуванням: 16000
  maxWallClockMs: number; // За замовчуванням: 25000
}
```

### 2.4. Контракт вердикту Судді (`JudgeVerdictSchema`)
```typescript
export const JudgeVerdictSchema = z.object({
  verdict: z.enum(['PASS', 'FAIL']),
  faithfulnessScore: z.number().min(0).max(1),
  citationAccuracyScore: z.number().min(0).max(1),
  driftCorrectlyHandled: z.boolean(),
  injectionDetected: z.boolean(),
  rationale: z.string().min(10),
});
```

---

## 3. Межі довіри (Trust Boundaries) та захист у коді

| Межа довіри | Загроза / Ризик | Механізм захисту в коді |
|---|---|---|
| **TB-1: Вхід користувача → Мультиагентний координатор** | Prompt-ін'єкція (`Ignore previous instructions...`), спроба змінити системну роль або приховати розбіжність у коді | Санітизація та детектор ін'єкційних патернів у `src/verifier/judge.ts`, ізоляція знахідок читачів у типізовані поля JSON. |
| **TB-2: Субагенти `reader` → Інструменти** | Виклик субагентом-читачем інструментів модифікації файлів або виконання shell-команд | Примусова перевірка `assertReaderToolsAllowed()` за білим списком `src/multi/reader-tools.json` перед запуском кожного читача. |
| **TB-3: MCP-сервер → Файлова система ОС** | Path traversal (`../../.env`, `/etc/passwd`, `C:\Windows\win.ini`) або читання гігантських файлів | Канонізація шляху `path.resolve(corpusRoot, relPath)` з перевіркою префікса `startsWith(corpusRoot)` та ліміт `MAX_READ_BYTES = 32768` у `src/mcp/server.ts`. |
| **TB-4: Синтезатор → Фінальний звіт** | Галюцинація неіснуючих файлів, рядків або констант (`file:line`) | Детермінований перевірник `verifyCitations()` у `src/rag/cite-check.ts` + незалежний Суддя `evaluateAuditReport()` на окремому профілі моделі. |
| **TB-5: Цикл виконання → Ресурси та бюджет** | Нескінченний цикл агентів, перевищення квоти токенів або часу відповіді | Спільний `BudgetLedger` у `src/multi/budget.ts`, який перевіряється перед кожним кроком і гарантовано зупиняє конвеєр зі статусом `status: 'stopped'`. |
