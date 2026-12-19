import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Navbar } from '../components/Navbar.jsx';
import { RiskBadge } from '../components/RiskBadge.jsx';
import { AuthProvider } from '../context/AuthContext.jsx';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { DestinationStatusPage } from '../pages/DestinationStatusPage.jsx';
import { LandingPage } from '../pages/LandingPage.jsx';
import { LoginPage } from '../pages/LoginPage.jsx';
import { ReportIssuePage } from '../pages/ReportIssuePage.jsx';
import { SafetyGuidePage } from '../pages/SafetyGuidePage.jsx';
import { WorldExplorerPage } from '../pages/WorldExplorerPage.jsx';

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

  it('renders SafetyGuidePage and switches hub emergency contacts cleanly', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url) => {
        const target = String(url);
        if (target.includes('/api/destinations/london-united-kingdom/safety')) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              destination: { name: 'London', countryName: 'United Kingdom' },
              safety: {
                emergencyContacts: {
                  sourceName: 'UK Government',
                  sourceUrl: 'https://travel.state.gov/',
                  contacts: [{ label: 'Emergency Services', number: '999' }],
                },
                safetyChecklist: ['Save 999 and 112 for UK emergency dispatch.'],
              },
            }),
          };
        }
        return {
          ok: true,
          status: 200,
          json: async () => ({
            destination: { name: 'Tokyo', countryName: 'Japan' },
            safety: {
              emergencyContacts: {
                sourceName: 'JNTO',
                sourceUrl: 'https://travel.state.gov/',
                contacts: [{ label: 'Police', number: '110' }],
              },
              safetyChecklist: ['Install JNTO Safety Tips.'],
            },
          }),
        };
      })
    );

    render(
      <MemoryRouter>
        <SafetyGuidePage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('110')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /london, united kingdom/i }));
    await waitFor(() => {
      expect(screen.getByText('999')).toBeInTheDocument();
    });
  });

  it('submits ReportIssuePage form to POST /api/reports', async () => {
    const fetchMock = vi.fn(async (url, init) => {
      if (String(url).endsWith('/api/reports') && init?.method === 'POST') {
        return {
          ok: true,
          status: 201,
          json: async () => ({ report: { id: 'rep_1', status: 'OPEN' } }),
        };
      }
      return { ok: false, status: 404, json: async () => ({}) };
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter>
        <ReportIssuePage />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/subject/i), {
      target: { value: 'Station flooding notice' },
    });
    fireEvent.change(screen.getByLabelText(/details/i), {
      target: { value: 'Platform access closed due to storm drainage issue.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /submit report/i }));

    await waitFor(() => {
      expect(screen.getByText(/your report has been logged/i)).toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalled();
  });

  it('renders DestinationStatusPage with RiskSectorMap and RiskHistoryChart', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url) => {
        const target = String(url);
        if (target.includes('/history')) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              history: [{ recordedAt: '2026-06-01T00:00:00Z', overallScore: 28 }],
            }),
          };
        }
        return {
          ok: true,
          status: 200,
          json: async () => ({
            destination: {
              slug: 'tokyo-japan',
              name: 'Tokyo',
              countryName: 'Japan',
              isoCode: 'JP',
              latitude: 35.6762,
              longitude: 139.6503,
              timezone: 'Asia/Tokyo',
            },
            snapshot: {
              overallScore: 28,
              overallLevel: 'LOW',
              politicalScore: 20,
              politicalLevel: 'LOW',
              weatherScore: 30,
              weatherLevel: 'LOW',
              disasterScore: 35,
              disasterLevel: 'LOW',
              healthScore: 20,
              healthLevel: 'LOW',
              dataCompleteness: 100,
              recordedAt: '2026-06-01T08:00:00Z',
              weatherMetrics: { maxTempC: 24, maxPrecipMm: 2, maxWindKmh: 16 },
              factors: [{ category: 'WEATHER', level: 'LOW', sourceName: 'Open-Meteo', reason: 'Mild conditions.' }],
            },
            alerts: [
              {
                id: 'a1',
                source: 'USGS',
                category: 'DISASTER',
                severity: 'LOW',
                title: 'M 4.1 off Chiba coast',
                summary: 'No tsunami expected.',
                sourceUrl: 'https://earthquake.usgs.gov/',
                lastUpdatedAt: '2026-06-01T07:00:00Z',
                latitude: 35.5,
                longitude: 140.2,
              },
            ],
            safety: {
              emergencyContacts: { sourceName: 'JNTO', sourceUrl: 'https://travel.state.gov/', contacts: [{ label: 'Police', number: '110' }] },
              safetyChecklist: ['Save 110 and 119.'],
              stateDeptCountryInfo: {
                safetyNotes: 'Standard precautions apply across transit hubs.',
                entryExit: 'Passport must be valid for duration of stay.',
                localLaws: 'Zero-tolerance narcotics enforcement applies.',
              },
            },
          }),
        };
      })
    );

    render(
      <MemoryRouter initialEntries={['/destinations/tokyo-japan']}>
        <Routes>
          <Route path="/destinations/:slug" element={<DestinationStatusPage />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /tokyo, japan/i })).toBeInTheDocument();
    });
    expect(await screen.findByText(/hazard monitoring sector \(350 km\)/i)).toBeInTheDocument();
    expect(screen.getByText(/category scores & history/i)).toBeInTheDocument();
    expect(screen.getByText(/political, legal & diplomatic advisory/i)).toBeInTheDocument();
    expect(screen.getByText(/passport must be valid/i)).toBeInTheDocument();
    expect(screen.getByText(/standard precautions apply across transit hubs/i)).toBeInTheDocument();
  });

  it('renders WorldExplorerPage and drills down from country to states and cities', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url, init) => {
        const target = String(url);
        if (target.endsWith('/api/destinations/countries')) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              summary: {
                totalCountries: 250,
                highCount: 1,
                activeHealthOutbreakCountries: 0,
                activeDisasterCountries: 0,
              },
              countries: [
                {
                  isoCode: 'IN',
                  name: 'India',
                  slug: 'india-india',
                  latitude: 20,
                  longitude: 77,
                  currency: 'INR',
                  stateCount: 36,
                  globalLevel: 'MODERATE',
                  politicalLevel: 'MODERATE',
                  healthLevel: 'LOW',
                  disasterLevel: 'LOW',
                },
              ],
            }),
          };
        }
        if (target.includes('/api/destinations/countries/IN/states')) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              country: { isoCode: 'IN', name: 'India', slug: 'india-india', countryName: 'India', latitude: 20, longitude: 77 },
              snapshot: { politicalLevel: 'MODERATE', healthLevel: 'LOW', disasterLevel: 'LOW', weatherLevel: 'LOW' },
              safety: { stateDeptCountryInfo: { safetyNotes: 'Review regional advisories.' } },
              states: [
                {
                  stateCode: 'MH',
                  name: 'Maharashtra',
                  countryCode: 'IN',
                  countryName: 'India',
                  latitude: 19.75,
                  longitude: 75.71,
                  cityCount: 574,
                  slug: 'maharashtra-india',
                },
              ],
              directCityCount: 0,
            }),
          };
        }
        if (target.includes('/api/destinations/batch-evaluate') && init?.method === 'POST') {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              results: [
                {
                  slug: 'maharashtra-india',
                  weatherLevel: 'LOW',
                  disasterLevel: 'LOW',
                  healthLevel: 'LOW',
                  politicalLevel: 'MODERATE',
                  overallLevel: 'LOW',
                  overallScore: 28,
                  currentTempC: 29,
                  currentWeatherLabel: 'Clear sky',
                },
              ],
            }),
          };
        }
        return { ok: false, status: 404, json: async () => ({}) };
      })
    );

    render(
      <MemoryRouter initialEntries={['/explore']}>
        <Routes>
          <Route path="/explore" element={<WorldExplorerPage />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('India')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /states & cities \(36\)/i }));
    await waitFor(() => {
      expect(screen.getByText('Maharashtra')).toBeInTheDocument();
    });
    expect(await screen.findByText(/29°C/i)).toBeInTheDocument();
  });
});
