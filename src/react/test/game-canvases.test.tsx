import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../app/i18n/i18n';
import '../app/i18n/i18n';
import { ClawMachineGame } from '../../games/claw-machine/src/application/ClawMachineGame';
import { EgyptSlotFlow } from '../../games/egypt-slot/src/fsm/EgyptSlotFlow';
import { ClawMachineCanvas } from '../pages/claw-machine/ClawMachineCanvas';
import { EgyptSlotCanvas } from '../pages/egypt-slot/EgyptSlotCanvas';
import { createClawRuntimeMock, createEgyptRuntimeMock } from './gameRuntimeMocks';
import { resetTestDocument } from './resetTestDocument';

vi.mock('../../games/claw-machine/src/application/ClawMachineGame', () => ({
  ClawMachineGame: vi.fn(),
}));

vi.mock('../../games/egypt-slot/src/fsm/EgyptSlotFlow', () => ({
  EgyptSlotFlow: vi.fn(),
}));

function renderCanvas(ui: ReactNode) {
  return render(<I18nextProvider i18n={i18n}>{ui}</I18nextProvider>);
}

describe('game canvases', () => {
  beforeEach(async () => {
    await resetTestDocument();
    vi.mocked(ClawMachineGame).mockReset();
    vi.mocked(EgyptSlotFlow).mockReset();
  });

  it('shows Claw Machine loading then ready when start succeeds', async () => {
    let resolveStart!: () => void;
    const stop = vi.fn();
    vi.mocked(ClawMachineGame).mockImplementation(
      createClawRuntimeMock({
        start: vi.fn(
          () =>
            new Promise<void>((resolve) => {
              resolveStart = resolve;
            }),
        ),
        stop,
      }),
    );

    renderCanvas(<ClawMachineCanvas />);

    expect(screen.getByRole('status', { name: 'Loading the game…' })).toBeInTheDocument();
    resolveStart();
    await waitFor(() => {
      expect(screen.queryByRole('status', { name: 'Loading the game…' })).not.toBeInTheDocument();
    });
    expect(screen.getByRole('img', { name: 'Claw Machine' })).toBeInTheDocument();
  });

  it('shows Claw Machine retry after init failure and creates a fresh runtime', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const stopFirst = vi.fn();
    const stopSecond = vi.fn();
    const startSecond = vi.fn().mockResolvedValue(undefined);
    vi.mocked(ClawMachineGame)
      .mockImplementationOnce(
        createClawRuntimeMock({
          start: vi.fn().mockRejectedValueOnce(new Error('boot failed')),
          stop: stopFirst,
        }),
      )
      .mockImplementationOnce(
        createClawRuntimeMock({
          start: startSecond,
          stop: stopSecond,
        }),
      );

    const user = userEvent.setup();
    renderCanvas(<ClawMachineCanvas />);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
    expect(errorSpy).toHaveBeenCalledWith('Failed to initialize Claw Machine', expect.any(Error));

    await user.click(screen.getByRole('button', { name: 'Retry' }));

    expect(stopFirst).toHaveBeenCalled();
    await waitFor(() => {
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
    expect(ClawMachineGame).toHaveBeenCalledTimes(2);
    expect(startSecond).toHaveBeenCalled();
    errorSpy.mockRestore();
  });

  it('stops Claw Machine on unmount and ignores a late start resolution', async () => {
    let resolveStart!: () => void;
    const stop = vi.fn();
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.mocked(ClawMachineGame).mockImplementation(
      createClawRuntimeMock({
        start: vi.fn(
          () =>
            new Promise<void>((resolve) => {
              resolveStart = resolve;
            }),
        ),
        stop,
      }),
    );

    const view = renderCanvas(<ClawMachineCanvas />);
    expect(screen.getByRole('status', { name: 'Loading the game…' })).toBeInTheDocument();
    view.unmount();
    expect(stop).toHaveBeenCalled();
    resolveStart();
    await waitFor(() => {
      expect(errorSpy).not.toHaveBeenCalled();
    });
    errorSpy.mockRestore();
  });

  it('shows Egypt slot loading then ready when start succeeds', async () => {
    let resolveStart!: () => void;
    vi.mocked(EgyptSlotFlow).mockImplementation(
      createEgyptRuntimeMock((onLoadingChange) => {
        const stop = vi.fn();
        return {
          start: vi.fn(
            () =>
              new Promise<void>((resolve) => {
                resolveStart = () => {
                  onLoadingChange?.(false);
                  resolve();
                };
              }),
          ),
          stop,
        };
      }),
    );

    renderCanvas(<EgyptSlotCanvas />);

    expect(screen.getByRole('status', { name: 'Loading the game…' })).toBeInTheDocument();
    resolveStart();
    await waitFor(() => {
      expect(screen.queryByRole('status', { name: 'Loading the game…' })).not.toBeInTheDocument();
    });
    expect(screen.getByRole('img', { name: 'Crowns of Kemet game canvas' })).toBeInTheDocument();
  });

  it('shows Egypt slot retry after init failure, rebuilds on retry, and stops on unmount', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const stop = vi.fn();
    vi.mocked(EgyptSlotFlow)
      .mockImplementationOnce(
        createEgyptRuntimeMock(() => ({
          start: vi.fn().mockRejectedValueOnce(new Error('boot failed')),
          stop,
        })),
      )
      .mockImplementationOnce(
        createEgyptRuntimeMock((onLoadingChange) => ({
          start: vi.fn().mockImplementation(async () => {
            onLoadingChange?.(false);
          }),
          stop,
        })),
      );

    const user = userEvent.setup();
    const view = renderCanvas(<EgyptSlotCanvas />);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });
    expect(errorSpy).toHaveBeenCalledWith('Failed to initialize Egypt slot', expect.any(Error));

    await user.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => {
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
    expect(EgyptSlotFlow).toHaveBeenCalledTimes(2);

    view.unmount();
    expect(stop).toHaveBeenCalled();
    errorSpy.mockRestore();
  });
});
