import { BrowserRouter } from 'react-router-dom';
import { type ReactNode } from 'react';
import { AuthProvider, AuthReady } from '../../context/AuthContext';
import { ToastProvider } from '../../context/ToastContext';
import { ThemeModeProvider } from '../../theme/ThemeContext';

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeModeProvider>
      <BrowserRouter>
        <AuthProvider>
          <ToastProvider>
            <AuthReady>{children}</AuthReady>
          </ToastProvider>
        </AuthProvider>
      </BrowserRouter>
    </ThemeModeProvider>
  );
}
