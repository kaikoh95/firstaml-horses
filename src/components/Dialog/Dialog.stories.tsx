import Button from '../Button/Button.tsx';
import { PanelHeader } from '../Panel/Panel.tsx';
import Heading from '../Heading/Heading.tsx';
import styles from './Dialog.stories.module.css';
import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import Dialog from './Dialog.tsx';

function Example() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open example</Button>
      {open && (
        <Dialog labelledBy="example-title" onDismiss={() => setOpen(false)}>
          <PanelHeader>
            <Heading id="example-title">Example form</Heading>
          </PanelHeader>
          <label className={styles.field}>
            Name
            <input />
          </label>
          <div className={styles.formActions}>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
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
