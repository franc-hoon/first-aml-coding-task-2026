import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { HorseForm } from './HorseForm';

describe('HorseForm', () => {
  it('blocks an empty name and focuses the invalid field', async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(
      <HorseForm
        foodOptions={[]}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
        submitLabel="Save"
      />,
    );

    const name = screen.getByRole('textbox', { name: 'Name' });
    expect(name).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Enter a name')).toBeVisible();
    expect(name).toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('blocks missing height and weight', async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(
      <HorseForm
        foodOptions={[]}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
        submitLabel="Save"
      />,
    );

    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Poppy');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Enter a height')).toBeVisible();
    expect(screen.getByText('Enter a weight')).toBeVisible();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits trimmed names and parsed numbers', async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(
      <HorseForm
        foodOptions={['Apples']}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
        submitLabel="Save"
      />,
    );

    await user.type(screen.getByRole('textbox', { name: 'Name' }), '  Poppy  ');
    await user.type(screen.getByRole('spinbutton', { name: 'Height (cm)' }), '198.99');
    await user.type(screen.getByRole('spinbutton', { name: 'Weight (kg)' }), '423.44');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSubmit).toHaveBeenCalledWith({
      name: 'Poppy',
      favouriteFood: undefined,
      height: 198.99,
      weight: 423.44,
    });
  });

  it('shows live height classification and hides it for invalid values', async () => {
    const user = userEvent.setup();
    render(
      <HorseForm
        foodOptions={[]}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
        submitLabel="Save"
      />,
    );

    const height = screen.getByRole('spinbutton', { name: 'Height (cm)' });
    await user.type(height, '120');
    expect(screen.getByText('Classified as: Pony')).toBeVisible();
    expect(screen.getByText(/Allowed range: 30–250 cm/)).toBeVisible();

    await user.clear(height);
    await user.type(height, '150');
    expect(screen.getByText('Classified as: Horse')).toBeVisible();

    await user.clear(height);
    expect(screen.queryByText(/Classified as:/)).not.toBeInTheDocument();

    await user.type(height, '300');
    await user.tab();
    expect(await screen.findByText('Height must be between 30 and 250 cm')).toBeVisible();
    expect(screen.queryByText(/Classified as:/)).not.toBeInTheDocument();
  });

  it('allows typed favourite food to be cleared', async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(
      <HorseForm
        foodOptions={[]}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
        submitLabel="Add horse"
      />,
    );

    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Poppy');
    await user.type(screen.getByRole('spinbutton', { name: 'Height (cm)' }), '198');
    await user.type(screen.getByRole('spinbutton', { name: 'Weight (kg)' }), '450');
    const food = screen.getByRole('combobox', { name: 'Favourite food (optional)' });
    await user.type(food, 'Carrots');
    await user.click(screen.getByRole('button', { name: 'Clear' }));
    await user.click(screen.getByRole('button', { name: 'Add horse' }));

    expect(onSubmit).toHaveBeenCalledWith({
      name: 'Poppy',
      favouriteFood: undefined,
      height: 198,
      weight: 450,
    });
  });

  it('shows server errors and guards a submitting form', async () => {
    const onSubmit = vi.fn();
    const onCancel = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(
      <HorseForm
        initialHorse={{ id: '1', name: 'Poppy' }}
        foodOptions={[]}
        onSubmit={onSubmit}
        onCancel={onCancel}
        submitLabel="Save"
        requireChanges
        serverError="Could not save"
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Could not save');
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();

    await user.type(screen.getByRole('textbox', { name: 'Name' }), '!');
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
    await user.click(screen.getByRole('button', { name: 'Save' }));

    rerender(
      <HorseForm
        initialHorse={{ id: '1', name: 'Poppy' }}
        foodOptions={[]}
        onSubmit={onSubmit}
        onCancel={onCancel}
        submitLabel="Save"
        requireChanges
        isSubmitting
      />,
    );
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  });
});
