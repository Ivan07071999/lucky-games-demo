import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import App from '../app/App';
import '../app/i18n/i18n';
import { resetTestDocument } from './resetTestDocument';

function renderApp(route = '/') {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <App />
    </MemoryRouter>,
  );
}

describe('App', () => {
  beforeEach(async () => {
    await resetTestDocument();
  });

  it('renders the catalog on the home route', () => {
    renderApp('/');
    expect(screen.getByRole('heading', { name: 'Game library' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Claw Machine' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Crowns of Kemet' })).toBeInTheDocument();
  });

  it('renders the about page route', () => {
    renderApp('/about');
    expect(screen.getByRole('heading', { name: 'A collection of demo games' })).toBeInTheDocument();
  });

  it('renders the not-found page for unknown routes', () => {
    renderApp('/nowhere');
    expect(
      screen.getByRole('heading', { name: 'Looks like you took a wrong turn' }),
    ).toBeInTheDocument();
  });

  it('toggles theme through useTheme and persists it', async () => {
    const user = userEvent.setup();
    renderApp('/');

    const page = document.querySelector('[data-theme="dark"]');
    expect(page).not.toBeNull();
    expect(localStorage.getItem('lucky-games-theme')).toBe('dark');

    await user.click(screen.getByRole('button', { name: 'Switch to light theme' }));

    await waitFor(() => {
      expect(document.querySelector('[data-theme="light"]')).not.toBeNull();
    });
    expect(localStorage.getItem('lucky-games-theme')).toBe('light');
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute('content')).toBe(
      '#f4f3ef',
    );
  });

  it('switches language through i18n and updates document lang', async () => {
    const user = userEvent.setup();
    renderApp('/');

    await waitFor(() => {
      expect(document.documentElement.lang).toBe('en');
    });

    await user.click(screen.getByRole('button', { name: 'Switch language to Russian' }));

    await waitFor(() => {
      expect(document.documentElement.lang).toBe('ru');
    });
    expect(screen.getByRole('heading', { name: 'Каталог игр' })).toBeInTheDocument();
  });
});
