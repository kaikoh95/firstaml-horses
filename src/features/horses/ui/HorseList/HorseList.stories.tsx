import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import HorseList from './HorseList.tsx';
import type { HorseDirectory } from '../../model/horse.ts';
import { horses, resource } from '../../testing/fixtures.ts';

const meta = {
  component: HorseList,
  args: {
    directory: resource({ horses, rejected: 0 }),
    page: 0,
    selectedId: null,
    compared: [],
    saving: false,
    onSelect: fn(),
    onPageChange: fn(),
    onToggleComparison: fn(),
    onCompare: fn(),
    onClearComparison: fn(),
  },
} satisfies Meta<typeof HorseList>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Ready: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByRole('row')).toHaveLength(11);
    await userEvent.click(canvas.getByRole('button', { name: 'Horse 1' }));
    await expect(args.onSelect).toHaveBeenCalledWith('horse-1');
    await userEvent.click(canvas.getByRole('button', { name: 'Next page' }));
    await expect(args.onPageChange).toHaveBeenCalledWith(1);
  },
};

export const TwoSelected: Story = {
  args: { compared: ['horse-1', 'horse-2'] },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('checkbox', { name: 'Compare Horse 3' })).toBeDisabled();
    await userEvent.click(canvas.getByRole('button', { name: 'Compare animals' }));
    await expect(args.onCompare).toHaveBeenCalledOnce();
  },
};

export const Loading: Story = {
  args: { directory: resource<HorseDirectory>(null, { loading: true }) },
};

export const Empty: Story = { args: { directory: resource({ horses: [], rejected: 0 }) } };

export const FailedInitialLoad: Story = {
  args: {
    directory: resource<HorseDirectory>(null, {
      error: 'The API is unavailable. Please try again.',
    }),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('alert')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Retry animal list' }));
    await expect(args.directory.reload).toHaveBeenCalledOnce();
  },
};

export const FailedRefresh: Story = {
  args: { directory: resource({ horses, rejected: 0 }, { error: 'The API is unavailable.' }) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('alert')).toHaveTextContent(
      'Showing the last available information.',
    );
    await expect(canvas.getByRole('button', { name: 'Horse 1' })).toBeVisible();
  },
};
