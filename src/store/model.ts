// Зелёная финмодель «Русь 2026» — копия голубой модели.
// Годовой профиль реализации молока взят из голубой модели с уточнениями ноября и декабря.
// База СС молока взята из годового расчёта. Ставки по мясу и племпродажа берутся из факта за 9 месяцев.

import { create } from "zustand";

// --- Константы ---
export const MONTHS = [
  "Янв", "Фев", "Мар", "Апр", "Май", "Июн",
  "Июл", "Авг", "Сен", "Окт", "Ноя", "Дек",
] as const;

export const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export const SOURCE_PERIOD = "9 месяцев 2026";
export const MODEL_PERIOD = "2026 год";

// Мясо и племенной скот
export const MEAT_CATEGORIES = [
  { key: "krs_slaughter", name: "КРС (колбасный цех) через убой", note: "Убой, мясо сдаётся в кг" },
  { key: "rm_slaughter",  name: "РМ (колбасный цех) через убой", note: "Разновозрастной молодняк" },
  { key: "krs_live",      name: "КРС в живом весе (живком)", note: "Продажа живьём" },
  { key: "rm_live",       name: "РМ в живом весе (живком)", note: "Продажа живьём" },
  { key: "bulls",         name: "Бычки", note: "Молодняк на откорм/продажу" },
  { key: "heifers",       name: "Нетели (племпродажа)", note: "Факт УПР2 за 9 месяцев" },
  { key: "krs_breeding",  name: "КРС (племпродажа)", note: "Факт УПР2 за 9 месяцев" },
] as const;

export type MeatKey = typeof MEAT_CATEGORIES[number]["key"];

// --- Типы ---
export interface MeatRow {
  heads: number;            // голов
  weight_per_head: number;  // кг/гол (вес одной головы)
  price_2025: number;       // руб/кг
  cost_2025: number;        // руб/кг
}

export interface ModelState {
  // Молоко: помесячно
  price_milk_m: number[];        // 12 месяцев — базовая цена
  daily_volume_m: number[];      // 12 месяцев
  fat_m: number[];               // 12 месяцев — жир, %
  fat_base: number;              // база надбавки по договору (3.6%)
  fat_premium_per_pct: number;   // ₽/кг за 1% жира сверх базы до сентября
  fat_premium_per_pct_q4: number; // ₽/кг за 1% жира сверх базы с октября
  fat_premium_override_m: Array<number | null>; // фактическая надбавка месяца, если задана

  // СС молока
  milk_marketability_pct: number;       // товарность: реализация / надой, %
  milk_herd_heads: number;              // постоянное среднегодовое поголовье
  milk_yield_per_head: number;          // средний надой, кг/гол./год
  feed_cost_milk_2025_total: number;    // годовая база кормов по листу «Молоко сс», ₽
  fixed_cost_milk_2025_total: number;   // годовая база остальных затрат на молоко, ₽
  cost_milk_coeff: number;

  // Мясо
  meat: Record<MeatKey, MeatRow>;
  revenue_meat_coeff: number;
  cost_meat_coeff: number;

  // Прочее
  subsidies_2026_total: number;
  // Прочие доходы — детализация по статьям (₽/год)
  other_revenue_items: {
    sale_os: number;            // Продажа ОС
    insurance: number;          // Страховое возмещение
    other: number;              // Прочие
  };
  // Прочие расходы 2025 — детализация по статьям (₽/год)
  other_costs_items: {
    mastit_milk: number;       // Списание маст. молока
    sale_os: number;           // Продажа ОС
    credit_percent: number;    // % кредит
    feed_loss: number;         // Потери корма
    crops_loss: number;        // Потери (гибель посевов)
    other: number;             // Прочие
  };
  inflation_other_coeff: number;
  oxr_2025: number;

  // Инвестиции
  invest_1_fixed_assets: number;
  invest_2_young_cattle: number;
  invest_3_credit: number;

  // Расчёт Инвест 1 (детализация)
  invest1_leasing_no_vat: number;
  invest1_planned_purchase_with_vat: number;
  invest1_vat_coeff: number;            // делитель для перевода с НДС → без НДС (1.22)
  invest1_amortization_os: number;

  // Расчёт Инвест 2 (молодняк)
  invest2_young_costs: number;        // Затраты на содержание молодняка
  invest2_writeoff_current: number;   // Списание затрат в текущем периоде

  // Источник значений для блока «Инвестиционная составляющая»
  invest_1_source: "calc" | "manual";
  invest_2_source: "calc" | "manual";

  // Сравнение — факт 2025 (для моста)
  fact_2025: {
    volume_kg: number;
    production_volume_kg: number;
    price_milk: number;          // средняя руб/кг
    cost_milk: number;           // руб/кг
    cost_milk_total: number;
    revenue_meat_total: number;
    cost_meat_total: number;
    subsidies: number;
    other_revenue: number;
    other_costs_total: number;   // прочие + ОХР, руб
    result_production: number;
  };

  // Setters
  setPriceMilk: (i: number, v: number) => void;
  setDailyVolume: (i: number, v: number) => void;
  setFat: (i: number, v: number) => void;
  setField: <K extends keyof ModelState>(k: K, v: ModelState[K]) => void;
  setMeatField: (cat: MeatKey, field: keyof MeatRow, v: number) => void;
  reset: () => void;
}

const DEFAULT_PRICE_MILK = [41.5, 39.5, 37, 37, 37, 35.63, 35, 35, 35.38, 36, 36, 38];
const DEFAULT_DAILY_VOLUME = [
  93761.129, 95282.857, 96367.742, 100050, 103800, 104631.94,
  102164.16, 101027.6129032258, 96935, 95258.06451612903, 99546.2, 106_000,
];
const DEFAULT_MILK_HERD_HEADS = 3_689;
const DEFAULT_MILK_MARKETABILITY = 97.5;
const DEFAULT_ANNUAL_MILK_SALES = DEFAULT_DAILY_VOLUME.reduce(
  (total, daily, month) => total + daily * DAYS_IN_MONTH[month],
  0,
);
const DEFAULT_MILK_YIELD_PER_HEAD =
  DEFAULT_ANNUAL_MILK_SALES / (DEFAULT_MILK_HERD_HEADS * DEFAULT_MILK_MARKETABILITY / 100);
const DEFAULT_MILK_PRODUCTION_KG = DEFAULT_MILK_HERD_HEADS * DEFAULT_MILK_YIELD_PER_HEAD;

// «Расчет для зеленой финмодели.xlsx», лист «Молоко сс», столбец C (12 месяцев).
const SOURCE_MILK_PRODUCTION_COST = 1_359_719_151.1483638; // C7, без приплода
const SOURCE_MILK_FEED_COST = 630_390_926.2581817; // C5
const SOURCE_MILK_PRODUCTION_KG = 37_683_178; // C8

// Для мяса головы и вес на голову взяты из голубой модели, удельные ставки — из УПР2.
// Племпродажа: головы, выручка и СС по УПР2 (J/K), вес — лист доходов (L23/L24).
const DEFAULT_MEAT: Record<MeatKey, MeatRow> = {
  krs_slaughter: { heads: 164,    weight_per_head: 540,        price_2025: 78.67744874557434,  cost_2025: 177.26885545482222 },
  rm_slaughter:  { heads: 258,    weight_per_head: 260.315543, price_2025: 78.67744874557434,  cost_2025: 430.6244618607416 },
  krs_live:      { heads: 1206,   weight_per_head: 540,        price_2025: 140.77265950576964, cost_2025: 134.43890701652955 },
  rm_live:       { heads: 258.63, weight_per_head: 259.679608, price_2025: 155.31076971659917, cost_2025: 370.1870465803752 },
  bulls:         { heads: 1727.2, weight_per_head: 55.749653,  price_2025: 242.81341875724675, cost_2025: 370.1870465803752 },
  heifers:       { heads: 180,  weight_per_head: 100_694 / 180, price_2025: 38_477_272.72727273 / 100_694, cost_2025: 37_275_614.4683643 / 100_694 },
  krs_breeding:  { heads: 20,   weight_per_head: 11_229 / 20,   price_2025: 4_181_818.18 / 11_229,        cost_2025: 3_943_148.72 / 11_229 },
};

const DEFAULT_FAT = [4.12, 3.97, 3.90, 3.95, 3.77, 3.81, 3.5, 3.765, 3.56, 3.8, 3.9, 4];
// Для октября и ноября общая надбавка определяется по итоговой цене.
const DEFAULT_FAT_PREMIUM_OVERRIDE = [null, null, null, null, null, null, null, null, null, 2.37575511683034, 3.24, null];
const DEFAULT_STATE = {
  price_milk_m: [...DEFAULT_PRICE_MILK],
  daily_volume_m: [...DEFAULT_DAILY_VOLUME],
  fat_m: [...DEFAULT_FAT],
  fat_base: 3.6,
  fat_premium_per_pct: 2.0,
  fat_premium_per_pct_q4: 5.5,
  fat_premium_override_m: [...DEFAULT_FAT_PREMIUM_OVERRIDE],
  milk_marketability_pct: DEFAULT_MILK_MARKETABILITY,
  milk_herd_heads: DEFAULT_MILK_HERD_HEADS,
  milk_yield_per_head: DEFAULT_MILK_YIELD_PER_HEAD,
  feed_cost_milk_2025_total: SOURCE_MILK_FEED_COST,
  fixed_cost_milk_2025_total: SOURCE_MILK_PRODUCTION_COST - SOURCE_MILK_FEED_COST,
  cost_milk_coeff: 1,
  meat: structuredClone(DEFAULT_MEAT),
  revenue_meat_coeff: 1,
  cost_meat_coeff: 1,
  subsidies_2026_total: 126_000_000,
  other_revenue_items: {
    sale_os: 10_780_000,
    insurance: 12_000_000,
    other: 5_400_000,
  },
  other_costs_items: {
    mastit_milk: 8_100_000,
    sale_os: 5_500_000,
    credit_percent: 9_972_484.38,
    feed_loss: 15_500_000,
    crops_loss: 12_000_000,
    other: 4_200_000,
  },
  inflation_other_coeff: 1.065,
  oxr_2025: 31_461_778.71,
  invest_1_fixed_assets: 70_000_000,
  invest_2_young_cattle: 50_000_000,
  invest_3_credit: 88_612_341,
  invest1_leasing_no_vat: 30_000_000,
  invest1_planned_purchase_with_vat: 50_000_000,
  invest1_vat_coeff: 1.22,
  invest1_amortization_os: 210_000_000,
  invest2_young_costs: 512_000_000,
  invest2_writeoff_current: 450_000_000,
  invest_1_source: "calc" as const,
  invest_2_source: "calc" as const,
  fact_2025: {
    volume_kg: 35_555_149,
    production_volume_kg: 36_711_107,
    price_milk: 44.52,                // 1 582 915 233.48 / 35 555 149
    cost_milk: 38.55,
    cost_milk_total: 1_438_899_498.57, // лист «Молоко СС»
    revenue_meat_total: 241_303_517.47,
    cost_meat_total: 305_898_295.84,  // лист «Сравнение»: мясо + племпродажа СС
    subsidies: 125_003_628.55,
    other_revenue: 28_122_896.86,
    other_costs_total: 86_491_397.70, // прочие 55 029 618.99 + ОХР 31 461 778.71
    result_production: 214_304_588.87,
  },
};

export const useModel = create<ModelState>((set) => ({
  ...DEFAULT_STATE,
  setPriceMilk: (i, v) => set((s) => {
    const arr = [...s.price_milk_m]; arr[i] = v; return { price_milk_m: arr };
  }),
  setDailyVolume: (i, v) => set((s) => {
    const arr = [...s.daily_volume_m]; arr[i] = v; return { daily_volume_m: arr };
  }),
  setFat: (i, v) => set((s) => {
    const arr = [...s.fat_m]; arr[i] = v; return { fat_m: arr };
  }),
  setField: (k, v) => set({ [k]: v } as Partial<ModelState>),
  setMeatField: (cat, field, v) => set((s) => ({
    meat: { ...s.meat, [cat]: { ...s.meat[cat], [field]: v } },
  })),
  reset: () => set(DEFAULT_STATE as Partial<ModelState>),
}));

// --- Расчёты (чистые функции, удобно тестировать) ---

export interface MonthlyCalc {
  month: string;
  days: number;
  price: number;            // базовая цена
  fat: number;              // жир, %
  fat_premium: number;      // надбавка ₽/кг
  effective_price: number;  // цена с надбавкой
  daily: number;
  volume: number;            // реализация, кг
  production_volume: number; // фактический надой, кг
  revenue_milk: number;
  feed_cost: number;
  fixed_milk_cost: number;
  milk_cost_total: number;
  milk_cost_per_kg: number;   // производственная СС на 1 кг надоя
  revenue_per_kg: number;
  cost_per_kg: number;
  margin_per_kg: number;
  result: number;
}

export interface MeatCalc {
  key: MeatKey;
  name: string;
  heads: number;
  volume_kg: number;
  price_2025: number;
  price_2026: number;
  price_per_head: number;
  revenue: number;
  cost_2025: number;
  cost_2026: number;
  cost_total: number;
  result: number;
  weight_per_head: number;
}

export interface Calculations {
  // Молоко помесячно
  monthly: MonthlyCalc[];
  total_volume_kg: number;       // реализация, кг
  total_production_kg: number;   // фактический надой, кг
  revenue_milk_total: number;
  fat_premium_total: number;  // суммарная надбавка за жир за год, ₽

  // СС молока
  cost_milk_2026: number;                // ₽/кг фактического надоя
  cost_milk_production_kg: number;       // надой для расчёта себестоимости, кг
  cost_milk_total: number;               // СС 1 кг надоя × реализованный объём
  feed_cost_milk_2026_total: number;
  fixed_cost_milk_2026_total: number;

  // Мясо
  meatRows: MeatCalc[];
  revenue_meat_total: number;
  cost_meat_total: number;
  result_meat_total: number;
  revenue_meat_per_kg: number;
  cost_meat_per_kg: number;

  // Прочее
  subsidies_per_kg: number;
  other_revenue_total: number;
  other_revenue_per_kg: number;
  other_costs_2025_total: number;   // сумма статей за 2025, ₽
  other_costs_2025_per_kg: number;  // ₽/кг (сумма / объём 2025)
  other_costs_2026: number;         // ₽/кг
  oxr_2026: number;
  oxr_per_kg: number;
  total_other_costs_money: number;  // прочие_расходы * объём + ОХР

  // Итоги
  avg_revenue_per_kg: number;
  avg_cost_per_kg: number;
  result_milk: number;          // Σ result_m
  result_production: number;
  total_investments: number;
  invest_1_fixed_assets_calc: number;
  invest_2_young_cattle_calc: number;
  result_after_invest: number;

  // Факторный анализ
  factors: { name: string; value: number }[];
}

export function calculate(s: ModelState): Calculations {
  // Производство = поголовье × надой на голову. Реализация = производство × товарность.
  // Помесячные значения daily_volume_m задают сезонный профиль, а не годовой объём.
  const marketability = Math.max(0, Math.min(1, s.milk_marketability_pct / 100));
  const total_production_kg = Math.max(0, s.milk_herd_heads) * Math.max(0, s.milk_yield_per_head);
  const total_volume_kg = total_production_kg * marketability;
  const seasonalWeights = s.daily_volume_m.map((daily, i) => Math.max(0, daily) * DAYS_IN_MONTH[i]);
  const totalSeasonalWeight = seasonalWeights.reduce((sum, value) => sum + value, 0);
  const monthlyBase = s.price_milk_m.map((price, i) => {
    const days = DAYS_IN_MONTH[i];
    const seasonalShare = totalSeasonalWeight > 0 ? seasonalWeights[i] / totalSeasonalWeight : 1 / 12;
    const production_volume = total_production_kg * seasonalShare;
    const volume = total_volume_kg * seasonalShare;
    const daily = days > 0 ? volume / days : 0;
    const fat = s.fat_m[i];
    const fatPremiumRate = i >= 9 ? s.fat_premium_per_pct_q4 : s.fat_premium_per_pct;
    const premiumOverride = s.fat_premium_override_m[i];
    const fat_premium = premiumOverride == null
      ? Math.max(0, (fat - s.fat_base) * fatPremiumRate)
      : Math.max(0, premiumOverride);
    const effective_price = price + fat_premium;
    const revenue_milk = effective_price * volume;
    return { i, price, fat, fat_premium, effective_price, daily, days, volume, production_volume, revenue_milk };
  });
  const revenue_milk_total = monthlyBase.reduce((a, m) => a + m.revenue_milk, 0);
  const fat_premium_total = monthlyBase.reduce((a, m) => a + m.fat_premium * m.volume, 0);

  // Базовая СС равна C7 / C8. При изменении сценария надой для СС меняется пропорционально надою модели.
  const cost_milk_production_kg = SOURCE_MILK_PRODUCTION_KG * (total_production_kg / DEFAULT_MILK_PRODUCTION_KG);
  const feed_cost_milk_2026_total = s.feed_cost_milk_2025_total * s.cost_milk_coeff;
  const fixed_cost_milk_2026_total = s.fixed_cost_milk_2025_total * s.cost_milk_coeff;
  const cost_milk_production_total = feed_cost_milk_2026_total + fixed_cost_milk_2026_total;
  const cost_milk_2026 = cost_milk_production_kg > 0 ? cost_milk_production_total / cost_milk_production_kg : 0;
  const cost_milk_total = cost_milk_2026 * total_volume_kg;

  // Мясо — по категориям. Логика: голов × вес/гол = объём кг → × цена/СС
  const meatRows: MeatCalc[] = MEAT_CATEGORIES.map((cat) => {
    const r = s.meat[cat.key];
    const price_2026 = r.price_2025 * s.revenue_meat_coeff;
    const cost_2026 = r.cost_2025 * s.cost_meat_coeff;
    const weight_per_head = r.weight_per_head;
    const volume_kg = r.heads * weight_per_head;
    const price_per_head = price_2026 * weight_per_head;
    const revenue = price_2026 * volume_kg;
    const cost_total = cost_2026 * volume_kg;
    return {
      key: cat.key,
      name: cat.name,
      heads: r.heads,
      volume_kg,
      price_2025: r.price_2025,
      price_2026,
      price_per_head,
      revenue,
      cost_2025: r.cost_2025,
      cost_2026,
      cost_total,
      result: revenue - cost_total,
      weight_per_head,
    };
  });
  const revenue_meat_total = meatRows.reduce((a, m) => a + m.revenue, 0);
  const cost_meat_total = meatRows.reduce((a, m) => a + m.cost_total, 0);
  const result_meat_total = revenue_meat_total - cost_meat_total;
  const revenue_meat_per_kg = total_volume_kg > 0 ? revenue_meat_total / total_volume_kg : 0;
  const cost_meat_per_kg = total_volume_kg > 0 ? cost_meat_total / total_volume_kg : 0;

  // Прочее
  const subsidies_per_kg = total_volume_kg > 0 ? s.subsidies_2026_total / total_volume_kg : 0;
  const other_revenue_total = Object.values(s.other_revenue_items).reduce((a, b) => a + b, 0);
  const other_revenue_per_kg = total_volume_kg > 0 ? other_revenue_total / total_volume_kg : 0;
  // Прочие расходы 2025 = сумма статей, делится на объём 2025 → ₽/кг
  const other_costs_2025_total = Object.values(s.other_costs_items).reduce((a, b) => a + b, 0);
  const other_costs_2025_per_kg = s.fact_2025.volume_kg > 0
    ? other_costs_2025_total / s.fact_2025.volume_kg
    : 0;
  const other_costs_2026 = other_costs_2025_per_kg * s.inflation_other_coeff;
  const oxr_2026 = s.oxr_2025 * s.inflation_other_coeff;
  const oxr_per_kg = total_volume_kg > 0 ? oxr_2026 / total_volume_kg : 0;

  // Помесячный расчёт — выручка/СС на 1 кг (мясо, субсидии, прочие — константы /кг)
  const monthly: MonthlyCalc[] = monthlyBase.map((m) => {
    const realizedProductionShare = cost_milk_production_kg > 0 ? m.volume / cost_milk_production_kg : 0;
    const feed_cost = feed_cost_milk_2026_total * realizedProductionShare;
    const fixed_milk_cost = fixed_cost_milk_2026_total * realizedProductionShare;
    const milk_cost_total = feed_cost + fixed_milk_cost;
    const milk_cost_per_kg = cost_milk_2026;
    const revenue_per_kg = m.effective_price + revenue_meat_per_kg + subsidies_per_kg + other_revenue_per_kg;
    const cost_per_kg = cost_milk_2026 + cost_meat_per_kg + other_costs_2026 + oxr_per_kg;
    const margin_per_kg = revenue_per_kg - cost_per_kg;
    return {
      month: MONTHS[m.i],
      days: m.days,
      price: m.price,
      fat: m.fat,
      fat_premium: m.fat_premium,
      effective_price: m.effective_price,
      daily: m.daily,
      volume: m.volume,
      production_volume: m.production_volume,
      revenue_milk: m.revenue_milk,
      feed_cost,
      fixed_milk_cost,
      milk_cost_total,
      milk_cost_per_kg,
      revenue_per_kg,
      cost_per_kg,
      margin_per_kg,
      result: margin_per_kg * m.volume,
    };
  });

  // Помесячный результат уже включает мясо/субсидии/прочее (через /кг),
  // поэтому это и есть общий результат производства, а не только молока.
  const result_milk = monthly.reduce((a, x) => a + x.result, 0);
  const result_production = result_milk;
  const invest1_purchase_no_vat = s.invest1_vat_coeff > 0 ? s.invest1_planned_purchase_with_vat / s.invest1_vat_coeff : 0;
  const invest_1_fixed_assets_calc = s.invest1_leasing_no_vat + invest1_purchase_no_vat - s.invest1_amortization_os;
  const invest_2_young_cattle_calc = s.invest2_young_costs - s.invest2_writeoff_current;
  const invest_1_effective = s.invest_1_source === "manual" ? s.invest_1_fixed_assets : invest_1_fixed_assets_calc;
  const invest_2_effective = s.invest_2_source === "manual" ? s.invest_2_young_cattle : invest_2_young_cattle_calc;
  const total_investments = invest_1_effective + invest_2_effective + s.invest_3_credit;
  const result_after_invest = result_production - total_investments;

  const total_other_costs_money = other_costs_2026 * total_volume_kg + oxr_2026;

  const avg_revenue_per_kg =
    (revenue_milk_total + revenue_meat_total + s.subsidies_2026_total + other_revenue_total) /
    (total_volume_kg || 1);
  const avg_cost_per_kg =
    (cost_milk_total + cost_meat_total + total_other_costs_money) / (total_volume_kg || 1);

  // --- Факторный анализ: мост 2025 → 2026 ---
  const f = s.fact_2025;
  const avg_price_milk_2026 = revenue_milk_total / (total_volume_kg || 1);
  const factors = [
    { name: "Результат 2025 (база)", value: f.result_production },
    { name: "Δ Цена молока",         value: (avg_price_milk_2026 - f.price_milk) * total_volume_kg },
    { name: "Δ Объём молока",        value: (total_volume_kg - f.volume_kg) * (f.price_milk - f.cost_milk) },
    { name: "Δ СС молока",           value: -(cost_milk_total - f.cost_milk * total_volume_kg) },
    { name: "Δ Выручка мяса",        value: revenue_meat_total - f.revenue_meat_total },
    { name: "Δ СС мяса",             value: -(cost_meat_total - f.cost_meat_total) },
    { name: "Δ Субсидии",            value: s.subsidies_2026_total - f.subsidies },
    { name: "Δ Прочие доходы",       value: other_revenue_total - f.other_revenue },
    { name: "Δ Прочие расходы + ОХР", value: -(total_other_costs_money - f.other_costs_total) },
  ];

  return {
    monthly,
    total_volume_kg,
    total_production_kg,
    revenue_milk_total,
    fat_premium_total,
    cost_milk_2026,
    cost_milk_production_kg,
    cost_milk_total,
    feed_cost_milk_2026_total,
    fixed_cost_milk_2026_total,
    meatRows,
    revenue_meat_total,
    cost_meat_total,
    result_meat_total,
    revenue_meat_per_kg,
    cost_meat_per_kg,
    subsidies_per_kg,
    other_revenue_total,
    other_revenue_per_kg,
    other_costs_2025_total,
    other_costs_2025_per_kg,
    other_costs_2026,
    oxr_2026,
    oxr_per_kg,
    total_other_costs_money,
    avg_revenue_per_kg,
    avg_cost_per_kg,
    result_milk,
    result_production,
    total_investments,
    invest_1_fixed_assets_calc,
    invest_2_young_cattle_calc,
    result_after_invest,
    factors,
  };
}

// Хук для удобного доступа к расчётам
export function useCalc(): Calculations {
  const state = useModel();
  return calculate(state);
}
