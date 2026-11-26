import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LoginPage } from '../features/auth/LoginPage';

const mocks = vi.hoisted(() => ({
  login: vi.fn(),
  toggleMode: vi.fn(),
}));

vi.mock('../services/auth.service', () => ({
  authService: { login: mocks.login },
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    token: null,
    user: null,
    initializing: false,
    login: mocks.login,
    logout: vi.fn(),
    hasPermission: () => false,
    hasRole: () => false,
  }),
}));

vi.mock('../theme/ThemeContext', () => ({
  useThemeMode: () => ({ mode: 'light', toggleMode: mocks.toggleMode }),
}));

function renderPage() {
  return render(
    <MemoryRouter>
      <LoginPage />
    </MemoryRouter>,
  );
}

describe('LoginPage', () => {
  beforeEach(() => {
    mocks.login.mockResolvedValue({ data: { token: 'token', user: {} } });
  });

  it('shows validation errors for empty and invalid credentials', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();

    await user.type(screen.getByLabelText(/email address/i), 'not-an-email');
    await user.type(screen.getByLabelText(/^password/i), 'Demo@123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Enter a valid email address')).toBeInTheDocument();
    expect(mocks.login).not.toHaveBeenCalled();
  });

  it('submits valid credentials through the auth service', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByLabelText(/email address/i), 'hr@hrms.com');
    await user.type(screen.getByLabelText(/^password/i), 'Demo@123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(mocks.login).toHaveBeenCalledWith('hr@hrms.com', 'Demo@123');
    });
  });

  it('toggles the theme', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: /toggle theme/i }));

    expect(mocks.toggleMode).toHaveBeenCalledOnce();
  });
});
