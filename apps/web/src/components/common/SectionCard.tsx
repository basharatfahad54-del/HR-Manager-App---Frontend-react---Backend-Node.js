import { Card, CardContent, CardHeader, Divider, type CardHeaderProps } from '@mui/material';
import type { ReactNode } from 'react';

type Props = {
  title?: string;
  subheader?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  divider?: boolean;
  padding?: number;
  id?: string;
  sx?: CardHeaderProps['sx'];
};

export function SectionCard({ title, subheader, action, children, divider = true, padding = 2, id, sx }: Props) {
  return (
    <Card id={id} sx={{ height: '100%', ...sx }}>
      {(title || action) && (
        <>
          <CardHeader title={title} subheader={subheader} action={action} sx={{ pb: divider ? 1.5 : 0 }} />
          {divider && <Divider />}
        </>
      )}
      <CardContent sx={{ p: padding, '&:last-child': { pb: padding } }}>{children}</CardContent>
    </Card>
  );
}
