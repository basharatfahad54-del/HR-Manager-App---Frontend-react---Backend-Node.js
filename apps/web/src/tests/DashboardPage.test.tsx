import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import { dashboardData } from './fixtures';

const getDashboard = vi.hoisted(() => vi.fn());

vi.mock('../services/resources', () => ({
  dashboardService: { get: getDashboard },
}));

vi.mock('../components/charts/Charts', () => ({
  BarChartCard: ({ title }: { title: string }) => <div>{title}</div>,
  LineChartCard: ({ title }: { title: string }) => <div>{title}</div>,
  PieChartCard: ({ title }: { title: string }) => <div>{title}</div>,
}));

describe('DashboardPage', () => {
  it('renders live statistics and recent activity from the API', async () => {
    getDashboard.mockResolvedValue(dashboardData);
    render(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByTestId('dashboard-page')).toBeInTheDocument();
    });

    expect(screen.getByText('24')).toBeInTheDocument();
    expect(screen.getByText('21')).toBeInTheDocument();
    expect(screen.getByText('Created employee Jane Doe')).toBeInTheDocument();
    expect(screen.getByText('Employee growth (6 months)')).toBeInTheDocument();
    expect(screen.getByText('Employees by department')).toBeInTheDocument();
    expect(getDashboard).toHaveBeenCalled();
  });

  it('shows an error state when the API fails', async () => {
    getDashboard.mockRejectedValue(new Error('Network down'));
    render(<DashboardPage />);

    expect(await screen.findByText(/something went wrong/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();
  });
});
