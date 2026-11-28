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
import { useHorses } from './queries';
import { HorseTable } from './HorseTable';
import { clampPage } from './pagination';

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

      {query.isLoading ? (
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
              {Array.from({ length: 10 }, (_, index) => (
                <TableRow key={index} data-testid="horse-skeleton-row">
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
      ) : query.isError && !query.data ? (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={() => void query.refetch()}>
              Retry
            </Button>
          }
        >
          Couldn't load horses. Is the API running?
        </Alert>
      ) : query.data && query.data.horses.length === 0 ? (
        <Typography>No horses yet.</Typography>
      ) : query.data ? (
        <Stack spacing={2}>
          {query.isError ? (
            <Alert severity="info">Couldn't refresh</Alert>
          ) : null}
          {query.data.skipped > 0 ? (
            <Alert severity="warning">
              {query.data.skipped === 1
                ? '1 record couldn\'t be displayed.'
                : `${query.data.skipped} records couldn't be displayed.`}
            </Alert>
          ) : null}
          <HorseTable
            horses={query.data.horses}
            page={currentPage}
            onPageChange={handlePageChange}
          />
        </Stack>
      ) : null}
    </Box>
  );
}
