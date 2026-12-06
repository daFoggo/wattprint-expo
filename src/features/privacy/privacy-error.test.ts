import { ApiError, NetworkError } from '@/lib/errors';

import { privacyErrorKey } from './privacy-error';

test.each([
  [new NetworkError('x'), 'errors.network'],
  [new ApiError(403, 'x', { detail: 'x' }), 'privacy.errors.forbidden'],
  [new ApiError(404, 'x', { detail: 'x', code: 'home_not_found' }), 'privacy.errors.noHome'],
  [new ApiError(500, 'x', {}), 'privacy.errors.failed'],
  [new Error('x'), 'privacy.errors.failed'],
])('maps %# to its message key', (error, key) => {
  expect(privacyErrorKey(error)).toBe(key);
});
