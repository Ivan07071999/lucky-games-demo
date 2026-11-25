# Task 4 Report — Cycle, prize, and primitives behavior suites

**Date:** 2026-11-25  
**Branch:** Ivan/compact-cycle-flow  
**Worker task:** task_9044d6d22c38

## Delivered

| Artifact                                         | Purpose                                                                                                                                                                                                                                  |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/games/claw-machine/test/setup/cycle.ts`     | Real graph: `GameStore`, `GameEmitter`, `PhaseManager`, `createClawPhases`, `ClawController`, `PrizeController`; injectable time driver and random; high-level API: `startCycle`, `drop`, `abort`, `advanceToPhase`, `getListenerCount`. |
| `src/games/claw-machine/test/cycle.test.ts`      | Boot→idle, win, miss, slip, repeated drop rejection, return to idle, two rounds, mid-cycle abort, listener/ticker cleanup, transition graph sanity.                                                                                      |
| `src/games/claw-machine/test/prize.test.ts`      | Exactly-once delivery, store ledger, field removal, empty miss presentation, hatch progress, consecutive prizes, presenting events.                                                                                                      |
| `src/games/claw-machine/test/primitives.test.ts` | Invalid FSM transition, `EventWaiter` abort/timeout/cleanup, `GameEmitter` unsubscribe and listener error propagation.                                                                                                                   |

**Not touched:** `setup/heap.ts`, production `src/games/claw-machine/src/**`, legacy tests, vitest config.

## Verification

| Check                             | Result                                                                                 |
| --------------------------------- | -------------------------------------------------------------------------------------- |
| Focused Vitest (3 files)          | 23/23 passed                                                                           |
| `pnpm test:claw:coverage`         | 85 files, 412 tests passed; thresholds 80/75/80/80 met (98.58 / 94.22 / 98.86 / 99.27) |
| `pnpm exec tsc -b --pretty false` | exit 0                                                                                 |
| `git diff --check`                | clean                                                                                  |

### Focused run

```text
pnpm exec vitest run --config src/games/claw-machine/test/vitest.config.ts --coverage.enabled=false \
  src/games/claw-machine/test/cycle.test.ts \
  src/games/claw-machine/test/prize.test.ts \
  src/games/claw-machine/test/primitives.test.ts
```

## Design notes

- **Deterministic random:** Default `0.5` avoids guaranteed transport slip (`random === 0` always slips) while keeping grab success (`grabSuccessChance` 0.7).
- **Round driver:** Tests wait for `dropCycleActive` after `drop()` before `advanceToPhase(idle)` so boot-time idle is not confused with post-round idle.
- **Time:** Fake timers advance wall-clock waits (`waitForPhase`); ticker `tick()` drives claw/prize animations on the same steps.
- **Prize integration tests** mix full cycle harness with focused `createPresentingPhase` / `PrizeController` cases where cycle alone would be heavy.

## Concerns / follow-ups

1. Full-cycle win paths are sensitive to unified `random()` across grab and transport; document or split seeds if Task 2 `heap.ts` adds a shared random helper.
2. Slip scenario asserts outcome flexibility when physics does not force chute-edge release; a stricter slip assertion may need a seeded claw position helper (Task 2).
3. Transition graph test in `cycle.test.ts` duplicates `transitions.test.ts` lightly; acceptable until Task 6 legacy removal.

## Commit

Message: `test: cover claw game flow end to end`

---

## Fix round 1 (review follow-up)

**Reviewer issues addressed:** slip assertion strength, prize harness teardown, decoupled grab/transport random rolls.

### Changes

1. **`setup/cycle.ts`:** `CycleRandomRoll`, `createCycleRandom`, presets `cycleRandomWin` / `cycleRandomMiss` / `cycleRandomSlip`; expands per-round queues matching production call order (grab → transport will-slip → optional slip-progress).
2. **`cycle.test.ts`:** Slip test asserts prize attached through `delivering`, cleared before `releasing`, final `lastRoundResult` miss with zero deliveries and no hatch.
3. **`prize.test.ts`:** `active` handle list + `afterEach` `abort()` parity with `cycle.test.ts`; integration cases use `openHarness` / `cycleRandomWin`.

### Verification (fix round)

| Check                                     | Result                                        |
| ----------------------------------------- | --------------------------------------------- |
| Focused Vitest (cycle, prize, primitives) | 23/23 passed                                  |
| `pnpm test:claw:coverage`                 | 412/412 passed; 98.58 / 94.22 / 98.86 / 99.27 |
| `pnpm exec tsc -b --pretty false`         | exit 0                                        |
| `git diff --check`                        | clean                                         |

```text
pnpm exec vitest run --config src/games/claw-machine/test/vitest.config.ts --coverage.enabled=false \
  src/games/claw-machine/test/cycle.test.ts \
  src/games/claw-machine/test/prize.test.ts \
  src/games/claw-machine/test/primitives.test.ts
```
