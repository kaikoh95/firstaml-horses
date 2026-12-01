import ui from '../../styles/primitives.module.css';
import styles from './Dialog.stories.module.css';
import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import Dialog from './Dialog.tsx';

function Example() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>Open example</button>
      {open && (
        <Dialog labelledBy="example-title" onDismiss={() => setOpen(false)}>
          <div className={ui.panelHeading}>
            <h2 id="example-title">Example form</h2>
          </div>
          <label className={styles.field}>
            Name
            <input />
          </label>
          <div className={styles.formActions}>
            <button onClick={() => setOpen(false)}>Cancel</button>
          </div>
        </Dialog>
      )}
    </>
  );
}

const meta = { component: Example } satisfies Meta<typeof Example>;
export default meta;
type Story = StoryObj<typeof meta>;

export const DismissAndRestoreFocus: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('button', { name: 'Open example' });
    await userEvent.click(trigger);
    const dialog = canvas.getByRole('dialog', { name: 'Example form' });
    await expect(within(dialog).getByRole('textbox', { name: 'Name' })).toHaveFocus();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(canvas.queryByRole('dialog')).not.toBeInTheDocument());
    await expect(trigger).toHaveFocus();
  },
};
