import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { HeaderActions } from './HeaderActions';

type CatalogHeaderProps = {
  language: 'ru' | 'en';
  theme: 'light' | 'dark';
  onThemeToggle: () => void;
};

export function CatalogHeader({ language, theme, onThemeToggle }: CatalogHeaderProps) {
  const { t } = useTranslation();

  return (
    <header className="theme-border theme-hero sticky top-0 z-50 border-b shadow-[0_8px_24px_rgba(0,0,0,0.08)]">
      <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8 lg:px-12">
        <a href="/#top" className="flex items-center gap-3" aria-label="Lucky Games">
          <img
            src="/lucky-games-mark.png"
            alt=""
            aria-hidden="true"
            className="size-10 rounded-xl object-contain"
          />
          <span className="leading-tight">
            <span className="block text-sm font-black tracking-[0.18em]">LUCKY</span>
            <span className="theme-subtle block text-[10px] font-bold tracking-[0.28em]">
              GAMES
            </span>
          </span>
        </a>
        <nav className="hidden items-center gap-8 text-sm font-medium md:flex">
          <Link className="theme-primary transition hover:text-[#849e42]" to="/#games">
            {t('nav.games')}
          </Link>
          <Link className="theme-muted transition hover:text-[#849e42]" to="/about">
            {t('nav.about')}
          </Link>
        </nav>
        <HeaderActions language={language} theme={theme} onThemeToggle={onThemeToggle} />
      </div>
    </header>
  );
}
