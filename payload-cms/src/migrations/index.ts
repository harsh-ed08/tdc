import * as migration_20250929_111647 from './20250929_111647';
import * as migration_20261127_110113 from './20261127_110113';

export const migrations = [
  {
    up: migration_20250929_111647.up,
    down: migration_20250929_111647.down,
    name: '20250929_111647',
  },
  {
    up: migration_20261127_110113.up,
    down: migration_20261127_110113.down,
    name: '20261127_110113'
  },
];
