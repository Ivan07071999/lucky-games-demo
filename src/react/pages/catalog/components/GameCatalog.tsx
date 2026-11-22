import { CatalogToolbar } from './CatalogToolbar';
import { GameCard } from './GameCard';
import { useGameCatalog } from '../hooks/useGameCatalog';

export function GameCatalog() {
  const { games, selectedGameId, selectedGameTitle, toggleGameSelection } = useGameCatalog();

  return (
    <section id="games" className="scroll-mt-8 pt-12 sm:pt-16">
      <CatalogToolbar gameCount={games.length} selectedGameTitle={selectedGameTitle} />

      <div className="mt-6 grid gap-5 md:grid-cols-2 lg:gap-6">
        {games.map((game) => (
          <GameCard
            key={game.id}
            game={game}
            isSelected={selectedGameId === game.id}
            onSelect={() => toggleGameSelection(game.id)}
          />
        ))}
      </div>
    </section>
  );
}
