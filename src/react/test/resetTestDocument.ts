import { i18n } from '../app/i18n/i18n';

export async function resetTestDocument() {
  localStorage.clear();
  localStorage.setItem('lucky-games-language', 'en');
  localStorage.setItem('lucky-games-theme', 'dark');
  document.documentElement.lang = 'en';
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  if (themeColorMeta) {
    themeColorMeta.setAttribute('content', '#0b0c12');
  } else {
    const meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.content = '#0b0c12';
    document.head.appendChild(meta);
  }
  await i18n.changeLanguage('en');
}
