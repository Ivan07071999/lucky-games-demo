import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { games } from '../model/games';

export function useGameCatalog() {
  const { t } = useTranslation();
  const [selectedGameId, setSelectedGameId] = useState<string | null>(null);

  const selectedGame = games.find((game) => game.id === selectedGameId);
  const selectedGameTitle = selectedGame ? t(`games.${selectedGame.translationKey}.title`) : null;

  function toggleGameSelection(gameId: string) {
    setSelectedGameId((currentGameId) => (currentGameId === gameId ? null : gameId));
  }

  return {
    games,
    selectedGameId,
    selectedGameTitle,
    toggleGameSelection,
  };
}
