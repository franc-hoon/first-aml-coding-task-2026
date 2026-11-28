import {
  Dialog,
  DialogContent,
  DialogTitle,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import type { Horse } from '../../api/schemas';
import { HorseForm } from './HorseForm';
import type { HorseFormValues } from './formSchema';

export interface HorseFormDialogProps {
  mode: 'add' | 'edit';
  horse?: Horse;
  open: boolean;
  onClose: (reason?: 'backdropClick' | 'escapeKeyDown') => void;
  foodOptions: string[];
  onSubmit: (values: HorseFormValues) => void | Promise<void>;
  onSave?: (values: HorseFormValues) => void | Promise<void>;
  isSubmitting?: boolean;
  serverError?: string | null;
}

export function HorseFormDialog({
  mode,
  horse,
  open,
  onClose,
  foodOptions,
  onSubmit,
  onSave,
  isSubmitting = false,
  serverError,
}: HorseFormDialogProps) {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));

  function close(reason: 'backdropClick' | 'escapeKeyDown') {
    if (isSubmitting) return;
    if (reason === 'backdropClick') return;
    onClose(reason);
  }

  return (
    <Dialog
      open={open}
      onClose={(_event, reason) => close(reason)}
      fullScreen={fullScreen}
      aria-labelledby="horse-form-dialog-title"
    >
      <DialogTitle id="horse-form-dialog-title">
        {mode === 'edit' ? 'Edit horse' : 'Add horse'}
      </DialogTitle>
      <DialogContent sx={{ '&&': { pt: 3 } }}>
        <HorseForm
          key={mode === 'edit' ? horse?.id : 'add-horse'}
          initialHorse={mode === 'edit' ? horse : undefined}
          foodOptions={foodOptions}
          onSubmit={onSave ?? onSubmit}
          onCancel={() => {
            if (!isSubmitting) onClose();
          }}
          isSubmitting={isSubmitting}
          serverError={serverError}
          submitLabel={mode === 'edit' ? 'Save' : 'Add horse'}
          requireChanges={mode === 'edit'}
        />
      </DialogContent>
    </Dialog>
  );
}
