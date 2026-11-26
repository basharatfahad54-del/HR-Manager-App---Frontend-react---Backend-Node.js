import {
  Box,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Typography,
} from '@mui/material';
import type { ReactNode } from 'react';
import SortIcon from '@mui/icons-material/Sort';
import { EmptyState } from '../common/States';

export type Column<T> = {
  key: string;
  label: string;
  render?: (row: T) => ReactNode;
  sortable?: boolean;
  minWidth?: number;
  align?: 'left' | 'center' | 'right';
};

type Props<T> = {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T, index: number) => string;
  loading?: boolean;
  page?: number;
  limit?: number;
  total?: number;
  sort?: string;
  order?: 'asc' | 'desc';
  onPageChange?: (page: number) => void;
  onLimitChange?: (limit: number) => void;
  onSort?: (key: string) => void;
  onRowClick?: (row: T) => void;
  emptyMessage?: string;
};

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  loading = false,
  page = 1,
  limit = 10,
  total = 0,
  sort,
  order,
  onPageChange,
  onLimitChange,
  onSort,
  onRowClick,
  emptyMessage,
}: Props<T>) {
  return (
    <Box>
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              {columns.map((column) => (
                <TableCell
                  key={column.key}
                  align={column.align}
                  sx={{ minWidth: column.minWidth, whiteSpace: 'nowrap' }}
                  sortDirection={sort === column.key ? order : false}
                >
                  {column.sortable && onSort ? (
                    <Box
                      component="button"
                      type="button"
                      onClick={() => onSort(column.key)}
                      sx={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 0.5,
                        border: 0,
                        background: 'none',
                        cursor: 'pointer',
                        color: 'inherit',
                        font: 'inherit',
                        textTransform: 'inherit',
                        letterSpacing: 'inherit',
                        p: 0,
                      }}
                    >
                      {column.label}
                      <SortIcon fontSize="small" />
                    </Box>
                  ) : (
                    column.label
                  )}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {loading &&
              Array.from({ length: 5 }).map((_, rowIndex) => (
                <TableRow key={`skeleton-${rowIndex}`}>
                  {columns.map((column) => (
                    <TableCell key={column.key}>
                      <Skeleton variant="rounded" height={24} />
                    </TableCell>
                  ))}
                </TableRow>
              ))}

            {!loading && rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={columns.length}>
                  <EmptyState message={emptyMessage} />
                </TableCell>
              </TableRow>
            )}

            {!loading &&
              rows.map((row, rowIndex) => (
                <TableRow
                  key={rowKey(row, rowIndex)}
                  hover
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  sx={{ cursor: onRowClick ? 'pointer' : 'default' }}
                >
                  {columns.map((column) => (
                    <TableCell key={column.key} align={column.align}>
                      {column.render ? column.render(row) : String((row as Record<string, unknown>)[column.key] ?? '')}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </TableContainer>
      {onPageChange && (
        <Stack direction="row" justifyContent="space-between" alignItems="center" px={2} pt={1}>
          <Typography variant="caption" color="text.secondary">
            Showing {rows.length ? (page - 1) * limit + 1 : 0}–{Math.min(page * limit, total)} of {total}
          </Typography>
          <TablePagination
            component="div"
            count={total}
            page={Math.max(0, page - 1)}
            onPageChange={(_event, next) => onPageChange(next + 1)}
            rowsPerPage={limit}
            onRowsPerPageChange={
              onLimitChange ? (event) => onLimitChange(Number(event.target.value)) : undefined
            }
            rowsPerPageOptions={[5, 10, 25, 50]}
          />
        </Stack>
      )}
    </Box>
  );
}
