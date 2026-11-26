import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProtectedRoute } from '../components/auth/ProtectedRoute';
import { authUser, allPermissions } from './fixtures';

const state = vi.hoisted(() => ({ current: {} as Record<string, unknown> }));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => state.current,
}));

function renderRoute(path = '/dashboard') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/login" element={<div>Login screen</div>} />
        <Route path="/unauthorized" element={<div>Unauthorized screen</div>} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute permissions={['dashboard:read']}>
              <div>Dashboard screen</div>
            </ProtectedRoute>
          }
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe('ProtectedRoute', () => {
  beforeEach(() => {
    state.current = {
      token: null,
      user: null,
      initializing: false,
      login: vi.fn(),
      logout: vi.fn(),
      hasPermission: () => false,
      hasRole: () => false,
    };
  });

  it('redirects unauthenticated users to the login page', () => {
    renderRoute();
    expect(screen.getByText('Login screen')).toBeInTheDocument();
  });

  it('redirects users without the required permission', () => {
    state.current = {
      ...state.current,
      token: 'token',
      user: { ...authUser, permissions: allPermissions.filter((permission) => permission !== 'dashboard:read') },
      hasPermission: (permission: string) => allPermissions.includes(permission as (typeof allPermissions)[number]) && permission !== 'dashboard:read',
    };

    renderRoute();
    expect(screen.getByText('Unauthorized screen')).toBeInTheDocument();
  });

  it('renders protected content for authorized users', () => {
    state.current = {
      ...state.current,
      token: 'token',
      user: authUser,
      hasPermission: (permission: string) => allPermissions.includes(permission as (typeof allPermissions)[number]),
    };

    renderRoute();
    expect(screen.getByText('Dashboard screen')).toBeInTheDocument();
  });
});
