import { ApiError, errorCode, NetworkError } from '@/lib/errors';

export const maxAudio = 4 * 1024 * 1024;

export type VoiceIssue =
  | 'permission'
  | 'tooLarge'
  | 'rateLimited'
  | 'unavailable'
  | 'failed'
  | 'consent'
  | 'network'
  | 'empty'
  | 'questionTooLong';

export class VoiceError extends Error {
  constructor(readonly issue: VoiceIssue) {
    super(issue);
  }
}

export function voiceIssue(error: unknown): VoiceIssue {
  if (error instanceof VoiceError) return error.issue;
  if (error instanceof NetworkError) return 'network';
  if (errorCode(error) === 'consent_required') return 'consent';
  if (error instanceof ApiError) {
    if (error.status === 413) return 'tooLarge';
    if (error.status === 429) return 'rateLimited';
    if (error.status === 503) return 'unavailable';
  }
  return 'failed';
}
