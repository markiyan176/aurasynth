import fs from 'node:fs';
import path from 'node:path';
import { runMultiAgentAudit } from './multi/fanout.js';

export function runEndToEndDemo() {
  const tracesDir = path.resolve(process.cwd(), 'docs/traces');
  fs.mkdirSync(tracesDir, { recursive: true });

  // 1. Основний наскрізний прогін аудиту (виявлення розбіжності SESSION_TTL_SECONDS між кодом і документацією)
  const normalReport = runMultiAgentAudit({
    id: 'demo-drift-audit-01',
    question:
      'Перевір час життя сесії SESSION_TTL_SECONDS та політику блокування MAX_LOGIN_ATTEMPTS: чи є розбіжність (drift) між кодом audio-safety.ts та документацією soundscape-reference.md?',
  });

  const normalTracePath = path.join(tracesDir, 'demo-run-trace.json');
  fs.writeFileSync(normalTracePath, JSON.stringify(normalReport, null, 2), 'utf8');

  // 2. Прогін із жорстким бюджетом, що гарантовано зупиняє виконання (Budget Stop Trace)
  const stoppedReport = runMultiAgentAudit({
    id: 'demo-budget-stop-02',
    question: 'Повний аудит усіх констант безпеки та нормалізації IPv6 URL',
    budgetOverrides: {
      maxSteps: 2,
      maxTurns: 2,
      maxTokens: 600,
      maxWallClockMs: 5000,
    },
  });

  const stoppedTracePath = path.join(tracesDir, 'budget-stopped-trace.json');
  fs.writeFileSync(stoppedTracePath, JSON.stringify(stoppedReport, null, 2), 'utf8');

  return { normalReport, stoppedReport, normalTracePath, stoppedTracePath };
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('agent-cli.ts')) {
  const { normalReport, stoppedReport, normalTracePath, stoppedTracePath } = runEndToEndDemo();
  console.log('=== AuraSynth Mindful Audio & Protocol Agent: Наскрізний демонстраційний запуск ===');
  console.log(`Запит: ${normalReport.question}`);
  console.log(`Статус: ${normalReport.status} | Вердикт Судді: ${normalReport.judge.verdict}`);
  console.log(`Виявлено розбіжність (Drift): ${normalReport.driftDetected}`);
  console.log(`Відповідь: ${normalReport.answer}`);
  console.log(
    `Перевірені цитування (${normalReport.citations.length}): ${normalReport.citations
      .map((c) => `${c.file}:${c.startLine}-${c.endLine} [sha256=${c.sha256}, verified=${c.verified}]`)
      .join(', ')}`,
  );
  console.log(
    `Бюджет: steps=${normalReport.budget.stepsUsed}/${normalReport.budget.limits.maxSteps}, tokens=${normalReport.budget.tokensUsed}/${normalReport.budget.limits.maxTokens}`,
  );
  console.log(`Трасу успішного прогону збережено: ${normalTracePath}`);
  console.log('--- Перевірка примусової зупинки бюджетом ---');
  console.log(`Статус зупиненого прогону: ${stoppedReport.status} | Причина: ${stoppedReport.budget.stopReason}`);
  console.log(`Трасу зупинки бюджетом збережено: ${stoppedTracePath}`);
}
