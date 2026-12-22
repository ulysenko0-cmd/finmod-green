import { describe, expect, it } from "vitest";
import {
  SOURCE_MEAT_COST,
  SOURCE_MEAT_REVENUE,
  SOURCE_MILK_COST_PER_KG,
  SOURCE_MILK_REVENUE,
  SOURCE_MILK_VOLUME,
  calculate,
  useModel,
} from "@/store/model";

describe("green model source reconciliation", () => {
  it("matches milk volume, revenue and management cost from UPR2", () => {
    const result = calculate(useModel.getState());

    expect(result.total_volume_kg).toBeCloseTo(SOURCE_MILK_VOLUME, 3);
    expect(result.revenue_milk_total).toBeCloseTo(SOURCE_MILK_REVENUE, 2);
    expect(result.cost_milk_2026).toBeCloseTo(SOURCE_MILK_COST_PER_KG, 8);
    expect(result.cost_milk_total).toBeCloseTo(998_410_993.7159591, 2);
  });

  it("keeps the blue monthly pattern and limits source volume to January-September", () => {
    const result = calculate(useModel.getState());
    const activeMonths = result.monthly.filter((month) => month.volume > 0);

    expect(activeMonths).toHaveLength(9);
    expect(result.monthly.slice(9).every((month) => month.volume === 0)).toBe(true);
    expect(activeMonths.reduce((sum, month) => sum + month.volume, 0)).toBeCloseTo(
      SOURCE_MILK_VOLUME,
      3,
    );
    expect(activeMonths.reduce((sum, month) => sum + month.revenue_milk, 0)).toBeCloseTo(
      SOURCE_MILK_REVENUE,
      2,
    );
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
