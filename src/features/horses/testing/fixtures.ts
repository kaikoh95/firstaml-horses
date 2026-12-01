import { fn } from 'storybook/test';
import { decodeHorse } from '../api/horseMapper.ts';
import type { Resource } from '../../../hooks/useResource.ts';

export const horses = Array.from({ length: 14 }, (_, index) =>
  decodeHorse({
    id: `horse-${index + 1}`,
    name: `Horse ${index + 1}`,
    profile: {
      favouriteFood: 'Carrots',
      physical: { height: 180, weight: index === 0 ? 399.99 : 400 },
    },
  }),
);

export const resource = <T>(data: T | null, overrides: Partial<Resource<T>> = {}): Resource<T> => ({
  data,
  loading: false,
  slow: false,
  error: '',
  reload: fn(),
  ...overrides,
});
