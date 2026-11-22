import { lazy, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { Route, Routes } from 'react-router-dom';
import { useDocumentLanguage } from './hooks/useDocumentLanguage';
import { useTheme } from './hooks/useTheme';
import './i18n/i18n';
import { CatalogPage } from '../pages/catalog';
import { AboutPage } from '../pages/about/AboutPage';
import { NotFoundPage } from '../pages/not-found/NotFoundPage';
import { GameLoadingSpinner } from '../shared/ui/GameLoadingSpinner';

const EgyptSlotPage = lazy(() =>
  import('../pages/egypt-slot/EgyptSlotPage').then(({ EgyptSlotPage }) => ({
    default: EgyptSlotPage,
  })),
);

const ClawMachinePage = lazy(() =>
  import('../pages/claw-machine/ClawMachinePage').then(({ ClawMachinePage }) => ({
    default: ClawMachinePage,
  })),
);

function App() {
  const { i18n: activeI18n } = useTranslation();
  const language = activeI18n.resolvedLanguage?.startsWith('en') ? 'en' : 'ru';
  const { theme, toggleTheme } = useTheme();
  useDocumentLanguage(language);

  return (
    <Routes>
      <Route
        path="/"
        element={<CatalogPage language={language} theme={theme} onThemeToggle={toggleTheme} />}
      />
      <Route
        path="/about"
        element={<AboutPage language={language} theme={theme} onThemeToggle={toggleTheme} />}
      />
      <Route
        path="/games/egypt-slot"
        element={
          <Suspense fallback={<GameLoadingSpinner label={activeI18n.t('game.loading')} />}>
            <EgyptSlotPage />
          </Suspense>
        }
      />
      <Route
        path="/games/claw-machine"
        element={
          <Suspense fallback={<GameLoadingSpinner label={activeI18n.t('game.loading')} />}>
            <ClawMachinePage />
          </Suspense>
        }
      />
      <Route
        path="*"
        element={<NotFoundPage language={language} theme={theme} onThemeToggle={toggleTheme} />}
      />
    </Routes>
  );
}

export default App;
