import { Autocomplete, TextField } from '@mui/material';
import type { FieldError, UseFormSetValue } from 'react-hook-form';
import { useState } from 'react';
import { foodKey, normaliseFood, resolveFood } from '../../domain/foods';
import type { HorseFormInput } from './formSchema';

interface FoodOption {
  label: string;
  value?: string;
}

interface FoodAutocompleteProps {
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  onBlur: () => void;
  options: string[];
  error?: FieldError;
  setValue: UseFormSetValue<HorseFormInput>;
}

export function FoodAutocomplete({
  value,
  onChange,
  onBlur,
  options,
  error,
  setValue,
}: FoodAutocompleteProps) {
  const [inputValue, setInputValue] = useState(value ?? '');

  const query = normaliseFood(inputValue);
  const queryKey = foodKey(query);
  const hasExactMatch =
    queryKey !== '' &&
    options.some((option) => foodKey(option) === queryKey);

  const filteredOptions: FoodOption[] = options
    .filter((option) =>
      foodKey(option).includes(queryKey),
    )
    .map((option) => ({ label: option, value: option }));

  if (query && !hasExactMatch) {
    filteredOptions.push({ label: `Add "${query}"`, value: query });
  }

  return (
    <Autocomplete<FoodOption, false, false, true>
      freeSolo
      options={filteredOptions}
      value={
        value
          ? (options.find((option) => option === value)
              ? { label: value, value }
              : { label: value, value })
          : null
      }
      inputValue={inputValue}
      getOptionLabel={(option) =>
        typeof option === 'string' ? option : option.label
      }
      isOptionEqualToValue={(option, selected) =>
        typeof selected === 'string'
          ? option.label === selected
          : option.label === selected.label
      }
      onInputChange={(_event, nextInputValue, reason) => {
        if (reason === 'reset') return;
        setInputValue(nextInputValue);
      }}
      onChange={(_event, selected) => {
        if (selected === null) {
          setInputValue('');
          onChange(undefined);
          setValue('favouriteFood', '', { shouldDirty: true });
          return;
        }

        const resolved =
          typeof selected === 'string'
            ? resolveFood(selected, options)
            : resolveFood(selected.value ?? selected.label, options);
        setInputValue(resolved ?? '');
        onChange(resolved);
      }}
      onBlur={() => {
        const resolved = resolveFood(inputValue, options);
        setInputValue(resolved ?? '');
        onChange(resolved);
        onBlur();
      }}
      renderInput={(params) => (
        <TextField
          {...params}
          label="Favourite food (optional)"
          error={Boolean(error)}
          helperText={error?.message}
        />
      )}
    />
  );
}
