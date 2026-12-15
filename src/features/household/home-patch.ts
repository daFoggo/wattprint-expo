import { homePatchSchema, type Home, type HomePatch, type HomeProfile } from './schemas';

export function buildHomePatch(
  home: Home,
  {
    name,
    homeType,
    occupants,
    area,
    billingDay,
    provinceCode,
  }: {
    name: string;
    homeType: HomeProfile['type'];
    occupants: string;
    area: string;
    billingDay: number;
    provinceCode: string | null;
  },
) {
  const trimmedName = name.trim();
  const nameValid = trimmedName.length >= 1 && trimmedName.length <= 255;

  const occupantsText = occupants.trim();
  const occupantCount =
    occupantsText === '' ? null : /^\d+$/.test(occupantsText) ? Number(occupantsText) : NaN;
  const areaDecimal = area.trim().replace(',', '.') || null;
  const occupantsValid = homePatchSchema.shape.occupants.safeParse(occupantCount).success;
  const areaValid = homePatchSchema.shape.floor_area_m2.safeParse(areaDecimal).success;

  const patch: HomePatch = {};
  if (trimmedName !== home.name) patch.name = trimmedName;
  if (homeType !== home.profile.type) patch.home_type = homeType;
  if (occupantCount !== home.profile.occupants) patch.occupants = occupantCount;
  if ((areaDecimal === null ? null : Number(areaDecimal)) !== home.profile.area)
    patch.floor_area_m2 = areaDecimal;
  if (billingDay !== home.profile.billingDay) patch.billing_cycle_day = billingDay;
  if (provinceCode !== home.province) patch.province_code = provinceCode;
  return { patch, nameValid, occupantsValid, areaValid };
}
