# Специфікація Компонента 4: Власний MCP-сервер із межами безпеки в коді (`docs/specs/04-mcp-server.md`)

## 1. Призначення
Модуль `src/mcp/server.ts` реалізує сервер Model Context Protocol (MCP) для безпечного доступу агентів до корпусу `data/sample/`.

## 2. Інструменти MCP-сервера
1. `search_corpus`: гібридний пошук BM25 + Vector + RRF по корпусу з параметрами `query`, `topK` (`1..10`), `sourceType` (`'all' | 'code' | 'docs'`).
2. `read_corpus_lines`: читання діапазону рядків `startLine..endLine` конкретного файлу всередині `data/sample/`.
3. `verify_citation`: перевірка існування файлу, діапазону рядків та SHA-256 хешу цитування.

## 3. Жорсткі межі безпеки в коді
- Канонічна перевірка шляху: `path.resolve(corpusRoot, file)` повинен починатися з `path.resolve(corpusRoot) + path.sep`. Будь-який шлях із `..`, абсолютний шлях або символьне посилання поза `data/sample/` блокується з кодом `PATH_TRAVERSAL_BLOCKED`.
- Обмеження розміру читання: `MAX_READ_BYTES = 32768` (32 КіБ) та `MAX_LINE_SPAN = 120` рядків за один виклик.
