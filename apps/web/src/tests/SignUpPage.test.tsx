import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SignUpPage } from '../features/auth/SignUpPage';

const mocks = vi.hoisted(() => ({
  signup: vi.fn(),
  toggleMode: vi.fn(),
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    token: null,
    user: null,
    initializing: false,
    login: vi.fn(),
    signup: mocks.signup,
    logout: vi.fn(),
    refreshUser: vi.fn(),
    hasPermission: () => true,
    hasRole: () => true,
  }),
}));

vi.mock('../theme/ThemeContext', () => ({
  useThemeMode: () => ({ mode: 'light', toggleMode: mocks.toggleMode }),
}));

function renderPage() {
  return render(
    <MemoryRouter>
      <SignUpPage />
    </MemoryRouter>,
  );
}

describe('SignUpPage', () => {
  beforeEach(() => {
    mocks.signup.mockResolvedValue(undefined);
  });

  it('validates fields before creating an account', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText('Full name is required')).toBeInTheDocument();
    expect(screen.getByText('Email is required')).toBeInTheDocument();
    expect(mocks.signup).not.toHaveBeenCalled();
  });

  it('creates an account with the selected role', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByLabelText(/full name/i), 'Ada Lovelace');
    await user.type(screen.getByLabelText(/email address/i), 'ada@example.com');
    await user.type(screen.getByLabelText(/^password/i), 'Welcome@123');
    await user.click(screen.getByLabelText(/^role/i));
    await user.click(await screen.findByRole('option', { name: 'HR manager' }));
    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(mocks.signup).toHaveBeenCalledWith({
        fullName: 'Ada Lovelace',
        email: 'ada@example.com',
        password: 'Welcome@123',
        role: 'HR_MANAGER',
      });
    });
  });

  it('links back to the sign in page', () => {
    renderPage();
    expect(screen.getByRole('link', { name: /already have an account/i })).toHaveAttribute('href', '/login');
  });
});
