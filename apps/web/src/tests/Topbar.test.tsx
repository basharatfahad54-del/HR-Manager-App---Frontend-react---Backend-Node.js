import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Topbar } from '../components/layout/Topbar';
import { authUser } from './fixtures';

const state = vi.hoisted(() => ({ current: {} as Record<string, unknown> }));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => state.current,
}));

vi.mock('../theme/ThemeContext', () => ({
  useThemeMode: () => ({ mode: 'light', toggleMode: vi.fn() }),
}));

vi.mock('../services/resources', () => ({
  activityService: { list: vi.fn().mockResolvedValue({ items: [], meta: undefined }) },
}));

function renderTopbar() {
  return render(
    <MemoryRouter initialEntries={['/dashboard']}>
      <Routes>
        <Route path="/" element={<div>Public home</div>} />
        <Route path="/dashboard" element={<Topbar onMenuClick={vi.fn()} />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('Topbar auth controls', () => {
  beforeEach(() => {
    state.current = {
      token: null,
      user: null,
      initializing: false,
      login: vi.fn(),
      signup: vi.fn(),
      logout: vi.fn().mockResolvedValue(undefined),
      refreshUser: vi.fn(),
      hasPermission: () => true,
      hasRole: () => true,
    };
  });

  it('shows sign in and sign up links in guest mode', async () => {
    renderTopbar();

    await waitFor(() => {
      expect(screen.getByRole('link', { name: /sign in/i })).toHaveAttribute('href', '/login');
      expect(screen.getByRole('link', { name: /sign up/i })).toHaveAttribute('href', '/signup');
    });
  });

  it('shows the active user and returns to the public view on logout', async () => {
    const user = userEvent.setup();
    state.current = {
      ...state.current,
      token: 'token',
      user: authUser,
    };
    renderTopbar();

    expect(screen.getByText(/HR Manager/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /logout/i }));

    await waitFor(() => {
      expect(state.current.logout).toHaveBeenCalled();
      expect(screen.getByText('Public home')).toBeInTheDocument();
    });
  });
});
