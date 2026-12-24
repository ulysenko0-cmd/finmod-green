import { describe, expect, it } from "vitest";
import {
  calculate,
  useModel,
} from "@/store/model";

describe("green model source reconciliation", () => {
  it("uses the twelve-month workbook production, marketability and cost rate", () => {
    const state = useModel.getState();
    const result = calculate(state);

    expect(state.milk_marketability_pct).toBeCloseTo(96.5168330548, 8);
    expect(state.milk_yield_per_head).toBeCloseTo(37_683_178 / 3_689, 8);
    expect(result.total_volume_kg).toBeCloseTo(36_370_610, 3);
    expect(result.total_production_kg).toBeCloseTo(37_683_178, 3);
    expect(result.revenue_milk_total).toBeCloseTo(1_377_472_356.70, 2);
    const annualProductionCost = result.feed_cost_milk_2026_total + result.fixed_cost_milk_2026_total;
    expect(result.feed_cost_milk_2026_total).toBeCloseTo(630_390_926.26, 2);
    expect(annualProductionCost).toBeCloseTo(1_359_719_151.15, 2);
    expect(result.cost_milk_2026).toBeCloseTo(36.0829214338, 8);
    expect(result.cost_milk_total).toBeCloseTo(1_312_357_863.13, 2);
    expect(result.revenue_milk_total - result.cost_milk_total).toBeCloseTo(65_114_493.57, 2);
  });

  it("distributes the workbook sales volume using the agreed monthly profile", () => {
    const state = useModel.getState();
    const result = calculate(state);
    const [october, november, december] = result.monthly.slice(9);
    const volumeScale = 36_370_610 / 36_352_554.157;

    expect(result.monthly.filter((month) => month.volume > 0)).toHaveLength(12);
    expect(october.volume).toBeCloseTo(2_953_000 * volumeScale, 2);
    expect(october.effective_price).toBeCloseTo(38.3757551168, 8);
    expect(november.price).toBe(36);
    expect(november.fat).toBe(3.9);
    expect(november.fat_premium).toBeCloseTo(3.24, 8);
    expect(november.effective_price).toBeCloseTo(39.24, 8);
    expect(november.daily).toBeCloseTo(99_546.20 * volumeScale, 6);
    expect(november.volume).toBeCloseTo(2_986_386 * volumeScale, 2);
    expect(november.revenue_milk).toBeCloseTo(117_243_991.30, 2);
    expect(state.daily_volume_m[11]).toBe(106_000);
    expect(december.daily).toBeCloseTo(106_000 * volumeScale, 6);
    expect(december.effective_price).toBeCloseTo(40.20, 2);
    expect(december.volume).toBeCloseTo(3_286_000 * volumeScale, 2);
    expect(december.milk_cost_total).toBeCloseTo(118_627_371.26, 2);
    expect(result.monthly.reduce((sum, month) => sum + month.milk_cost_total, 0))
      .toBeCloseTo(result.cost_milk_total, 2);
  });

  it("uses blue model head counts and volumes and the workbook cost for RM and bulls", () => {
    const result = calculate(useModel.getState());

    const expected = [
      ["krs_slaughter", 164, 88_560, 177.2688554548],
      ["rm_slaughter", 258, 67_161.410094, 368.6356844853],
      ["krs_live", 1206, 651_240, 134.4389070165],
      ["rm_live", 258.63, 67_160.93701704, 368.6356844853],
      ["bulls", 1727.2, 96_290.8006616, 368.6356844853],
    ] as const;
    for (const [key, heads, kg, costPerKg] of expected) {
      const row = result.meatRows.find((item) => item.key === key);
      expect(row?.heads).toBe(heads);
      expect(row?.volume_kg).toBeCloseTo(kg, 6);
      expect(row?.cost_2026).toBeCloseTo(costPerKg, 8);
    }
    expect(result.revenue_meat_total).toBeCloseTo(180_399_156.27, 2);
    expect(result.cost_meat_total).toBeCloseTo(229_325_709.56, 2);
    expect(result.result_meat_total).toBeCloseTo(-48_926_553.29, 2);
  });

  it("keeps breeding-stock sales split and uses the RM cost for heifers", () => {
    const { meatRows } = calculate(useModel.getState());
    const heifers = meatRows.find((row) => row.key === "heifers")!;
    const cattle = meatRows.find((row) => row.key === "krs_breeding")!;

    expect(heifers.heads).toBe(180);
    expect(heifers.volume_kg).toBeCloseTo(100_694, 6);
    expect(heifers.revenue).toBeCloseTo(38_477_272.73, 2);
    expect(heifers.cost_2026).toBeCloseTo(368.6356844853, 8);
    expect(heifers.cost_total).toBeCloseTo(37_119_401.61, 2);
    expect(cattle.heads).toBe(20);
    expect(cattle.volume_kg).toBeCloseTo(11_229, 6);
    expect(cattle.revenue).toBeCloseTo(4_181_818.18, 2);
    expect(cattle.cost_total).toBeCloseTo(3_943_148.72, 2);
    expect(heifers.volume_kg + cattle.volume_kg).toBeCloseTo(111_923, 6);
    expect(heifers.revenue + cattle.revenue).toBeCloseTo(42_659_090.91, 2);
    expect(heifers.cost_total + cattle.cost_total).toBeCloseTo(41_062_550.33, 2);
  });

  it("keeps milk unit cost responsive to production changes", () => {
    const state = useModel.getState();
    const baseline = calculate(state);
    const lowerYield = calculate({
      ...state,
      milk_yield_per_head: state.milk_yield_per_head * 0.9,
    });

    expect(lowerYield.cost_milk_2026).toBeCloseTo(baseline.cost_milk_2026 / 0.9, 8);
    expect(lowerYield.feed_cost_milk_2026_total).toBeCloseTo(
      baseline.feed_cost_milk_2026_total,
      2,
    );
  });

  it("applies inflation independently to other expenses and overhead", () => {
    const state = useModel.getState();
    const baseline = calculate(state);
    expect(baseline.oxr_2026).toBeCloseTo(33_506_794.33, 2);
    expect(baseline.other_costs_2026).toBe(baseline.other_costs_2025_per_kg);

    const higherOtherCosts = calculate({ ...state, inflation_other_coeff: 1.2 });
    expect(higherOtherCosts.other_costs_2026).toBeCloseTo(baseline.other_costs_2026 * 1.2, 8);
    expect(higherOtherCosts.oxr_2026).toBe(baseline.oxr_2026);

    const unadjustedOverhead = calculate({ ...state, inflation_oxr_coeff: 1 });
    expect(unadjustedOverhead.oxr_2026).toBe(state.oxr_2025);
    expect(unadjustedOverhead.other_costs_2026).toBe(baseline.other_costs_2026);
  });

  it.each([
    ["with the approved assumptions", {}],
    ["with a larger herd", { milk_herd_heads: 4_000 }],
    ["with no milk sales", { milk_marketability_pct: 0 }],
  ] as const)("reconciles annual and monthly results %s", (_, overrides) => {
    const state = { ...useModel.getState(), ...overrides };
    const result = calculate(state);
    const totalIncome = result.revenue_milk_total + result.revenue_meat_total + state.subsidies_2026_total + result.other_revenue_total;
    const totalCosts = result.cost_milk_total + result.cost_meat_total + result.total_other_costs_money;
    const sumMonths = result.monthly.reduce((sum, month) => sum + month.result, 0);

    expect(result.result_milk).toBeCloseTo(result.revenue_milk_total - result.cost_milk_total, 2);
    expect(result.result_production).toBeCloseTo(totalIncome - totalCosts, 2);
    expect(sumMonths).toBeCloseTo(result.result_production, 2);
    expect(result.result_after_invest).toBeCloseTo(sumMonths - result.total_investments, 2);
    expect(result.factors.reduce((sum, factor) => sum + factor.value, 0)).toBeCloseTo(sumMonths, 2);
  });

  it("calculates the comparison base from 2025 sales revenue and cost", () => {
    const state = useModel.getState();
    const result = calculate(state);
    expect(state.fact_2025.revenue_milk_total).toBe(1_582_849_616.30);
    expect(state.fact_2025.cost_milk_total).toBe(1_370_725_180.73);
    expect(result.fact_2025_revenue_meat_total).toBeCloseTo(241_303_517.47, 2);
    expect(result.fact_2025_result_production).toBeCloseTo(214_164_784.91, 2);
    expect(result.factors[0].value).toBe(result.fact_2025_result_production);
  });

  it("uses the selected investment source and exact planned depreciation", () => {
    const state = useModel.getState();
    const result = calculate(state);
    expect(state.invest1_amortization_os).toBe(150_000_000);
    expect(result.invest_1_purchase_no_vat).toBeCloseTo(40_983_606.56, 2);
    expect(result.invest_1_fixed_assets_calc).toBeCloseTo(-79_016_393.44, 2);
    expect(result.invest_2_young_cattle_calc).toBe(62_000_000);
    expect(result.total_investments).toBeCloseTo(71_595_947.56, 2);

    const manual = calculate({ ...state, invest_1_source: "manual", invest_2_source: "manual" });
    expect(manual.total_investments).toBe(state.invest_1_fixed_assets + state.invest_2_young_cattle + state.invest_3_credit);
  });
});
