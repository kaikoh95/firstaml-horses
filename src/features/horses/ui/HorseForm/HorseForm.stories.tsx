import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import HorseForm from './HorseForm.tsx';
import { horses } from '../../testing/fixtures.ts';

const meta = {
  component: HorseForm,
  args: {
    saving: false,
    error: '',
    uncertain: false,
    onSave: fn(),
    onCancel: fn(),
    onDirty: fn(),
  },
} satisfies Meta<typeof HorseForm>;
export default meta;
type Story = StoryObj<typeof meta>;

export const NewAnimal: Story = {};

export const ValidateThenSubmit: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const submit = canvas.getByRole('button', { name: 'Add animal' });
    await userEvent.click(submit);
    await expect(canvas.getByText('Enter a name.', { exact: true })).toBeVisible();
    await expect(args.onSave).not.toHaveBeenCalled();
    await waitFor(() => expect(canvas.getByRole('textbox', { name: /^Name/ })).toHaveFocus());
    await userEvent.type(canvas.getByRole('textbox', { name: /^Name/ }), 'Star');
    await userEvent.type(canvas.getByRole('textbox', { name: /^Weight/ }), '-1');
    await userEvent.click(submit);
    await expect(
      canvas.getByText('Enter a finite number of 0 or more, or leave blank.', { exact: true }),
    ).toBeVisible();
    await userEvent.clear(canvas.getByRole('textbox', { name: /^Weight/ }));
    await userEvent.type(canvas.getByRole('textbox', { name: /^Weight/ }), '400');
    await userEvent.click(submit);
    await expect(args.onSave).toHaveBeenCalledWith({
      name: 'Star',
      favouriteFood: '',
      height: '',
      weight: '400',
    });
    await expect(args.onDirty).toHaveBeenCalledWith(true);
  },
};

export const ClearOptionalField: Story = {
  args: { horse: horses[0] },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.clear(canvas.getByRole('textbox', { name: /^Weight/ }));
    await userEvent.click(canvas.getByRole('button', { name: 'Save changes' }));
    await expect(args.onSave).toHaveBeenCalledWith(expect.objectContaining({ weight: '' }));
  },
};

export const Saving: Story = {
  args: { saving: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    for (const input of canvas.getAllByRole('textbox')) await expect(input).toBeDisabled();
    for (const button of canvas.getAllByRole('button')) await expect(button).toBeDisabled();
    await expect(canvas.getByRole('button', { name: 'Saving…' })).toBeVisible();
  },
};

export const UncertainSave: Story = {
  args: { error: 'Could not reach the API.', uncertain: true },
  play: async ({ canvasElement, args }) => {
    await expect(within(canvasElement).getByRole('alert')).toHaveTextContent('avoid duplicates');
    await expect(args.onSave).not.toHaveBeenCalled();
  },
};
