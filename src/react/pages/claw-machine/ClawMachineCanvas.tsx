import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ClawMachineGame } from '../../../games/claw-machine/src/application/ClawMachineGame';
import { GameLoadError } from '../../shared/ui/GameLoadError';
import { GameLoadingSpinner } from '../../shared/ui/GameLoadingSpinner';

export function ClawMachineCanvas() {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasFatalError, setHasFatalError] = useState(false);
  const [restartCount, setRestartCount] = useState(0);
  const loading = t('game.loading');

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let active = true;
    const game = new ClawMachineGame();

    void game.start(container).then(
      () => {
        if (active) setIsLoading(false);
      },
      (error: unknown) => {
        if (!active) return;
        console.error('Failed to initialize Claw Machine', error);
        setIsLoading(false);
        setHasFatalError(true);
      },
    );

    return () => {
      active = false;
      game.stop();
    };
  }, [restartCount]);

  const retryGame = (): void => {
    setHasFatalError(false);
    setIsLoading(true);
    setRestartCount((count) => count + 1);
  };

  return (
    <>
      <div
        key={restartCount}
        ref={containerRef}
        role="img"
        aria-label={t('games.clawMachine.title')}
        className="fixed inset-0 h-dvh w-dvw overflow-hidden bg-[#1b1621] [&>canvas]:block [&>canvas]:size-full"
      />
      {isLoading && !hasFatalError && <GameLoadingSpinner label={loading} />}
      {hasFatalError && (
        <GameLoadError message={t('game.loadError')} retry={t('game.retry')} onRetry={retryGame} />
      )}
    </>
  );
}
