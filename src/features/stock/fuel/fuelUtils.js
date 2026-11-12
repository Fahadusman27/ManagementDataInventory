import { num } from "../utils/stockHelpers";

export function getFuelAgingValue(r, key, isRp = false) {
  const raw = r?.raw || r || {};
  if (key === "Aging_1_6Month") {
    if (isRp) {
      const v = num(raw.Aging_1_6MonthRp ?? raw.Aging_1_6Month_Rp);
      if (v > 0) return v;
      const v12 = num(raw.Aging_1_2MonthRp ?? raw.Aging_1_2Month_Rp);
      const v36 = num(raw.Aging_3_6MonthRp ?? raw.Aging_3_6Month_Rp);
      if (v12 + v36 > 0) return v12 + v36;
      const v13 = num(raw.Aging_1_3MonthRp ?? raw.Aging_1_3Month_Rp);
      const v46 = num(raw.Aging_4_6MonthRp ?? raw.Aging_4_6Month_Rp);
      return v13 + v46;
    } else {
      const v = num(raw.Aging_1_6Month);
      if (v > 0) return v;
      const v12 = num(raw.Aging_1_2Month);
      const v36 = num(raw.Aging_3_6Month);
      if (v12 + v36 > 0) return v12 + v36;
      const v13 = num(raw.Aging_1_3Month);
      const v46 = num(raw.Aging_4_6Month);
      return v13 + v46;
    }
  }
  if (key === "Aging_7_9Month") {
    return isRp
      ? num(raw.Aging_7_9MonthRp ?? raw.Aging_7_9Month_Rp)
      : num(raw.Aging_7_9Month);
  }
  if (key === "Aging_10_12Month") {
    return isRp
      ? num(raw.Aging_10_12MonthRp ?? raw.Aging_10_12Month_Rp)
      : num(raw.Aging_10_12Month);
  }
  if (key === "Aging_Over1Year") {
    return isRp
      ? num(raw.Aging_Over1YearRp ?? raw.Aging_Over1Year_Rp ?? raw.Aging_Over6MonthRp ?? raw.Aging_Over6Month_Rp)
      : num(raw.Aging_Over1Year ?? raw.Aging_Over6Month);
  }
  if (key === "Aging_Undefined") {
    return isRp
      ? num(raw.Aging_UndefinedRp ?? raw.Aging_Undefined_Rp)
      : num(raw.Aging_Undefined);
  }
  return isRp ? num(raw[`${key}Rp`] ?? raw[`${key}_Rp`]) : num(raw[key]);
}

