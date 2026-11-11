# Claw machine — state / FSM integration API

Спецификация прочитана из `feature` (в worktree `Ivan/claw-state-fsm` README ещё не смонтированы координатором).

## Phases (`fsm/transitions.ts`)

- `ClawPhaseName` — union: `booting | idle | descending | grabbing | ascending | delivering | releasing | presenting | returning`
- `clawPhaseTransitions` — граф с одним исходящим ребром на фазу (линейный цикл + `returning → idle`)
- `isAllowedClawTransition(from, to): boolean`
- `CLAW_PLAY_CYCLE_PHASES` — фазы между двумя `idle`

## PhaseManager (`fsm/PhaseManager.ts`)

```ts
constructor(
  initial: State,
  phases: PhaseRegistry<State, Graph>,
  transitions: Graph,
  cleanup: () => void,
  phaseSink?: PhaseSink<State>,
): PhaseManager

async start(): Promise<void>
stop(): void

readonly currentState: State | null
readonly isStopped: boolean
```

```ts
interface Phase<Name, Next> {
  readonly name: Name;
  enter(signal: AbortSignal): Promise<Next>;
  exit?(): void;
}

interface PhaseSink<State> {
  setPhase(phase: State | null): void;
}
```

Переходы сериализуются; недопустимый `next` бросает `Error`. `stop()` вызывает `abortController.abort()`, `exit` активной фазы, `phaseSink.setPhase(null)` и `cleanup`; после `stop` цикл не продолжается.

## GameStore (`stores/GameStore.ts`)

Реализует `PhaseSink<ClawPhaseName>`. Не хранит координаты механики.

| Поле / геттер     | Тип                       | Назначение                                                         |
| ----------------- | ------------------------- | ------------------------------------------------------------------ |
| `phase`           | `ClawPhaseName \| null`   | Текущая фаза FSM                                                   |
| `canMove`         | `boolean`                 | `idle` и цикл сброса не начат                                      |
| `canDrop`         | `boolean`                 | `idle` и цикл сброса не начат                                      |
| `dropCycleActive` | `boolean`                 | Блок повторного сброса до `idle`                                   |
| `carriedPrize`    | `ClawPrize \| null`       | Приз на клешне (не дублирует mechanics)                            |
| `lastRoundResult` | `DropRoundResult \| null` | Итог последнего цикла                                              |
| `deliveredPrizes` | `readonly ClawPrize[]`    | Снимок выданных призов (копия, только через `commitPrizeDelivery`) |
| `deliveredCount`  | `number`                  | Длина `deliveredPrizes`                                            |
| `isInPlayCycle`   | `boolean`                 | Между `descending` и `returning`                                   |

```ts
setPhase(phase: ClawPhaseName | null): void
tryBeginDropCycle(): boolean
setCarriedPrize(prize: ClawPrize | null): void
setLastRoundResult(result: DropRoundResult): void
commitPrizeDelivery(prize: ClawPrize): boolean
resetSession(): void
```

Типы: `ClawPrize { id, toyType }`, `DropRoundResult { outcome: 'success' | 'miss', prize: ClawPrize | null }`.

## Events (`events/`)

`ClawGameEvents`:

- `'ui:dropRequested': void`
- `'ui:resetFieldRequested': void`
- `'game:bootComplete': void`
- `'game:bootFailed': { message: string }`
- `'game:phaseChanged': { phase: ClawPhaseName }`
- `'prize:deliveryCommitted': { prize: ClawPrize }`
- `'round:presented': DropRoundResult`

`GameEmitter<ClawGameEvents>`:

```ts
emit(name, ...payload): void
on(name, listener, options?: { signal?: AbortSignal }): () => void
waitFor(name, options?: WaitForEventOptions): Promise<Payload>
destroy(): void
readonly isDestroyed: boolean
```

Подписка возвращает `unsubscribe`; `destroy()` снимает всех слушателей и отменяет `waitFor`.

## Wiring (для runtime / phases-flow)

1. `const store = new GameStore()`
2. `const emitter = new GameEmitter<ClawGameEvents>()`
3. `new PhaseManager(ClawPhaseName.booting, phases, clawPhaseTransitions, cleanup, store)`
4. В `idle` при `ui:dropRequested`: если `store.tryBeginDropCycle()`, фаза возвращает `descending`
5. В `releasing`: `store.commitPrizeDelivery(prize)` + `emitter.emit('prize:deliveryCommitted', { prize })` один раз
6. При смене фазы (опционально): `emitter.emit('game:phaseChanged', { phase })`
