import { ApiError, NetworkError } from '@/lib/errors';
import { privacyErrorKey } from '@/features/privacy/privacy-error';

test.each([
  [new NetworkError('x'), 'errors.network'],
  [new ApiError(403, 'x', { detail: 'x', code: 'home_read_only' }), 'privacy.errors.forbidden'],
  [
    new ApiError(403, 'x', { detail: 'x', code: 'home_owner_required' }),
    'privacy.errors.forbidden',
  ],
  [
    new ApiError(403, 'x', { detail: 'x', code: 'demo_home_read_only' }),
    'privacy.errors.forbidden',
  ],
  [new ApiError(403, 'x', { detail: 'x', code: 'forbidden' }), 'privacy.errors.forbidden'],
  [new ApiError(403, 'x', { detail: 'x' }), 'privacy.errors.failed'],
  [new ApiError(404, 'x', { detail: 'x', code: 'home_not_found' }), 'privacy.errors.noHome'],
  [new ApiError(500, 'x', {}), 'privacy.errors.failed'],
  [new Error('x'), 'privacy.errors.failed'],
])('maps %# to its message key', (error, key) => {
  expect(privacyErrorKey(error)).toBe(key);
});
