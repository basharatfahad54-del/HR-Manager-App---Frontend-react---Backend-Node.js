import { Box, Card, CardContent, Stack, Typography } from '@mui/material';
import type { ReactNode } from 'react';

type Props = {
  label: string;
  value: number | string;
  icon: ReactNode;
  color?: string;
  caption?: string;
};

export function StatCard({ label, value, icon, color = '#2563eb', caption }: Props) {
  return (
    <Card sx={{ height: '100%', transition: 'transform .18s ease', '&:hover': { transform: 'translateY(-2px)' } }}>
      <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2}>
          <Box>
            <Typography variant="body2" color="text.secondary" fontWeight={600}>
              {label}
            </Typography>
            <Typography variant="h4" component="p" mt={1} mb={0}>
              {value}
            </Typography>
            {caption && (
              <Typography variant="caption" color="text.secondary">
                {caption}
              </Typography>
            )}
          </Box>
          <Box
            sx={{
              width: 44,
              height: 44,
              borderRadius: 2,
              display: 'grid',
              placeItems: 'center',
              color,
              bgcolor: `${color}1f`,
            }}
          >
            {icon}
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}
