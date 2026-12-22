import { describe, expect, it } from "vitest";
import {
  SOURCE_MEAT_COST,
  SOURCE_MEAT_REVENUE,
  SOURCE_MILK_COST_PER_KG,
  calculate,
  useModel,
} from "@/store/model";

describe("green model source reconciliation", () => {
  it("matches full-year milk volume and revenue from the blue model and keeps the UPR2 unit cost", () => {
    const result = calculate(useModel.getState());

    expect(result.total_volume_kg).toBeCloseTo(35_960_568.157, 3);
    expect(result.total_production_kg).toBeCloseTo(36_882_634.00717949, 3);
    expect(result.revenue_milk_total).toBeCloseTo(1_359_646_377.02, 2);
    expect(result.cost_milk_2026).toBeCloseTo(SOURCE_MILK_COST_PER_KG, 8);
    expect(result.cost_milk_total).toBeCloseTo(1_323_451_958.29, 2);
    expect(result.revenue_milk_total - result.cost_milk_total).toBeCloseTo(36_194_418.73, 2);
  });

  it("includes all months and keeps the blue fourth-quarter prices and volumes", () => {
    const result = calculate(useModel.getState());
    const [october, november, december] = result.monthly.slice(9);

    expect(result.monthly.filter((month) => month.volume > 0)).toHaveLength(12);
    expect(october.volume).toBeCloseTo(2_953_000, 2);
    expect(october.revenue_milk).toBeCloseTo(113_323_604.86, 2);
    expect(november.effective_price).toBeCloseTo(38.73, 2);
    expect(november.volume).toBeCloseTo(2_892_000, 2);
    expect(december.effective_price).toBeCloseTo(40.20, 2);
    expect(december.volume).toBeCloseTo(2_988_400, 2);
    expect(result.monthly.reduce((sum, month) => sum + month.milk_cost_total, 0))
      .toBeCloseTo(result.cost_milk_total, 2);
  });

  it("matches all meat and breeding-stock totals from UPR2", () => {
    const result = calculate(useModel.getState());

    expect(result.revenue_meat_total).toBeCloseTo(SOURCE_MEAT_REVENUE, 2);
    expect(result.cost_meat_total).toBeCloseTo(SOURCE_MEAT_COST, 2);
    expect(result.meatRows.reduce((sum, row) => sum + row.volume_kg, 0)).toBeCloseTo(
      985_444,
      3,
    );
  });

  it("keeps milk unit cost responsive to production changes", () => {
    const state = useModel.getState();
    const baseline = calculate(state);
    const lowerYield = calculate({
      ...state,
      milk_yield_per_head: state.milk_yield_per_head * 0.9,
    });

    expect(lowerYield.cost_milk_2026).toBeGreaterThan(baseline.cost_milk_2026);
    expect(lowerYield.feed_cost_milk_2026_total).toBeCloseTo(
      baseline.feed_cost_milk_2026_total,
      2,
    );
  });

  it("keeps the factor bridge reconciled", () => {
    const result = calculate(useModel.getState());
    const factorTotal = result.factors.reduce((sum, factor) => sum + factor.value, 0);

    expect(factorTotal).toBeCloseTo(result.result_production, 2);
  });
});
