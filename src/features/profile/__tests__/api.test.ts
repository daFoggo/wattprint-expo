import { ContractError } from '@/lib/errors';
import {
  changePassword,
  confirmEmailChange,
  deleteMe,
  disableTotp,
  endOtherSessions,
  endSession,
  fetchAccount,
  fetchSessions,
  renameMe,
  requestEmailChange,
  sendStepUp,
  unlinkGoogle,
  verifyStepUp,
} from '@/features/profile/api';

const mockFetch = jest.fn();
global.fetch = mockFetch as unknown as typeof fetch;

jest.mock('@/lib/auth/session', () => {
  const { createApiClient } = jest.requireActual<typeof import('@/lib/http')>('@/lib/http');
  return {
    apiClient: createApiClient({
      baseUrl: 'http://api.test/api/v1',
      getAccessToken: () => 'tok',
    }),
    beforeAccountDeletion: <T>(fn: () => Promise<T>) => fn(),
  };
});

function reply(status: number, body?: unknown) {
  return Promise.resolve({
    status,
    ok: status >= 200 && status < 300,
    text: () => Promise.resolve(body === undefined ? '' : JSON.stringify(body)),
    headers: new Headers(),
  });
}

beforeEach(() => mockFetch.mockReset());

describe('profile account API', () => {
  it('sends X-Step-Up only when given', async () => {
    mockFetch.mockImplementation(() => reply(204));
    mockFetch.mockResolvedValueOnce(reply(200, { sessions_revoked: true }));
    mockFetch.mockResolvedValueOnce(reply(200, { sessions_revoked: false }));

    await expect(changePassword('StrongPass!123')).resolves.toEqual({ sessionsRevoked: true });
    const withoutStepUp = mockFetch.mock.calls[0][1].headers as Record<string, string>;
    expect(withoutStepUp['X-Step-Up']).toBeUndefined();

    await expect(changePassword('StrongPass!123', 'step-tok-1')).resolves.toEqual({
      sessionsRevoked: false,
    });
    const withStepUp = mockFetch.mock.calls[1][1].headers as Record<string, string>;
    expect(withStepUp['X-Step-Up']).toBe('step-tok-1');

    await requestEmailChange('new@example.com');
    expect(mockFetch.mock.calls[2][1].headers['X-Step-Up']).toBeUndefined();
    await requestEmailChange('new@example.com', 'step-tok-2');
    expect(mockFetch.mock.calls[3][1].headers['X-Step-Up']).toBe('step-tok-2');

    await unlinkGoogle();
    expect(mockFetch.mock.calls[4][1].headers['X-Step-Up']).toBeUndefined();
    await unlinkGoogle('step-tok-3');
    expect(mockFetch.mock.calls[5][1].headers['X-Step-Up']).toBe('step-tok-3');

    await disableTotp();
    expect(mockFetch.mock.calls[6][1].headers['X-Step-Up']).toBeUndefined();
    await disableTotp('step-tok-4');
    expect(mockFetch.mock.calls[7][1].headers['X-Step-Up']).toBe('step-tok-4');
  });

  it('fetchSessions throws ContractError on a bad shape', async () => {
    mockFetch.mockResolvedValueOnce(reply(200, [{ id: 's1', ip: 123 }]));

    await expect(fetchSessions()).rejects.toBeInstanceOf(ContractError);
  });

  it('deleteMe passes the step-up header when given and omits it otherwise', async () => {
    mockFetch.mockResolvedValueOnce(reply(204));
    await expect(deleteMe()).resolves.toBeUndefined();
    expect(mockFetch.mock.calls[0][1].headers['X-Step-Up']).toBeUndefined();

    mockFetch.mockResolvedValueOnce(reply(202, { saga_id: 'saga-1' }));
    await expect(deleteMe('del-tok')).resolves.toEqual({ sagaId: 'saga-1' });
    expect(mockFetch.mock.calls[1][1].headers['X-Step-Up']).toBe('del-tok');
  });

  it('reads account, sessions, rename, email confirm, session end, and step-up endpoints', async () => {
    const account = {
      email: 'an@example.com',
      email_verified: true,
      full_name: 'Trần An',
      has_password: true,
      totp_enabled: false,
      google_linked: true,
    };
    mockFetch.mockResolvedValueOnce(reply(200, account));
    await expect(fetchAccount()).resolves.toEqual({
      email: 'an@example.com',
      emailVerified: true,
      fullName: 'Trần An',
      hasPassword: true,
      totpEnabled: false,
      googleLinked: true,
    });
    expect(mockFetch.mock.calls[0][0]).toBe('http://api.test/api/v1/users/me/account');

    const updatedUser = {
      id: '11111111-1111-4111-8111-111111111111',
      email: 'an@example.com',
      full_name: 'Trần Văn An',
      is_active: true,
    };
    const expectedUpdatedUser = {
      id: '11111111-1111-4111-8111-111111111111',
      email: 'an@example.com',
      fullName: 'Trần Văn An',
      isActive: true,
    };
    mockFetch.mockResolvedValueOnce(reply(200, updatedUser));
    await expect(renameMe('Trần Văn An')).resolves.toEqual(expectedUpdatedUser);
    expect(mockFetch.mock.calls[1][0]).toBe('http://api.test/api/v1/users/me');
    expect(mockFetch.mock.calls[1][1].method).toBe('PATCH');

    mockFetch.mockResolvedValueOnce(
      reply(200, { ...updatedUser, email: 'new@example.com', sessions_revoked: true }),
    );
    await expect(confirmEmailChange('123456')).resolves.toEqual({
      ...expectedUpdatedUser,
      email: 'new@example.com',
      sessionsRevoked: true,
    });
    expect(mockFetch.mock.calls[2][0]).toBe('http://api.test/api/v1/users/me/email/confirm');

    mockFetch.mockResolvedValueOnce(reply(202));
    await expect(sendStepUp('password')).resolves.toBeUndefined();
    expect(mockFetch.mock.calls[3][0]).toBe('http://api.test/api/v1/users/me/step-up');

    mockFetch.mockResolvedValueOnce(reply(200, { token: 'tok-xyz', expires_in: 300 }));
    await expect(verifyStepUp('password', '654321')).resolves.toEqual({
      token: 'tok-xyz',
      expiresIn: 300,
    });
    expect(mockFetch.mock.calls[4][0]).toBe('http://api.test/api/v1/users/me/step-up/verify');

    mockFetch.mockResolvedValueOnce(reply(204));
    await expect(endSession('sess/1')).resolves.toBeUndefined();
    expect(mockFetch.mock.calls[5][0]).toBe('http://api.test/api/v1/users/me/sessions/sess%2F1');
    expect(mockFetch.mock.calls[5][1].method).toBe('DELETE');

    mockFetch.mockResolvedValueOnce(reply(204));
    await expect(endOtherSessions()).resolves.toBeUndefined();
    expect(mockFetch.mock.calls[6][0]).toBe(
      'http://api.test/api/v1/users/me/sessions/sign-out-others',
    );
    expect(mockFetch.mock.calls[6][1].method).toBe('POST');
  });
});
