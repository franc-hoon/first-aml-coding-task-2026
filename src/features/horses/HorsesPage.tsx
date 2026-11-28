import { useState } from 'react';
import type { MouseEvent } from 'react';
import {
  Alert,
  Box,
  Button,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import type { Horse } from '../../api/schemas';
import { HorseTable } from './HorseTable';
import { clampPage } from './pagination';
import { useHorses } from './queries';
import type { HorsesQueryData } from './queries';

const ROWS_PER_PAGE = 10;

export function HorsesPage() {
  const [page, setPage] = useState(0);
  const query = useHorses();
  const count = query.data?.horses.length ?? 0;
  const currentPage = clampPage(page, count, ROWS_PER_PAGE);

  function handlePageChange(
    _event: MouseEvent<HTMLButtonElement> | null,
    nextPage: number,
  ) {
    setPage(nextPage);
  }

  return (
    <Box>
      <Typography component="h1" variant="h4" sx={{ mb: 3 }}>
        Horses &amp; ponies
      </Typography>
      <HorsesContent
        isLoading={query.isLoading}
        isError={query.isError}
        data={query.data}
        onRetry={() => void query.refetch()}
        page={currentPage}
        onPageChange={handlePageChange}
      />
    </Box>
  );
}

interface HorsesContentProps {
  isLoading: boolean;
  isError: boolean;
  data: HorsesQueryData | undefined;
  onRetry: () => void;
  page: number;
  onPageChange: (
    event: MouseEvent<HTMLButtonElement> | null,
    page: number,
  ) => void;
}

function HorsesContent({
  isLoading,
  isError,
  data,
  onRetry,
  page,
  onPageChange,
}: HorsesContentProps) {
  if (isLoading) return <HorseTableSkeleton />;
  if (isError && !data) return <FirstLoadError onRetry={onRetry} />;
  if (!data) return null;
  if (data.horses.length === 0) return <EmptyState />;

  return (
    <HorseList
      horses={data.horses}
      skipped={data.skipped}
      hasRefreshError={isError}
      page={page}
      onPageChange={onPageChange}
    />
  );
}

function HorseTableSkeleton() {
  return (
    <TableContainer>
      <Table aria-label="Horses and ponies">
        <TableHead>
          <TableRow>
            <TableCell>Name</TableCell>
            <TableCell>Favourite food</TableCell>
            <TableCell align="right">Height (cm)</TableCell>
            <TableCell align="right">Weight (kg)</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {Array.from({ length: 10 }, (_, rowIndex) => (
            <TableRow key={rowIndex} data-testid="horse-skeleton-row">
              {Array.from({ length: 4 }, (_, cellIndex) => (
                <TableCell key={cellIndex}>
                  <Skeleton
                    data-testid="horse-skeleton"
                    aria-label="Loading horse"
                    role="progressbar"
                    animation="wave"
                  />
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

function FirstLoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <Alert
      severity="error"
      action={
        <Button color="inherit" size="small" onClick={onRetry}>
          Retry
        </Button>
      }
    >
      Couldn't load horses. Is the API running?
    </Alert>
  );
}

function EmptyState() {
  return <Typography>No horses yet.</Typography>;
}

interface HorseListProps {
  horses: Horse[];
  skipped: number;
  hasRefreshError: boolean;
  page: number;
  onPageChange: HorsesContentProps['onPageChange'];
}

function HorseList({
  horses,
  skipped,
  hasRefreshError,
  page,
  onPageChange,
}: HorseListProps) {
  return (
    <Stack spacing={2}>
      {hasRefreshError ? (
        <Alert severity="info">Couldn't refresh</Alert>
      ) : null}
      {skipped > 0 ? (
        <Alert severity="warning">
          {skipped === 1
            ? '1 record couldn\'t be displayed.'
            : `${skipped} records couldn't be displayed.`}
        </Alert>
      ) : null}
      <HorseTable
        horses={horses}
        page={page}
        onPageChange={onPageChange}
      />
    </Stack>
  );
}
