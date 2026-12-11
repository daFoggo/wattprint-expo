import { errorCode } from '@/lib/errors';

// The backend reads the home's energy only after a join is saved: these codes mean "in the home, numbers not ready".
export const isHomeStillLoading = (error: unknown) =>
  ['energy_unavailable', 'energy_timeout'].includes(errorCode(error) ?? '');
