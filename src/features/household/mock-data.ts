import { homeSchema, householdSettingsSchema } from './schemas';

export const home = homeSchema.parse({
  id: 'thao-dien',
  name: 'Thảo Điền',
  role: 'owner',
  detail: 'hourly',
  isDemo: false,
  province: 'TP. Hồ Chí Minh',
});

export const dailyHome = homeSchema.parse({ ...home, detail: 'daily' });
export const viewerHome = homeSchema.parse({ ...home, role: 'viewer', isDemo: true });

export const demoHomes = homeSchema
  .array()
  .parse([
    viewerHome,
    { ...viewerHome, id: 'refit-2', name: 'REFIT House 2', province: null },
    { ...viewerHome, id: 'refit-5', name: 'REFIT House 5', province: null },
  ]);

export const householdSettings = householdSettingsSchema.parse({
  profile: { type: 'apartment', area: 85, occupants: 3, billingDay: 15 },
  members: [
    { id: 'owner', name: 'Thảo Nguyễn', role: 'owner', detail: 'hourly' },
    { id: 'member-1', name: 'Minh Anh', role: 'member', detail: 'daily' },
  ],
});

// Province names from the backend's 20261119 real dashboard API migration.
export const provinces = [
  'Hà Nội',
  'Cao Bằng',
  'Tuyên Quang',
  'Điện Biên',
  'Lai Châu',
  'Sơn La',
  'Lào Cai',
  'Thái Nguyên',
  'Lạng Sơn',
  'Quảng Ninh',
  'Bắc Ninh',
  'Phú Thọ',
  'Hải Phòng',
  'Hưng Yên',
  'Ninh Bình',
  'Thanh Hóa',
  'Nghệ An',
  'Hà Tĩnh',
  'Quảng Trị',
  'Huế',
  'Đà Nẵng',
  'Quảng Ngãi',
  'Gia Lai',
  'Khánh Hòa',
  'Đắk Lắk',
  'Lâm Đồng',
  'Đồng Nai',
  'TP. Hồ Chí Minh',
  'Tây Ninh',
  'Đồng Tháp',
  'Vĩnh Long',
  'An Giang',
  'Cần Thơ',
  'Cà Mau',
] as const;
