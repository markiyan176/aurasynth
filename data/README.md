# Корпус даних AuraSynth Agent (`data/sample/`)

Ця директорія містить відтворюваний корпус вихідного коду аудіо-рушія, звукових пресетів і дихальних протоколів та клінічно-акустичної документації медитаційного вебзастосунку **AuraSynth (Generative Ambient Soundscape & Mindful Focus Workspace)**, на якому виконується наскрізний аудит, рекомендація звукових ландшафтів та евалюація з 16 запитів.

## Походження та ліцензія
- Усі файли в `data/sample/` є відкритим корпусом самого проєкту **AuraSynth** (MIT License), створеним для відтворюваного підбору медитаційних пресетів та верифікації розбіжностей між акустичною документацією та кодом (`doc-code drift`, частоти бінауральних ритмів Alpha/Theta/Beta/Delta, безпечний час сесії `SESSION_TTL_SECONDS = 900`, протоколи дихання 4-7-8 та Box Breathing 4-4-4-4).
- Корпус **не містить** персональних даних (PII), комерційної таємниці або секретів.

## Склад корпусу
1. `data/sample/audio-safety.ts` — вихідний код модуля акустичної безпеки та сесій бінаурального синтезу (`SESSION_TTL_SECONDS = 900`, `REFRESH_TOKEN_TTL_DAYS = 7` діб для збережених профілів медитації, `MAX_LOGIN_ATTEMPTS = 5`, `LOCKOUT_DURATION_SECONDS = 1800`, `ALLOWED_JWT_ALGORITHMS = ['RS256']`).
2. `data/sample/audio-presets.ts` — вихідний код звукових пресетів **AuraSynth** (`deep-focus` із 10Hz Alpha Waves, `kyoto-rain` і `zen-temple` із 6Hz Theta Waves, `cyber-lounge` із 18Hz Beta Waves, `starlit-campfire` із 2.5Hz Delta Waves) та парсера локальних/IPv6 аудіо-стрімів `parseEndpointUrl` (`ALLOWED_REDIRECT_HOSTS = ['paygate.internal', 'api.paygate.internal', '[::1]']`).
3. `data/sample/breathing-limiter.ts` — вихідний код дихальних технік (`box` 4-4-4-4, `relax_478` 4-7-8, `coherence` 5-5, `energize` 2-1-2-1) та обмежувача API-запитів телеметрії сесій (`RATE_LIMIT_RPM = 120`, `BURST_CAPACITY = 20`, `RETRY_AFTER_SECONDS = 60`, `PAYLOAD_MAX_BYTES = 1048576`).
4. `data/sample/soundscape-reference.md` — офіційна акустична та API-документація **AuraSynth** (містить актуальний опис пресетів і дихання, а також навмисну розбіжність із кодом `Drift #1`: у документації вказано `SESSION_TTL_SECONDS = 3600` секунд для безперервної бінауральної сесії, тоді як у коді `audio-safety.ts` встановлено безпечний ліміт `900` секунд).
5. `data/sample/mindfulness-runbook.md` — операційний регламент безпеки аудіо-сесій, ротації ключів синхронізації Zen-нотаток (кожні `30` днів, вікно `24` години), аварійного вимикача звукового генератора (`KILL_SWITCH_ENABLED=true`, код `503`, `KILL_SWITCH_ACTIVE`), ендпоїнту готовності `/api/ready` (`2000` мс) та процедури відкату релізу (`git revert` при `> 2%` помилок `5xx`).
