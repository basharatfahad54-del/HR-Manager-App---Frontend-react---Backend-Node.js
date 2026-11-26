import { Box, Typography } from '@mui/material';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SectionCard } from '../common/SectionCard';
import { EmptyState } from '../common/States';

const COLORS = ['#2563eb', '#7c3aed', '#16a34a', '#f59e0b', '#dc2626', '#0891b2', '#db2777', '#65a30d'];

type BaseProps = {
  title: string;
  data: Array<Record<string, string | number>>;
  xKey?: string;
  yKey?: string;
  height?: number;
  emptyMessage?: string;
};

export function BarChartCard({ title, data, xKey = 'name', yKey = 'count', height = 280, emptyMessage }: BaseProps) {
  return (
    <SectionCard title={title}>
      {data.length === 0 ? (
        <EmptyState message={emptyMessage} />
      ) : (
        <Box sx={{ width: '100%', height }}>
          <ResponsiveContainer>
            <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.35} />
              <XAxis dataKey={xKey} tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip cursor={{ fill: 'rgba(148,163,184,0.12)' }} />
              <Bar dataKey={yKey} fill="#2563eb" radius={[6, 6, 0, 0]} maxBarSize={48} />
            </BarChart>
          </ResponsiveContainer>
        </Box>
      )}
    </SectionCard>
  );
}

export function LineChartCard({ title, data, xKey = 'month', yKey = 'employees', height = 280, emptyMessage }: BaseProps) {
  return (
    <SectionCard title={title}>
      {data.length === 0 ? (
        <EmptyState message={emptyMessage} />
      ) : (
        <Box sx={{ width: '100%', height }}>
          <ResponsiveContainer>
            <LineChart data={data} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.35} />
              <XAxis dataKey={xKey} tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Line type="monotone" dataKey={yKey} stroke="#2563eb" strokeWidth={2.5} dot={{ r: 4 }} activeDot={{ r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
        </Box>
      )}
    </SectionCard>
  );
}

export function PieChartCard({ title, data, xKey = 'name', yKey = 'count', height = 280, emptyMessage }: BaseProps) {
  return (
    <SectionCard title={title}>
      {data.length === 0 ? (
        <EmptyState message={emptyMessage} />
      ) : (
        <Box sx={{ width: '100%', height, display: 'flex' }}>
          <ResponsiveContainer>
            <PieChart>
              <Pie data={data} dataKey={yKey} nameKey={xKey} cx="50%" cy="50%" outerRadius={90} label>
                {data.map((entry, index) => (
                  <Cell key={`${entry[xKey]}-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </Box>
      )}
    </SectionCard>
  );
}

export function ChartLegend({ items }: { items: Array<{ label: string; value: string | number }> }) {
  return (
    <Box display="flex" flexWrap="wrap" gap={2}>
      {items.map((item) => (
        <Typography key={item.label} variant="caption" color="text.secondary">
          <strong>{item.label}:</strong> {item.value}
        </Typography>
      ))}
    </Box>
  );
}
