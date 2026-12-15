import { homeSchema } from '@/features/household/schemas';

export const home = homeSchema.parse({
  id: 'thao-dien',
  name: 'Thảo Điền',
  role: 'owner',
  detail: 'hourly',
  isDemo: false,
  province: '79',
  profile: { type: 'apartment', area: 85, occupants: 3, billingDay: 15 },
});

export const dailyHome = homeSchema.parse({ ...home, detail: 'daily' });
export const viewerHome = homeSchema.parse({ ...home, role: 'viewer', isDemo: true });
