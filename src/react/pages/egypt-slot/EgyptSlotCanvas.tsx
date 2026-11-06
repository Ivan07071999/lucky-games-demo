import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { EgyptSlotFlow } from '../../../games/egypt-slot/src/fsm/EgyptSlotFlow';
import { GameLoadError } from '../../shared/ui/GameLoadError';
import { GameLoadingSpinner } from '../../shared/ui/GameLoadingSpinner';

export function EgyptSlotCanvas() {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasFatalError, setHasFatalError] = useState(false);
  const [restartCount, setRestartCount] = useState(0);
  const loading = t('game.loading');
  const loadError = t('game.loadError');
  const recoveringRound = t('game.recoveringRound');
  const recoverRoundError = t('game.recoverRoundError');
  const incompatibleServer = t('game.incompatibleServer');
  const retry = t('game.retry');
  const insufficientBalance = t('game.insufficientBalance');

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let active = true;
    setHasFatalError(false);
    setIsLoading(true);
    const flow = new EgyptSlotFlow(
      container,
      {
        loading,
        loadError,
        recoveringRound,
        recoverRoundError,
        incompatibleServer,
        retry,
        insufficientBalance,
      },
      (loading) => {
        if (active) setIsLoading(loading);
      },
    );
    void flow.start().catch((error: unknown) => {
      if (!active) return;
      console.error('Failed to initialize Egypt slot', error);
      setIsLoading(false);
      setHasFatalError(true);
    });

    return () => {
      active = false;
      flow.stop();
    };
  }, [
    loading,
    loadError,
    recoveringRound,
    recoverRoundError,
    incompatibleServer,
    retry,
    insufficientBalance,
    restartCount,
  ]);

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
        aria-label={t('game.canvasLabel')}
        className="fixed inset-0 h-dvh w-dvw overflow-hidden bg-[#1b1621] [&>canvas]:block [&>canvas]:size-full"
      />
      {isLoading && !hasFatalError && <GameLoadingSpinner label={loading} />}
      {hasFatalError && <GameLoadError message={loadError} retry={retry} onRetry={retryGame} />}
    </>
  );
}
