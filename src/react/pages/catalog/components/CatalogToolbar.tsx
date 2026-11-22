import { useTranslation } from 'react-i18next';

type CatalogToolbarProps = {
  gameCount: number;
  selectedGameTitle: string | null;
};

export function CatalogToolbar({ gameCount, selectedGameTitle }: CatalogToolbarProps) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-2xl font-semibold tracking-[-0.035em] sm:text-3xl">
            {t('catalog.title')}
          </h2>
          <span className="theme-border theme-muted rounded-full border px-2.5 py-1 text-xs font-semibold">
            {gameCount.toString().padStart(2, '0')}
          </span>
        </div>
        <p className="theme-muted mt-2 text-sm" aria-live="polite">
          {selectedGameTitle
            ? t('catalog.selected', { title: selectedGameTitle })
            : t('catalog.selectHint')}
        </p>
      </div>
    </div>
  );
}
