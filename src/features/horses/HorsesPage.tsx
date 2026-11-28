import { useMemo, useState } from 'react';
import type { MouseEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Box,
  Button,
  Snackbar,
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
import { buildFoodOptions } from '../../domain/foods';
import { toPayload } from '../../domain/payload';
import { horseKeys } from './queries';
import { HorseTable } from './HorseTable';
import { HorseFormDialog } from './HorseFormDialog';
import type { HorseFormValues } from './formSchema';
import { describeSaveError } from './errors';
import { clampPage } from './pagination';
import { useHorses, useUpdateHorse } from './queries';
import type { HorsesQueryData } from './queries';

const ROWS_PER_PAGE = 10;

export function HorsesPage() {
  const [page, setPage] = useState(0);
  const [dialogState, setDialogState] = useState<
    { mode: 'edit'; id: string } | { mode: 'none' }
  >({ mode: 'none' });
  const [serverError, setServerError] = useState<string | null>(null);
  const [snackbarNotice, setSnackbarNotice] = useState<{
    message: string;
    severity: 'success' | 'error';
  } | null>(null);
  const query = useHorses();
  const updateHorse = useUpdateHorse();
  const queryClient = useQueryClient();
  const count = query.data?.horses.length ?? 0;
  const currentPage = clampPage(page, count, ROWS_PER_PAGE);
  const foodOptions = useMemo(
    () => buildFoodOptions(query.data?.horses ?? []),
    [query.data?.horses],
  );
  const dialogHorse =
    dialogState.mode === 'edit'
      ? query.data?.horses.find((horse) => horse.id === dialogState.id)
      : undefined;

  function handlePageChange(
    _event: MouseEvent<HTMLButtonElement> | null,
    nextPage: number,
  ) {
    setPage(nextPage);
  }

  function openEdit(horse: Horse) {
    setServerError(null);
    setDialogState({ mode: 'edit', id: horse.id });
  }

  function closeDialog() {
    if (updateHorse.isPending) return;
    setDialogState({ mode: 'none' });
    setServerError(null);
  }

  async function saveHorse(values: HorseFormValues) {
    if (dialogState.mode !== 'edit') return;

    setServerError(null);
    const current = queryClient.getQueryData<HorsesQueryData>(horseKeys.all);
    const latestCachedHorse = current?.horses.find(
      (horse) => horse.id === dialogState.id,
    );
    if (!latestCachedHorse) return;

    const payload = toPayload(latestCachedHorse, values);
    try {
      const savedHorse = await updateHorse.mutateAsync({
        id: latestCachedHorse.id,
        payload,
      });
      setDialogState({ mode: 'none' });
      setServerError(null);
      const savedName =
        typeof savedHorse.name === 'string'
          ? savedHorse.name
          : values.name;
      setSnackbarNotice({
        message: `Saved ${savedName}`,
        severity: 'success',
      });
    } catch (error) {
      const description = describeSaveError(error);
      if (description.kind === 'notFound') {
        setDialogState({ mode: 'none' });
        setServerError(null);
        await query.refetch();
        setSnackbarNotice({
          message: description.message,
          severity: 'error',
        });
        return;
      }
      setServerError(description.message);
    }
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
        onEdit={openEdit}
      />
      {dialogHorse ? (
        <HorseFormDialog
          mode="edit"
          horse={dialogHorse}
          open
          onClose={closeDialog}
          foodOptions={foodOptions}
          onSubmit={(values) => saveHorse(values)}
          isSubmitting={updateHorse.isPending}
          serverError={serverError}
        />
      ) : null}
      <Snackbar
        open={snackbarNotice !== null}
        autoHideDuration={6000}
        onClose={() => setSnackbarNotice(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          severity={snackbarNotice?.severity ?? 'success'}
          role="status"
          aria-live="polite"
          onClose={() => setSnackbarNotice(null)}
        >
          {snackbarNotice?.message}
        </Alert>
      </Snackbar>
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
  onEdit: (horse: Horse) => void;
}

function HorsesContent({
  isLoading,
  isError,
  data,
  onRetry,
  page,
  onPageChange,
  onEdit,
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
      onEdit={onEdit}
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
            <TableCell align="right">Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {Array.from({ length: 10 }, (_, rowIndex) => (
            <TableRow key={rowIndex} data-testid="horse-skeleton-row">
              {Array.from({ length: 5 }, (_, cellIndex) => (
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
  onEdit: (horse: Horse) => void;
}

function HorseList({
  horses,
  skipped,
  hasRefreshError,
  page,
  onPageChange,
  onEdit,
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
        onEdit={onEdit}
      />
    </Stack>
  );
}
