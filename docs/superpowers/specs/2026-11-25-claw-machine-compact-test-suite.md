# Компактная тестовая архитектура claw-machine

## Цель

Сократить и упростить unit/integration-тесты `claw-machine`, сохранив проверку игровых рисков и обязательные пороги покрытия: statements/lines/functions не ниже 80%, branches не ниже 75%.

## Сравнение с toybox

Проанализирован эталон `E:/projects/demo/pixi-demos/games/toybox`.

| Метрика                                                  |      toybox |      claw-machine сейчас |
| -------------------------------------------------------- | ----------: | -----------------------: |
| Production-файлы                                         |          80 |                       79 |
| Production LOC                                           |       8 397 |                    4 445 |
| Unit/integration test-файлы                              |          12 |                       82 |
| Test LOC                                                 |       2 785 |                    6 883 |
| Тест-кейсы                                               |         110 |                      389 |
| Явные `vi.mock`/`vi.fn`/`vi.spyOn`/`vi.hoisted` в тестах |           7 |                      222 |
| Общие setup/helper-файлы                                 | 4 / 506 LOC |           11 / 1 077 LOC |
| E2E-файлы                                                |           3 | 0 в области claw-machine |

`toybox` не зеркалирует каждый production-модуль отдельным тестом. Его 12 файлов названы по наблюдаемому поведению: `claw`, `controls`, `cycle`, `heap`, `floor`, `session`, `cabinet`, `depth-order` и т. п. Один тестовый файл проверяет несколько сотрудничающих классов через реальный объектный граф.

## Что в toybox сделано удачно

1. **Тестовые границы совпадают с игровыми сценариями.** Например, `cycle.test.ts` проверяет полный успешный цикл, промах, срыв игрушки, повторные раунды и очистку слушателей, а не каждую фазу в отдельном файле.
2. **Моки используются только на настоящих границах.** В основном это управляемый random, callbacks, storage и отдельные наблюдаемые методы. Внутренние сущности игры обычно реальные.
3. **Дорогие и сложные fixtures централизованы.** `setup/heap.ts` хранит генераторы состояний и общие инварианты, `setup/cycle.ts` собирает реальный игровой контекст и двигает его по кадрам.
4. **Детерминизм вместо большого числа локальных заглушек.** Кучи заранее строятся по seed в `globalSetup`, затем клонируются в тесты.
5. **Среда настраивается один раз.** Canvas, `matchMedia`, шрифты и MobX-настройки находятся в общем `setupFiles`, а не дублируются по папкам.
6. **Типы и декларативные модули не тестируются ради строки покрытия.** Общая конфигурация исключает `types.ts`, `tokens.ts`, `constants.ts` и mocks из coverage.
7. **Критические браузерные потоки вынесены в E2E.** Три Playwright-сценария проверяют boot, управление клешнёй, прохождение фаз, persistence и reset.

## Почему текущий claw-machine раздут

- Структура `test/` почти полностью повторяет `src/`: один production-файл часто означает один test-файл.
- Проверяется много низкоценностных деталей: barrel-export (`index.test.ts`), type-only контракты, перечисления, форма констант, конструкторы простых Pixi-компонентов.
- Одно поведение проверяется на нескольких уровнях одновременно: отдельная фаза, FSM, контроллер и затем `GameContext`.
- Сцена и application тестируются через массивные графы моков. Только `scene/MainScene.test.ts` содержит 52 mock-вызова, а `application/ClawMachineGame.test.ts` — 21.
- Две почти одинаковые Pixi fake-инфраструктуры находятся в `components` и `scene`; canvas boundary также продублирован.
- Текущие 97.71% statements / 91.59% branches / 98.86% functions / 98.34% lines намного выше заявленного требования около 80%, поэтому suite оптимизирует максимальный процент, а не стоимость поддержки.

## Целевая структура

```text
src/games/claw-machine/test/
├── setup/
│   ├── hooks.ts
│   ├── pixi.ts
│   ├── heap.ts
│   └── cycle.ts
├── assets.test.ts
├── cabinet.test.ts
├── claw.test.ts
├── controls.test.ts
├── cycle.test.ts
├── heap.test.ts
├── prize.test.ts
├── primitives.test.ts
├── session.test.ts
└── vitest.config.ts
```

Допустимо оставить 8–10 test-файлов и 3–4 setup-файла. Количество файлов важнее сократить, чем искусственно уменьшить число осмысленных `it`-кейсов.

## Ответственность целевых наборов

| Целевой тест         | Покрываемое поведение                                                         | Заменяет текущие области                                                        |
| -------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `assets.test.ts`     | manifest, регистрация, shared load/unload, ошибка и destroy во время загрузки | `assets/**`, `controllers/assets-controller/**`                                 |
| `cabinet.test.ts`    | layout, projection, resize, depth/layer order, основные визуальные инварианты | `components/**`, `scene/**`, layout-часть `config/**`                           |
| `claw.test.ts`       | движение, clamp, sway, grab, carry/release, animation abort                   | `mechanics/ClawRig`, `ClawSway`, `controllers/claw-controller/**`               |
| `controls.test.ts`   | keyboard/joystick mixing, drop, focus/blur, запрет ввода вне idle, cleanup    | `controllers/input/**`, верхний `InputController`, управляющие компоненты сцены |
| `cycle.test.ts`      | boot→idle, win/miss, slip, повторный drop, полный возврат, abort и cleanup    | `phases-flow/**`, большая часть `fsm/**`, orchestration в `GameContext`         |
| `heap.test.ts`       | body store, solver, границы, overlap, pickup selection, frame invariance      | `mechanics/toy-physics/**`, `ToyField`, `pickupRules`, `performGrab`            |
| `prize.test.ts`      | доставка, выдача ровно один раз, hatch/floor presentation, score/store        | `PrizeController`, prize-компоненты, store prize behavior                       |
| `primitives.test.ts` | только трудно достижимые через цикл ошибки/abort generic-примитивов           | `events/**`, остаток `fsm/**`                                                   |
| `session.test.ts`    | start/stop/reset, load failure, stop-during-start, resize, повторный запуск   | `application/**`, `runtime/**`, lifecycle-часть stores                          |

## Что удалить без прямой замены

- Тесты barrel-export: `config/index`, `events/index`, `fsm/index`, `mechanics/index`, `stores/index`.
- Type-only тесты: `inputTypes`, `toyPhysicsTypes`, `clawSceneTypes`, `prizeTypes`.
- Проверки простых констант и enum, если их значение уже наблюдается в сценарии.
- Тесты Pixi-компонентов, проверяющие только тип экземпляра, число детей или непосредственное присваивание свойства.
- Повторные harness-тесты одного класса, если тот же контракт уже проверяется в целевом поведенческом suite.

## Правила миграции

1. Production-код не менять ради упрощения тестов.
2. Сначала создать новый поведенческий suite и добиться его прохождения; только затем удалить заменённые старые файлы.
3. Предпочитать реальные внутренние сущности. Мокать Pixi/browser/assets/time/random только там, где это внешняя или недетерминированная граница.
4. Не добавлять отдельный тест только ради одной uncovered строки. Сначала проверить, представляет ли строка пользовательский или lifecycle-риск.
5. Type-only/barrel-файлы исключить из coverage, но исполняемые manifests/configuration оставить в измерении и проверять косвенно или одним контрактным тестом.
6. После каждого этапа запускать узкий suite, затем общий claw suite и coverage.

## Критерии готовности

- 8–10 test-файлов, не более 4 общих setup/helper-файлов.
- Ориентир: 90–150 содержательных test cases вместо 389.
- Ориентир: не более 3 500 строк тестов вместе с setup.
- Не более 50 явных mock-вызовов; отсутствие полных моков внутренних игровых подсистем.
- Coverage: statements/lines/functions ≥ 80%, branches ≥ 75%; рекомендуемый запас — 85/85/85/80.
- Полный Vitest, TypeScript, ESLint, Prettier и `git diff --check` проходят.
- E2E не входит в эту миграцию. Если требуется полное соответствие подходу toybox, отдельным этапом добавляются 2–3 Playwright smoke-flow сценария.
