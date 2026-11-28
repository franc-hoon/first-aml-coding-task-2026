import { useMemo, useState } from 'react';
import type { MouseEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Box,
  Button,
  Paper,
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
import { clampPage, lastPageIndex } from './pagination';
import { useCreateHorse, useHorses, useUpdateHorse } from './queries';
import type { HorsesQueryData } from './queries';

const ROWS_PER_PAGE = 10;

interface HorsesPageProps {
  timeoutMs?: number;
}

export function HorsesPage({ timeoutMs }: HorsesPageProps = {}) {
  const [page, setPage] = useState(0);
  const [dialogState, setDialogState] = useState<
    { mode: 'edit'; id: string } | { mode: 'add' } | { mode: 'none' }
  >({ mode: 'none' });
  const [serverError, setServerError] = useState<string | null>(null);
  const [snackbarNotice, setSnackbarNotice] = useState<{
    message: string;
    severity: 'success' | 'error';
  } | null>(null);
  const query = useHorses(timeoutMs);
  const updateHorse = useUpdateHorse();
  const createHorse = useCreateHorse();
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

  function handlePageChange(_event: MouseEvent<HTMLButtonElement> | null, nextPage: number) {
    setPage(nextPage);
  }

  function openEdit(horse: Horse) {
    setServerError(null);
    setDialogState({ mode: 'edit', id: horse.id });
  }

  function openAdd() {
    setServerError(null);
    setDialogState({ mode: 'add' });
  }

  function closeDialog() {
    if (updateHorse.isPending || createHorse.isPending) return;
    setDialogState({ mode: 'none' });
    setServerError(null);
  }

  async function saveHorse(values: HorseFormValues) {
    setServerError(null);
    if (dialogState.mode === 'add') {
      const payload = toPayload(undefined, values);
      try {
        await createHorse.mutateAsync(payload);
        const updated = queryClient.getQueryData<HorsesQueryData>(horseKeys.all);
        setPage(lastPageIndex(updated?.horses.length ?? 0, ROWS_PER_PAGE));
        setDialogState({ mode: 'none' });
        setServerError(null);
        setSnackbarNotice({
          message: `Added ${values.name.trim()}`,
          severity: 'success',
        });
      } catch (error) {
        const description = describeSaveError(error);
        setServerError(description.message);
      }
      return;
    }

    if (dialogState.mode !== 'edit') return;

    const current = queryClient.getQueryData<HorsesQueryData>(horseKeys.all);
    const latestCachedHorse = current?.horses.find((horse) => horse.id === dialogState.id);
    if (!latestCachedHorse) return;

    const payload = toPayload(latestCachedHorse, values);
    try {
      const savedHorse = await updateHorse.mutateAsync({
        id: latestCachedHorse.id,
        payload,
      });
      setDialogState({ mode: 'none' });
      setServerError(null);
      const savedName = typeof savedHorse.name === 'string' ? savedHorse.name : values.name;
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
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        sx={{
          alignItems: { xs: 'stretch', sm: 'center' },
          justifyContent: 'space-between',
          mb: 4,
        }}
      >
        <Box>
          <Typography component="h1" variant="h4">
            Horses &amp; ponies
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 0.5 }}>
            Manage your horse records
          </Typography>
        </Box>
        <Button
          variant="contained"
          onClick={openAdd}
          sx={{ alignSelf: { xs: 'flex-start', sm: 'auto' } }}
        >
          Add horse
        </Button>
      </Stack>
      <HorsesContent
        isLoading={query.isLoading}
        isError={query.isError}
        data={query.data}
        onRetry={() => void query.refetch()}
        page={currentPage}
        onPageChange={handlePageChange}
        onEdit={openEdit}
        onAdd={openAdd}
      />
      {dialogState.mode === 'edit' && dialogHorse ? (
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
      ) : dialogState.mode === 'add' ? (
        <HorseFormDialog
          mode="add"
          open
          onClose={closeDialog}
          foodOptions={foodOptions}
          onSubmit={(values) => saveHorse(values)}
          isSubmitting={createHorse.isPending}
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
          role={snackbarNotice?.severity === 'error' ? 'alert' : 'status'}
          aria-live={snackbarNotice?.severity === 'error' ? 'assertive' : 'polite'}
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
  onPageChange: (event: MouseEvent<HTMLButtonElement> | null, page: number) => void;
  onEdit: (horse: Horse) => void;
  onAdd: () => void;
}

function HorsesContent({
  isLoading,
  isError,
  data,
  onRetry,
  page,
  onPageChange,
  onEdit,
  onAdd,
}: HorsesContentProps) {
  if (isLoading) return <HorseTableSkeleton />;
  if (isError && !data) return <FirstLoadError onRetry={onRetry} />;
  if (!data) return null;
  if (data.horses.length === 0) return <EmptyState onAdd={onAdd} />;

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
    <TableContainer
      component={Paper}
      variant="outlined"
      sx={{ overflowX: 'auto', borderRadius: 3 }}
    >
      <Table aria-label="Horses and ponies" sx={{ minWidth: 720 }}>
        <TableHead>
          <TableRow>
            <TableCell>Name</TableCell>
            <TableCell>Favourite food</TableCell>
            <TableCell align="right">Height (cm)</TableCell>
            <TableCell align="right">Weight (kg)</TableCell>
            <TableCell>Type</TableCell>
            <TableCell align="right">Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {Array.from({ length: 10 }, (_, rowIndex) => (
            <TableRow key={rowIndex} data-testid="horse-skeleton-row">
              {Array.from({ length: 6 }, (_, cellIndex) => (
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

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <Stack spacing={2} sx={{ alignItems: 'flex-start' }}>
      <Typography>No horses yet.</Typography>
      <Button variant="contained" onClick={onAdd}>
        Add horse
      </Button>
    </Stack>
  );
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
      {hasRefreshError ? <Alert severity="info">Couldn't refresh</Alert> : null}
      {skipped > 0 ? (
        <Alert severity="warning">
          {skipped === 1
            ? "1 record couldn't be displayed."
            : `${skipped} records couldn't be displayed.`}
        </Alert>
      ) : null}
      <HorseTable horses={horses} page={page} onPageChange={onPageChange} onEdit={onEdit} />
    </Stack>
  );
}
