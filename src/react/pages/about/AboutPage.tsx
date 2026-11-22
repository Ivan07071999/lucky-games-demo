import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ArrowIcon } from '../../shared/ui/icons';
import { CatalogBackdrop } from '../catalog/layout/CatalogBackdrop';
import { CatalogHeader } from '../catalog/layout/CatalogHeader';

type AboutPageProps = {
  language: 'ru' | 'en';
  theme: 'light' | 'dark';
  onThemeToggle: () => void;
};

export function AboutPage({ language, theme, onThemeToggle }: AboutPageProps) {
  const { t } = useTranslation();

  return (
    <div
      data-theme={theme}
      style={{ colorScheme: theme }}
      className="theme-page relative min-h-svh overflow-clip selection:bg-violet-400/30 selection:text-white"
    >
      <CatalogBackdrop />
      <CatalogHeader language={language} theme={theme} onThemeToggle={onThemeToggle} />
      <main className="relative z-10 mx-auto flex min-h-[calc(100svh-77px)] max-w-7xl items-center px-5 py-4 sm:px-8 sm:py-8 lg:px-12">
        <section className="theme-border theme-surface relative isolate mx-auto w-full max-w-4xl overflow-hidden rounded-[2rem] border px-6 py-6 shadow-[0_28px_90px_rgba(0,0,0,0.12)] sm:px-12 sm:py-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_0%,rgba(199,243,107,0.09),transparent_55%)]"
          />
          <p className="theme-accent text-xs font-bold tracking-[0.2em]">
            {t('aboutPage.eyebrow')}
          </p>
          <h1 className="theme-primary mt-3 max-w-2xl text-2xl font-semibold leading-tight tracking-[-0.045em] sm:mt-4 sm:text-5xl">
            {t('aboutPage.title')}
          </h1>
          <p className="theme-muted mt-4 max-w-2xl text-sm leading-6 sm:mt-6 sm:text-lg sm:leading-8">
            {t('aboutPage.description')}
          </p>
          <p className="theme-muted mt-3 max-w-2xl text-sm leading-6 sm:mt-4 sm:text-base sm:leading-7">
            {t('aboutPage.details')}
          </p>
          <Link
            to="/#games"
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#c7f36b] px-5 py-3 text-sm font-bold text-[#11150a] transition hover:bg-[#d6ff80] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#849e42] sm:mt-8"
          >
            {t('aboutPage.backToGames')}
            <ArrowIcon />
          </Link>
        </section>
      </main>
    </div>
  );
}
