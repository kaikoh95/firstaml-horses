import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import Notice from './Notice.tsx';
import Button from '../Button/Button.tsx';

const retry = fn();
const meta = {
  component: Notice,
  args: { tone: 'error', children: 'Could not load this record.' },
} satisfies Meta<typeof Notice>;
export default meta;
type Story = StoryObj<typeof meta>;

export const ErrorWithRecovery: Story = {
  args: {
    children: (
      <>
        <p>Could not load this record.</p>
        <Button onClick={retry}>Retry</Button>
      </>
    ),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('alert')).toHaveTextContent('Could not load');
    await userEvent.click(canvas.getByRole('button', { name: 'Retry' }));
    await expect(retry).toHaveBeenCalledOnce();
  },
};

export const Status: Story = {
  args: { tone: 'success', children: 'Changes saved.' },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('status')).toHaveTextContent('Changes saved.');
  },
};
