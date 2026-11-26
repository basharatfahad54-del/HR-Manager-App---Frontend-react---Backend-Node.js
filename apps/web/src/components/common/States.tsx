import { Alert, Box, Button, Skeleton, Stack, Typography } from '@mui/material';
import InboxOutlinedIcon from '@mui/icons-material/InboxOutlined';
import type { ReactNode } from 'react';

export function EmptyState({ message = 'No records found', action }: { message?: string; action?: ReactNode }) {
  return (
    <Stack alignItems="center" justifyContent="center" spacing={1.5} py={6} textAlign="center">
      <InboxOutlinedIcon color="disabled" sx={{ fontSize: 48 }} />
      <Typography color="text.secondary">{message}</Typography>
      {action}
    </Stack>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Stack spacing={2} my={2}>
      <Alert severity="error">{message}</Alert>
      {onRetry && (
        <Box>
          <Button variant="outlined" onClick={onRetry}>
            Try again
          </Button>
        </Box>
      )}
    </Stack>
  );
}

export function TableSkeleton({ rows = 5, columns = 6 }: { rows?: number; columns?: number }) {
  return (
    <Stack spacing={1.2} p={2}>
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <Stack direction="row" spacing={2} key={rowIndex}>
          {Array.from({ length: columns }).map((__, colIndex) => (
            <Skeleton key={colIndex} variant="rounded" height={28} sx={{ flex: 1 }} />
          ))}
        </Stack>
      ))}
    </Stack>
  );
}

export function PageSkeleton() {
  return (
    <Stack spacing={2}>
      <Skeleton variant="rounded" height={52} width={320} />
      <Stack direction="row" spacing={2}>
        {[0, 1, 2, 3].map((item) => (
          <Skeleton key={item} variant="rounded" height={110} sx={{ flex: 1 }} />
        ))}
      </Stack>
      <Skeleton variant="rounded" height={420} />
    </Stack>
  );
}
