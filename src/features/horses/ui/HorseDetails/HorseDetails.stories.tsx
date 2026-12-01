import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, within } from 'storybook/test';
import HorseDetails from './HorseDetails.tsx';
import { decodeHorse } from '../../api/horseMapper.ts';
import { type Horse } from '../../model/horse.ts';
import { horses, resource } from '../../testing/fixtures.ts';

const meta = {
  component: HorseDetails,
  args: { hasSelection: true, details: resource(horses[0]), onEdit: fn() },
} satisfies Meta<typeof HorseDetails>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Selected: Story = {};

export const NoSelection: Story = { args: { hasSelection: false, details: resource<Horse>(null) } };

export const Loading: Story = { args: { details: resource<Horse>(null, { loading: true }) } };

export const Slow: Story = {
  args: { details: resource<Horse>(null, { loading: true, slow: true }) },
};

export const Unavailable: Story = {
  args: { details: resource<Horse>(null, { error: 'The API is unavailable.' }) },
};

export const MissingValues: Story = {
  args: { details: resource(decodeHorse({ id: 'minimal', name: 'Known name', profile: null })) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByText('Classification', { exact: true }).parentElement,
    ).toHaveTextContent('-');
    await expect(canvas.getByText('Weight (kg)', { exact: true }).parentElement).toHaveTextContent(
      '-',
    );
  },
};

export const MalformedValues: Story = {
  args: {
    details: resource(
      decodeHorse({ id: 'invalid', name: 'Incomplete', profile: { favouriteFood: 123 } }),
    ),
  },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText(/Some values were missing or unrecognised/),
    ).toBeVisible();
  },
};

export const UnhydratedCreate: Story = {
  args: { details: resource(horses[0], { error: 'The follow-up read failed.' }) },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('button', { name: 'Edit animal' })).toBeDisabled();
  },
};
