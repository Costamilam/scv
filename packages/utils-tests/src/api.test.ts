import * as utils from '@packages/utils';
import { expect, it } from 'vitest';

it(
  'exposes only the helpers exercised by the path and deep suites',
  () => {
    expect(Object.keys(utils).sort()).toEqual([
      'canonicalPath',
      'cloneValue',
      'collectPaths',
      'containsPath',
      'deepEqual',
      'formatPath',
      'freezeTree',
      'getPath',
      'isPlainObject',
      'mergeDeep',
      'parsePath',
      'setPath',
    ]);
  },
);
