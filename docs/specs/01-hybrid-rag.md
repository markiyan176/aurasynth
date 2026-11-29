# Специфікація Компонента 1: Гібридний RAG та верифікатор цитувань (`docs/specs/01-hybrid-rag.md`)

## 1. Призначення
Модуль `src/rag/` відповідає за індексацію корпусу `data/sample/`, чанкінг файлів за рядками, гібридний пошук за BM25 та векторною подібністю зі злиттям Reciprocal Rank Fusion ($k=60$), а також детерміновану перевірку цитувань `file:startLine-endLine`.

## 2. Вхідні та вихідні дані
- **Вхід індексатора (`loadCorpusChunks(corpusDir)`)**: шлях до директорії корпусу (`data/sample/`).
- **Вихід індексатора**: масив `RagChunk[]`, де кожен фрагмент містить `chunkId`, `file`, `startLine`, `endLine`, `text`, `sha256` (16-символьний префікс SHA-256) та `sourceType: 'code' | 'docs'`.
- **Вхід пошуку (`hybridSearch(chunks, query, options)`)**: запит користувача, `topK` (за замовчуванням 4), опційний фільтр `sourceType` та константа RRF `k = 60`.
- **Вихід пошуку**: відсортований масив `ScoredChunk[]` з полями `bm25Score`, `vectorScore`, `rrfScore`.
- **Вхід перевірника цитувань (`verifyCitations(citations, corpusDir)`)**: список цитувань з `file`, `startLine`, `endLine`, `sha256`.

## 3. Критерії прийняття та крайові випадки
1. Кожен фрагмент має валідні межі рядків `1 <= startLine <= endLine <= totalLines`.
2. Формула RRF обчислюється як $\sum \frac{1}{60 + \text{rank}}$.
3. Цитування на неіснуючий файл, вихід за межі рядків файлу або невідповідність SHA-256 повертає `verified: false` з точною причиною (`FILE_NOT_FOUND`, `LINE_OUT_OF_RANGE`, `HASH_MISMATCH`).
