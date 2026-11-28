import { Alert, Box, Button, CircularProgress, Stack, TextField } from '@mui/material';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import type { Horse } from '../../api/schemas';
import { horseFormSchema, toFormInput } from './formSchema';
import type { HorseFormInput, HorseFormValues } from './formSchema';
import { classify, typeLabel } from '../../domain/classify';
import { FoodAutocomplete } from './FoodAutocomplete';

interface HorseFormProps {
  initialHorse?: Horse;
  foodOptions: string[];
  onSubmit: (values: HorseFormValues) => void | Promise<void>;
  onCancel: () => void;
  isSubmitting?: boolean;
  serverError?: string | null;
  submitLabel: string;
  requireChanges?: boolean;
}

export function HorseForm({
  initialHorse,
  foodOptions,
  onSubmit,
  onCancel,
  isSubmitting = false,
  serverError,
  submitLabel,
  requireChanges = false,
}: HorseFormProps) {
  const nameRef = useRef<HTMLInputElement>(null);
  const singleFlight = useRef(false);
  const [submissionPending, setSubmissionPending] = useState(false);

  const form = useForm<HorseFormInput, undefined, HorseFormValues>({
    resolver: zodResolver(horseFormSchema),
    defaultValues: toFormInput(initialHorse),
    mode: 'onTouched',
    reValidateMode: 'onChange',
  });

  useEffect(() => {
    nameRef.current?.focus();
  }, []);

  const submitDisabled =
    isSubmitting || submissionPending || (requireChanges && !form.formState.isDirty);
  const cancelDisabled = isSubmitting || submissionPending;

  async function handleSubmit(values: HorseFormValues) {
    if (isSubmitting || singleFlight.current) return;
    singleFlight.current = true;
    setSubmissionPending(true);
    try {
      await onSubmit(values);
    } finally {
      singleFlight.current = false;
      setSubmissionPending(false);
    }
  }

  async function handleFailedSubmit() {
    const fieldOrder: Array<keyof HorseFormInput> = ['name', 'favouriteFood', 'height', 'weight'];
    const firstInvalid = fieldOrder.find((field) => form.formState.errors[field]);
    if (firstInvalid === 'name') {
      form.setFocus('name');
    } else if (firstInvalid) {
      form.setFocus(firstInvalid);
    }
  }

  return (
    <Box
      component="form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit(handleSubmit, handleFailedSubmit)(event);
      }}
    >
      <Stack spacing={1.5}>
        <Controller
          control={form.control}
          name="name"
          render={({ field, fieldState }) => (
            <TextField
              {...field}
              inputRef={(element: HTMLInputElement | null) => {
                field.ref(element);
                nameRef.current = element;
              }}
              label="Name"
              required
              error={Boolean(fieldState.error)}
              helperText={fieldState.error?.message ?? ' '}
              fullWidth
            />
          )}
        />

        <Controller
          control={form.control}
          name="favouriteFood"
          render={({ field, fieldState }) => (
            <FoodAutocomplete
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              options={foodOptions}
              error={fieldState.error}
            />
          )}
        />

        <Controller
          control={form.control}
          name="height"
          render={({ field, fieldState }) => {
            const rawHeight = field.value.trim();
            const parsedHeight = rawHeight === '' ? undefined : Number(rawHeight);
            const hasValidLiveHeight =
              typeof parsedHeight === 'number' &&
              Number.isFinite(parsedHeight) &&
              parsedHeight >= 30 &&
              parsedHeight <= 250;
            const liveType = hasValidLiveHeight
              ? classify({ physical: { height: parsedHeight } })
              : 'unknown';
            const liveLabel = typeLabel(liveType);

            return (
              <TextField
                {...field}
                label="Height (cm)"
                required
                type="number"
                slotProps={{
                  htmlInput: { step: 'any' },
                }}
                error={Boolean(fieldState.error)}
                helperText={
                  fieldState.error ? (
                    fieldState.error.message
                  ) : (
                    <>
                      <span>Allowed range: 30–250 cm</span>
                      {liveLabel ? (
                        <>
                          {' '}
                          <span>{`Classified as: ${liveLabel}`}</span>
                        </>
                      ) : null}
                    </>
                  )
                }
                fullWidth
              />
            );
          }}
        />

        <Controller
          control={form.control}
          name="weight"
          render={({ field, fieldState }) => (
            <TextField
              {...field}
              label="Weight (kg)"
              required
              type="number"
              slotProps={{
                htmlInput: { step: 'any' },
              }}
              error={Boolean(fieldState.error)}
              helperText={fieldState.error?.message ?? 'Allowed range: 10–2000 kg'}
              fullWidth
            />
          )}
        />

        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1}
          sx={{
            alignItems: { xs: 'stretch', sm: 'center' },
            justifyContent: 'space-between',
            minHeight: { sm: 40 },
          }}
        >
          <Box
            sx={{
              flex: 1,
              minWidth: 0,
              minHeight: { sm: 36 },
              display: 'flex',
              alignItems: 'center',
            }}
          >
            {serverError ? (
              <Alert
                severity="error"
                role="alert"
                sx={{
                  width: '100%',
                  height: 36,
                  boxSizing: 'border-box',
                  alignItems: 'center',
                  '& .MuiAlert-message': {
                    maxHeight: '2rem',
                    overflowY: 'auto',
                  },
                }}
              >
                {serverError}
              </Alert>
            ) : null}
          </Box>
          <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
            <Button type="button" onClick={onCancel} disabled={cancelDisabled}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={submitDisabled}
              startIcon={
                isSubmitting || submissionPending ? <CircularProgress size={16} /> : undefined
              }
            >
              {submitLabel}
            </Button>
          </Stack>
        </Stack>
      </Stack>
    </Box>
  );
}
