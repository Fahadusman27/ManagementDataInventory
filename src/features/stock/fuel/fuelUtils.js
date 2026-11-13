import { num } from "../utils/stockHelpers";

export function getFuelAgingValue(r, key, isRp = false) {
  const raw = r?.raw || r || {};
  if (isRp) {
    if (key === "Aging_1_2Month") {
      return num(raw.Aging_1_2MonthRp ?? raw.Aging_1_2Month_Rp ?? r?.Aging_1_2MonthRp);
    }
    if (key === "Aging_3_6Month") {
      return num(raw.Aging_3_6MonthRp ?? raw.Aging_3_6Month_Rp ?? r?.Aging_3_6MonthRp);
    }
    if (key === "Aging_Over6Month") {
      return num(raw.Aging_Over6MonthRp ?? raw.Aging_Over6Month_Rp ?? raw.Aging_Over1YearRp ?? r?.Aging_Over6MonthRp ?? r?.Aging_Over1YearRp);
    }
    if (key === "Aging_Undefined") {
      return num(raw.Aging_UndefinedRp ?? raw.Aging_Undefined_Rp ?? r?.Aging_UndefinedRp);
    }
    if (key === "Aging_1_6Month") {
      const v = num(raw.Aging_1_6MonthRp ?? raw.Aging_1_6Month_Rp ?? r?.Aging_1_6MonthRp);
      if (v > 0) return v;
      return num(raw.Aging_1_2MonthRp ?? r?.Aging_1_2MonthRp) + num(raw.Aging_3_6MonthRp ?? r?.Aging_3_6MonthRp);
    }
    if (key === "Aging_Over1Year") {
      return num(raw.Aging_Over1YearRp ?? raw.Aging_Over6MonthRp ?? r?.Aging_Over1YearRp ?? r?.Aging_Over6MonthRp);
    }
    return num(raw[`${key}Rp`] ?? raw[`${key}_Rp`] ?? r?.[`${key}Rp`]);
  } else {
    if (key === "Aging_1_2Month") {
      return num(raw.Aging_1_2Month ?? r?.Aging_1_2Month);
    }
    if (key === "Aging_3_6Month") {
      return num(raw.Aging_3_6Month ?? r?.Aging_3_6Month);
    }
    if (key === "Aging_Over6Month") {
      return num(raw.Aging_Over6Month ?? raw.Aging_Over1Year ?? r?.Aging_Over6Month ?? r?.Aging_Over1Year);
    }
    if (key === "Aging_Undefined") {
      return num(raw.Aging_Undefined ?? r?.Aging_Undefined);
    }
    if (key === "Aging_1_6Month") {
      const v = num(raw.Aging_1_6Month ?? r?.Aging_1_6Month);
      if (v > 0) return v;
      return num(raw.Aging_1_2Month ?? r?.Aging_1_2Month) + num(raw.Aging_3_6Month ?? r?.Aging_3_6Month);
    }
    if (key === "Aging_Over1Year") {
      return num(raw.Aging_Over1Year ?? raw.Aging_Over6Month ?? r?.Aging_Over1Year ?? r?.Aging_Over6Month);
    }
    return num(raw[key] ?? r?.[key]);
  }
}

