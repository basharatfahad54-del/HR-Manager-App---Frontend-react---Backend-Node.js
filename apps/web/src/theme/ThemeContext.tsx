import { createTheme, ThemeProvider, type PaletteMode, type Theme } from '@mui/material/styles';
import { CssBaseline } from '@mui/material';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

type ThemeContextValue = { mode: PaletteMode; toggleMode: () => void };
const ThemeContext = createContext<ThemeContextValue | null>(null);
const MODE_KEY = 'hrms.theme';

function buildTheme(mode: PaletteMode): Theme {
  return createTheme({
    palette: {
      mode,
      primary: { main: '#2563eb', light: '#60a5fa', dark: '#1d4ed8' },
      secondary: { main: '#7c3aed' },
      success: { main: '#16a34a' },
      warning: { main: '#d97706' },
      error: { main: '#dc2626' },
      background:
        mode === 'light'
          ? { default: '#f5f7fb', paper: '#ffffff' }
          : { default: '#0b1220', paper: '#131c2e' },
    },
    shape: { borderRadius: 12 },
    typography: {
      fontFamily: 'Inter, system-ui, sans-serif',
      h4: { fontWeight: 700 },
      h5: { fontWeight: 700 },
      h6: { fontWeight: 700 },
      button: { textTransform: 'none', fontWeight: 600 },
    },
    components: {
      MuiPaper: {
        styleOverrides: { root: { backgroundImage: 'none' } },
      },
      MuiCard: {
        styleOverrides: {
          root: { borderRadius: 16, border: '1px solid rgba(148,163,184,0.18)' },
        },
      },
      MuiTableCell: {
        styleOverrides: {
          head: { fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: 0.4 },
        },
      },
      MuiButton: {
        styleOverrides: { root: { borderRadius: 10, boxShadow: 'none' } },
      },
    },
  });
}

export function ThemeModeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<PaletteMode>(() =>
    localStorage.getItem(MODE_KEY) === 'dark' ? 'dark' : 'light',
  );
  const theme = useMemo(() => buildTheme(mode), [mode]);

  useEffect(() => {
    localStorage.setItem(MODE_KEY, mode);
  }, [mode]);

  const value = useMemo<ThemeContextValue>(
    () => ({ mode, toggleMode: () => setMode((current) => (current === 'light' ? 'dark' : 'light')) }),
    [mode],
  );

  return (
    <ThemeContext.Provider value={value}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </ThemeContext.Provider>
  );
}

export function useThemeMode(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useThemeMode must be used inside ThemeModeProvider');
  return context;
}
