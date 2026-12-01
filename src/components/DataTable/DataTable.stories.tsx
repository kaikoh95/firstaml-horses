import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import DataTable from './DataTable.tsx';

const meta = {
  component: DataTable,
  args: {
    caption: 'Animal comparison',
    children: (
      <>
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Weight</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Willow</th>
            <td>400 kg</td>
          </tr>
        </tbody>
      </>
    ),
  },
} satisfies Meta<typeof DataTable>;
export default meta;
type Story = StoryObj<typeof meta>;

export const AccessibleCaption: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('table', { name: 'Animal comparison' })).toBeVisible();
    await expect(canvas.getByRole('columnheader', { name: 'Weight' })).toBeVisible();
    await expect(canvas.getByRole('rowheader', { name: 'Willow' })).toBeVisible();
  },
};

export const KeyboardScrollArea: Story = {
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole('region', { name: /Scroll area/ }),
    ).toHaveAttribute('tabindex', '0');
  },
};
