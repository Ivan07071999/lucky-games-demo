# Claw Machine Compact Test Suite Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Заменить зеркальную структуру из 82 test-файлов компактным набором поведенческих unit/integration-тестов в стиле toybox, сохранив обязательное покрытие 80/80/80/75.

**Architecture:** Тестовые границы проходят по игровым сценариям (`claw`, `controls`, `cycle`, `heap`, `prize`, `session`), а не по production-файлам. Внутренние игровые сущности собираются в реальные графы через общие `setup/heap.ts` и `setup/cycle.ts`; моки остаются только на границах Pixi, DOM, assets, времени и random.

**Tech Stack:** TypeScript, Vitest 5, jsdom, PixiJS 8, V8 coverage, pnpm.

**Spec:** `docs/superpowers/specs/2026-11-25-claw-machine-compact-test-suite.md`

## Global Constraints

- Не менять production-код `src/games/claw-machine/src/**` ради прохождения или упрощения тестов.
- Не удалять старый suite, пока заменяющий поведенческий suite не проходит и не покрывает перечисленные риски.
- Сохранять thresholds: statements 80, lines 80, functions 80, branches 75; желательный запас 85/85/85/80.
- Не тестировать barrel exports, type-only модули и простые присваивания Pixi-компонентов напрямую.
- Не копировать `toybox` буквально: использовать его тестовые границы и приёмы, но адаптировать fixtures к API `claw-machine`.
- Каждый task выполняется отдельным агентом или последовательно; при параллельной работе один агент владеет только указанными целевыми файлами.

## Review Focus

- Проверки должны выражать пользовательское поведение или lifecycle-инвариант, а не текущую внутреннюю последовательность вызовов.
- Внутренние `ClawController`, FSM, phases, store и mechanics не должны быть полностью замоканы в сценариях `cycle` и `session`.
- Fake timers, random и physics frame stepping должны быть детерминированными и обязательно очищаться после теста.
- Ошибки/abort/stop должны проверять отсутствие оставшихся listeners, ticker callbacks, canvas и незавершённых действий.
- После удаления legacy suite не должно остаться импортов старых helpers.

---

### Task 1: Зафиксировать baseline и собрать единую тестовую среду

**Files:**

- Create: `src/games/claw-machine/test/setup/hooks.ts`
- Create: `src/games/claw-machine/test/setup/pixi.ts`
- Modify: `src/games/claw-machine/test/vitest.config.ts`
- Reference: `src/games/claw-machine/test/components/pixi-fakes.ts`
- Reference: `src/games/claw-machine/test/scene/scene-pixi-fakes.ts`
- Reference: `src/games/claw-machine/test/runtime/canvasJSDOMBoundary.ts`
- Reference: `src/games/claw-machine/test/controllers/claw-controller/canvasJSDOMBoundary.ts`

- [ ] Запустить текущий suite и сохранить в task-note исходные значения: files/tests, длительность, statements/branches/functions/lines.

Run: `pnpm exec vitest run --config src/games/claw-machine/test/vitest.config.ts --coverage.enabled=false`

Expected: 82 files / 389 tests pass до начала миграции.

- [ ] Запустить baseline coverage.

Run: `pnpm test:claw:coverage`

Expected: thresholds проходят; исходный ориентир около 97.71/91.59/98.86/98.34.

- [ ] В `setup/hooks.ts` объединить canvas/jsdom boundary, восстановление timers/mocks и общую очистку DOM после каждого теста.
- [ ] В `setup/pixi.ts` оставить один минимальный Pixi boundary. По возможности создавать реальные `Container`, `Graphics`, `Sprite`, `Texture`; fake-классы вводить только для API, которое jsdom выполнить не может.
- [ ] Подключить `setup/hooks.ts` через `setupFiles`, сохранив на переходном этапе включение старых nested tests.
- [ ] Не переносить в общий setup domain fixtures, random или ожидания конкретного теста.
- [ ] Проверить, что общий setup не меняет результат legacy suite.

Run: `pnpm exec vitest run --config src/games/claw-machine/test/vitest.config.ts --coverage.enabled=false`

Expected: те же 389 тестов проходят, canvas warning отсутствует.

- [ ] Commit.

```bash
git add src/games/claw-machine/test/setup src/games/claw-machine/test/vitest.config.ts
git commit -m "test: centralize claw test environment"
```

### Task 2: Объединить physics, pile и claw mechanics

**Files:**

- Create: `src/games/claw-machine/test/setup/heap.ts`
- Create: `src/games/claw-machine/test/heap.test.ts`
- Create: `src/games/claw-machine/test/claw.test.ts`
- Reference: `src/games/claw-machine/test/mechanics/**`
- Reference: `src/games/claw-machine/test/controllers/claw-controller/**`
- Reference: `src/games/claw-machine/test/config/gameConfig.test.ts`
- Reference: `src/games/claw-machine/test/config/toyLayout.test.ts`

- [ ] В `setup/heap.ts` создать маленькие фабрики игрушек/тел, frame driver `advanceUntilSettled`, поиск тела по id и общую проверку инвариантов: finite coordinates, границы поля, отсутствие недопустимого overlap, валидные состояния.
- [ ] Не переносить все старые fixtures. Оставить 3–4 канонических раскладки: пустое поле, одиночная игрушка, overlap candidates, небольшая устоявшаяся куча.
- [ ] В `heap.test.ts` сначала перенести поведение, которое должно сохраниться: инициализация layout, границы solver, settling, столкновения, frame-step invariance, выбор верхней/ближайшей игрушки, невозможность повторно выбрать delivered toy, rollback неуспешного grab.
- [ ] Добавить один параметризованный набор для значимых форм/радиусов вместо отдельных тестов каждой константы.
- [ ] В `claw.test.ts` проверить движение и clamp по X/Y/Z, sway и его предел, carry/release, grab success/miss, exact target, abort animation, cleanup ticker и безопасный повторный stop.
- [ ] Проверять состояние rig/field/scene на выходе, а не полную последовательность внутренних method calls.
- [ ] Запустить только новые файлы.

Run: `pnpm exec vitest run --config src/games/claw-machine/test/vitest.config.ts --coverage.enabled=false src/games/claw-machine/test/heap.test.ts src/games/claw-machine/test/claw.test.ts`

Expected: все новые tests pass; нет незавершённых timers или canvas warnings.

- [ ] Запустить полный переходный suite и coverage; если uncovered ветка представляет реальный риск, добавить кейс в `heap` или `claw`, а не отдельный module test.

Run: `pnpm test:claw:coverage`

Expected: thresholds проходят ещё до удаления legacy tests.

- [ ] Commit.

```bash
git add src/games/claw-machine/test/setup/heap.ts src/games/claw-machine/test/heap.test.ts src/games/claw-machine/test/claw.test.ts
git commit -m "test: cover claw mechanics by behavior"
```

### Task 3: Объединить controls и cabinet/scene behavior

**Files:**

- Create: `src/games/claw-machine/test/controls.test.ts`
- Create: `src/games/claw-machine/test/cabinet.test.ts`
- Modify: `src/games/claw-machine/test/setup/pixi.ts`
- Reference: `src/games/claw-machine/test/controllers/input/**`
- Reference: `src/games/claw-machine/test/controllers/InputController.test.ts`
- Reference: `src/games/claw-machine/test/components/**`
- Reference: `src/games/claw-machine/test/scene/**`
- Reference: `src/games/claw-machine/test/config/coordinates.test.ts`
- Reference: `src/games/claw-machine/test/config/geometry.test.ts`

- [ ] В `controls.test.ts` собрать real `KeyboardInput`, `DirectionMixer` и input controller с минимальными DOM/Pixi boundaries.
- [ ] Проверить arrows/WASD, противоположные направления, blur/focus, keyboard priority, joystick dead zone/full speed, Enter/Space drop без autorepeat, disabled controls вне idle и listener cleanup после stop.
- [ ] Не проверять `inputTypes`, mapping object и re-export напрямую: значения bindings должны проявиться в реальных keyboard events.
- [ ] В `cabinet.test.ts` проверить целостную сборку MainScene: scale/centering при resize, projection логических координат, глубинный порядок toys/claw/glass, обновление слоя при смене depth, основные controls/hatch visibility transitions.
- [ ] Простые визуальные фабрики (`front-glass`, `machine-cabinet`, `toy`) считать покрытыми через реальную сцену; не переносить assertions вида `instanceof`, `children.length` без визуального инварианта.
- [ ] При необходимости дополнить единый `setup/pixi.ts`, не создавать второй fake graph.
- [ ] Запустить новые tests.

Run: `pnpm exec vitest run --config src/games/claw-machine/test/vitest.config.ts --coverage.enabled=false src/games/claw-machine/test/controls.test.ts src/games/claw-machine/test/cabinet.test.ts`

Expected: tests pass в соответствующих node/jsdom projects.

- [ ] Проверить переходный coverage.

Run: `pnpm test:claw:coverage`

Expected: thresholds проходят.

- [ ] Commit.

```bash
git add src/games/claw-machine/test/controls.test.ts src/games/claw-machine/test/cabinet.test.ts src/games/claw-machine/test/setup/pixi.ts
git commit -m "test: consolidate claw controls and scene coverage"
```

### Task 4: Проверить полный игровой цикл, prize flow и generic primitives

**Files:**

- Create: `src/games/claw-machine/test/setup/cycle.ts`
- Create: `src/games/claw-machine/test/cycle.test.ts`
- Create: `src/games/claw-machine/test/prize.test.ts`
- Create: `src/games/claw-machine/test/primitives.test.ts`
- Reference: `src/games/claw-machine/test/phases-flow/**`
- Reference: `src/games/claw-machine/test/fsm/**`
- Reference: `src/games/claw-machine/test/events/**`
- Reference: `src/games/claw-machine/test/controllers/PrizeController.test.ts`
- Reference: `src/games/claw-machine/test/stores/**`

- [ ] В `setup/cycle.ts` собрать один реальный граф `GameStore + GameEmitter + PhaseManager + phases + ClawController + PrizeController` с управляемыми frame/time/random boundaries.
- [ ] Экспортировать только high-level операции: `startCycle`, `advanceToPhase`, `drop`, `abort`, `getListenerCount`, а не все внутренние зависимости.
- [ ] В `cycle.test.ts` проверить boot→idle, успешный захват, промах, slip/release, повторный drop во время цикла, возврат в idle, два последовательных раунда, abort в середине движения и отсутствие listeners/ticker callbacks после stop.
- [ ] Заменить десять отдельных phase-файлов параметризованной проверкой допустимой последовательности плюс сценариями, в которых важен side effect.
- [ ] В `prize.test.ts` проверить выдачу ровно один раз, score/store update, delivered toy removal, пустую выдачу, hatch/presentation state и два последовательных приза.
- [ ] В `primitives.test.ts` оставить только контракты, которые трудно надёжно вызвать через цикл: invalid FSM transition, waiter abort/timeout/listener cleanup, emitter unsubscribe и ошибка обработчика. Не тестировать enum/barrel exports.
- [ ] Запустить новые tests.

Run: `pnpm exec vitest run --config src/games/claw-machine/test/vitest.config.ts --coverage.enabled=false src/games/claw-machine/test/cycle.test.ts src/games/claw-machine/test/prize.test.ts src/games/claw-machine/test/primitives.test.ts`

Expected: полный цикл детерминирован, tests не зависят от wall-clock.

- [ ] Проверить переходный coverage.

Run: `pnpm test:claw:coverage`

Expected: thresholds проходят.

- [ ] Commit.

```bash
git add src/games/claw-machine/test/setup/cycle.ts src/games/claw-machine/test/cycle.test.ts src/games/claw-machine/test/prize.test.ts src/games/claw-machine/test/primitives.test.ts
git commit -m "test: cover claw game flow end to end"
```

### Task 5: Свести assets и session lifecycle к двум контрактным suites

**Files:**

- Create: `src/games/claw-machine/test/assets.test.ts`
- Create: `src/games/claw-machine/test/session.test.ts`
- Reference: `src/games/claw-machine/test/assets/**`
- Reference: `src/games/claw-machine/test/controllers/assets-controller/**`
- Reference: `src/games/claw-machine/test/application/**`
- Reference: `src/games/claw-machine/test/runtime/**`

- [ ] В `assets.test.ts` оставить manifest/key completeness, idempotent registration, shared load/ref-count unload, missing texture, load failure, destroy-during-load и повторный destroy.
- [ ] Мокать только `pixi.js Assets`; не мокать одновременно `ClawAssetLoader` и `AssetsController`, поскольку их взаимодействие является предметом теста.
- [ ] В `session.test.ts` проверить successful start, canvas mount, resize forwarding, stop teardown, double stop, asset/init failure cleanup, stop racing load/init, reset только в допустимом состоянии и успешный повторный start.
- [ ] Использовать реальный `GameContext` настолько, насколько позволяет jsdom; подменять Pixi `Application` и asset I/O как внешние boundaries.
- [ ] Запустить новые tests.

Run: `pnpm exec vitest run --config src/games/claw-machine/test/vitest.config.ts --coverage.enabled=false src/games/claw-machine/test/assets.test.ts src/games/claw-machine/test/session.test.ts`

Expected: lifecycle tests pass, DOM и mocks очищаются между кейсами.

- [ ] Проверить переходный coverage.

Run: `pnpm test:claw:coverage`

Expected: thresholds проходят.

- [ ] Commit.

```bash
git add src/games/claw-machine/test/assets.test.ts src/games/claw-machine/test/session.test.ts
git commit -m "test: consolidate claw assets and session lifecycle"
```

### Task 6: Удалить legacy suite и настроить честное coverage-измерение

**Files:**

- Delete: `src/games/claw-machine/test/application/`
- Delete: `src/games/claw-machine/test/assets/`
- Delete: `src/games/claw-machine/test/components/`
- Delete: `src/games/claw-machine/test/config/`
- Delete: `src/games/claw-machine/test/controllers/`
- Delete: `src/games/claw-machine/test/events/`
- Delete: `src/games/claw-machine/test/fsm/`
- Delete: `src/games/claw-machine/test/mechanics/`
- Delete: `src/games/claw-machine/test/phases-flow/`
- Delete: `src/games/claw-machine/test/runtime/`
- Delete: `src/games/claw-machine/test/scene/`
- Delete: `src/games/claw-machine/test/stores/`
- Modify: `src/games/claw-machine/test/vitest.config.ts`

- [ ] Перед удалением составить mapping каждого legacy `describe` к одному из новых behavior tests; необъяснимо потерянный риск перенести, низкоценностную implementation assertion явно пометить как удаляемую.
- [ ] Удалить все legacy каталоги одним изменением только после green новых suites.
- [ ] Ограничить `include` верхнеуровневыми `test/*.test.ts`; оставить `setup/**` только как imports/setupFiles.
- [ ] Из coverage исключить только доказанно декларативные файлы: barrel `index.ts`, re-export wrappers и type-only модули. Не исключать исполняемые configs, bindings, manifests или error branches ради достижения порога.
- [ ] Проверить отсутствие старых imports.

Run: `rg -n "pixi-fakes|scene-fixtures|phase-flow-harness|canvasJSDOMBoundary|ticker-harness|mechanics/toy-physics/fixtures" src/games/claw-machine/test`

Expected: no matches.

- [ ] Запустить compact suite.

Run: `pnpm exec vitest run --config src/games/claw-machine/test/vitest.config.ts --coverage.enabled=false`

Expected: 8–10 files, ориентировочно 90–150 tests, all pass.

- [ ] Запустить coverage и добавить только поведенчески значимые missing cases.

Run: `pnpm test:claw:coverage`

Expected: минимум 80 statements, 75 branches, 80 functions, 80 lines; желательно 85/80/85/85 или выше.

- [ ] Проверить size/mocking budgets.

Run: `rg --files src/games/claw-machine/test -g "*.test.ts"`

Expected: 8–10 test files.

Run: `rg -n "vi\.(mock|fn|spyOn|hoisted)" src/games/claw-machine/test -g "*.test.ts"`

Expected: не более 50 осмысленных mock sites.

- [ ] Commit.

```bash
git add -A src/games/claw-machine/test
git commit -m "test: replace claw module tests with behavior suites"
```

### Task 7: Финальная проверка и review

**Files:**

- Verify: `src/games/claw-machine/src/**`
- Verify: `src/games/claw-machine/test/**`
- Verify: `package.json`
- Verify: `pnpm-lock.yaml`

- [ ] Убедиться, что production-файлы, зависимости и lockfile не менялись без отдельного обоснования.

Run: `git diff --stat HEAD~6 -- src/games/claw-machine/src package.json pnpm-lock.yaml`

Expected: production/dependency diff empty.

- [ ] Запустить TypeScript.

Run: `pnpm exec tsc -b --pretty false`

Expected: exit 0.

- [ ] Запустить полный репозиторный Vitest, чтобы compact config не скрывал регрессии других областей.

Run: `pnpm test:run`

Expected: exit 0.

- [ ] Запустить claw coverage.

Run: `pnpm test:claw:coverage`

Expected: all thresholds pass.

- [ ] Запустить lint, format check и whitespace check.

Run: `pnpm exec eslint src/games/claw-machine/src src/games/claw-machine/test`

Expected: exit 0, no errors.

Run: `pnpm exec prettier --check src/games/claw-machine/test`

Expected: exit 0.

Run: `git diff --check`

Expected: no output, exit 0.

- [ ] Провести отдельное code review по критериям из `Review Focus`; особенно проверить, что уменьшение coverage не достигнуто чрезмерными exclusions.
- [ ] В итоговом отчёте сравнить before/after: files, tests, LOC, mock sites, duration и четыре coverage-метрики.

## Optional Follow-up: E2E parity with toybox

Не выполнять в рамках unit-test migration без отдельного запроса. Для полного совпадения стратегии toybox отдельным планом добавить 2–3 Playwright-сценария: boot/resize, управление и полный cycle, reload/reset/persistence. После появления E2E часть DOM-detail assertions можно будет убрать из `cabinet.test.ts` и `controls.test.ts`.
