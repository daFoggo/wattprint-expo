import { File, Paths } from 'expo-file-system';

import { apiClient } from '@/lib/auth/session';

import { orNoHome } from '@/lib/errors';

import { fetchHomePrivacy, fetchMembers, fetchOutbound } from './api';
import {
  exportConsentsSchema,
  exportHomeSchema,
  exportPreferencesSchema,
  exportProfileSchema,
} from './schemas';

// Everything the account may take with it, like the web's fetchMyData. Any failure fails the whole export.
export async function fetchMyData() {
  const home = await orNoHome(apiClient.request('/homes/current', { schema: exportHomeSchema }));
  const [profile, preferences, consents, outbound, kept, household] = await Promise.all([
    apiClient.request('/users/me', { schema: exportProfileSchema }),
    apiClient.request('/users/me/preferences', { schema: exportPreferencesSchema }),
    apiClient.request('/users/me/consents', { schema: exportConsentsSchema }),
    fetchOutbound(),
    home ? fetchHomePrivacy() : null,
    // A demo visitor is not part of the household.
    home && home.role !== 'viewer' ? fetchMembers() : null,
  ]);
  // A file to keep must not lack a part without saying so.
  if (outbound.missing) throw new Error(`Outbound log lacks ${outbound.missing}`);
  return { profile, preferences, consents, sent_outside: outbound.rows, home, kept, household };
}

// Writes the JSON to a temporary file, offers it to the share sheet, and always removes the file.
export async function exportMyData(): Promise<void> {
  const data = await fetchMyData();
  const file = new File(
    Paths.cache,
    `wattprint-data-${new Date().toISOString().slice(0, 10)}.json`,
  );
  try {
    file.create({ overwrite: true });
    await file.write(JSON.stringify(data, null, 2));
    // Loaded here so a build without the native module still starts (it needs a rebuild to share).
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Sharing = require('expo-sharing') as typeof import('expo-sharing');
    await Sharing.shareAsync(file.uri, { mimeType: 'application/json' });
  } finally {
    if (file.exists) file.delete();
  }
}
