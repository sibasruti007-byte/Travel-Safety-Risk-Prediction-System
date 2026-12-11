import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Navbar } from '../components/Navbar.jsx';
import { RiskBadge } from '../components/RiskBadge.jsx';
import { AuthProvider } from '../context/AuthContext.jsx';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { LandingPage } from '../pages/LandingPage.jsx';
import { LoginPage } from '../pages/LoginPage.jsx';

describe('Frontend Components & Landing Page', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: false,
        status: 404,
        json: async () => ({ error: 'Not found' }),
      }))
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders every RiskBadge level with visible text label and icon', () => {
    render(
      <div>
        <RiskBadge level="LOW" />
        <RiskBadge level="MODERATE" />
        <RiskBadge level="HIGH" />
        <RiskBadge level="UNKNOWN" />
      </div>
    );

    expect(screen.getByText('Low')).toBeInTheDocument();
    expect(screen.getByText('Moderate')).toBeInTheDocument();
    expect(screen.getByText('High')).toBeInTheDocument();
    expect(screen.getByText('Not available yet')).toBeInTheDocument();
  });

  it('renders Airport Wayfinding LandingPage with departure board, example route, and comparison sources', async () => {
    render(
      <ThemeProvider>
        <AuthProvider>
          <MemoryRouter>
            <LandingPage />
          </MemoryRouter>
        </AuthProvider>
      </ThemeProvider>
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /know the risks before you go/i })).toBeInTheDocument();
    });
    expect(screen.getAllByRole('button', { name: /check risks/i })).toHaveLength(1);
    expect(screen.getByText(/destination risk departures/i)).toBeInTheDocument();
    expect(screen.getAllByText('Not available yet').length).toBeGreaterThan(0);
    expect(screen.getAllByRole('tooltip').length).toBeGreaterThanOrEqual(15);
    expect(screen.getByText('Example')).toBeInTheDocument();
    expect(screen.getByText('Before you book')).toBeInTheDocument();
    expect(screen.getByText('During the trip')).toBeInTheDocument();
    expect(screen.getByText('US Department of State Travel Advisories')).toBeInTheDocument();
    expect(screen.getByText(/advisory disclaimer/i)).toBeInTheDocument();
  });

  it('renders LoginPage with demo account fill buttons and forgot-password link', async () => {
    render(
      <ThemeProvider>
        <AuthProvider>
          <MemoryRouter>
            <LoginPage />
          </MemoryRouter>
        </AuthProvider>
      </ThemeProvider>
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /^sign in$/i })).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /demo traveler/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /demo admin/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /forgot password/i })).toBeInTheDocument();
  });

  it('opens quick tools launcher and circular account menu from Navbar', async () => {
    render(
      <ThemeProvider>
        <AuthProvider>
          <MemoryRouter>
            <Navbar />
          </MemoryRouter>
        </AuthProvider>
      </ThemeProvider>
    );

    const toolsBtn = await screen.findByRole('button', { name: /safeway quick tools/i });
    fireEvent.click(toolsBtn);
    await waitFor(() => {
      expect(screen.getByRole('menu', { name: /safeway tools launcher/i })).toBeInTheDocument();
    });

    const accountBtn = screen.getByRole('button', { name: /open login and account menu/i });
    fireEvent.click(accountBtn);
    await waitFor(() => {
      expect(screen.getByRole('dialog', { name: /account panel/i })).toBeInTheDocument();
    });
  });
});
