import { act, renderHook, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';
import { beforeEach, describe, expect, it } from 'vitest';
import { i18n } from '../app/i18n/i18n';
import '../app/i18n/i18n';
import { GameCatalog } from '../pages/catalog/components/GameCatalog';
import { useGameCatalog } from '../pages/catalog/hooks/useGameCatalog';
import { renderWithProviders } from './renderWithProviders';
import { resetTestDocument } from './resetTestDocument';

function I18nWrapper({ children }: { children: ReactNode }) {
  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>;
}

describe('catalog', () => {
  beforeEach(async () => {
    await resetTestDocument();
  });

  it('shows both game cards with visible titles and destination links', () => {
    renderWithProviders(<GameCatalog />);

    const clawLink = screen.getByRole('link', { name: /Claw Machine/i });
    const templeLink = screen.getByRole('link', { name: /Crowns of Kemet/i });

    expect(clawLink).toHaveAttribute('href', '/games/claw-machine');
    expect(templeLink).toHaveAttribute('href', '/games/egypt-slot');
    expect(screen.getByRole('heading', { name: 'Claw Machine' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Crowns of Kemet' })).toBeInTheDocument();
  });

  it('tracks selection and translated selected title through useGameCatalog', () => {
    const { result } = renderHook(() => useGameCatalog(), { wrapper: I18nWrapper });

    act(() => {
      result.current.toggleGameSelection('golden-temple');
    });
    expect(result.current.selectedGameId).toBe('golden-temple');
    expect(result.current.selectedGameTitle).toBe('Crowns of Kemet');

    act(() => {
      result.current.toggleGameSelection('golden-temple');
    });
    expect(result.current.selectedGameId).toBeNull();
    expect(result.current.selectedGameTitle).toBeNull();
  });
});
