import { useState } from "react";
import { MODEL_PERIOD, useCalc } from "@/store/model";
import { KpiCard } from "@/components/KpiCard";
import { Section } from "@/components/Section";
import { fmtMln, fmtPerKg, fmtKg, signClass } from "@/lib/format";
import { TrendingUp, TrendingDown, Coins, Wallet } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Period = "year" | string; // "year" | месяц (например "Янв")

export function DashboardTab() {
  const c = useCalc();
  const [period, setPeriod] = useState<Period>("year");

  const months = c.monthly.filter((m) => m.volume > 0 || m.production_volume > 0 || m.result !== 0);
  const selectedMonth = months.find((m) => m.month === period);
  const periodVolume = selectedMonth?.volume ?? c.total_volume_kg;
  const periodMilkRevenue = selectedMonth?.revenue_milk ?? c.revenue_milk_total;
  const periodMilkPrice = selectedMonth?.effective_price ?? c.avg_milk_price;
  const periodResultProduction = selectedMonth?.result ?? c.result_production;
  const periodAvgRevenuePerKg = selectedMonth?.revenue_per_kg ?? c.avg_revenue_per_kg;
  const periodAvgCostPerKg = selectedMonth?.cost_per_kg ?? c.avg_cost_per_kg;
  const periodMargin = periodAvgRevenuePerKg - periodAvgCostPerKg;
  const marginTone = periodMargin >= 0 ? "positive" : "negative";
  const showRate = (value: number) => periodVolume > 0 ? fmtPerKg(value) : "—";
  const periodLabel = selectedMonth ? `${selectedMonth.month} 2026` : MODEL_PERIOD;
  const avgMargin = c.avg_revenue_per_kg - c.avg_cost_per_kg;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Переключатель периода */}
      <div className="flex justify-end">
          <Select value={selectedMonth?.month ?? "year"} onValueChange={setPeriod}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="Выберите период" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="year" className="font-semibold">{MODEL_PERIOD}</SelectItem>
            {months.map((m) => (
              <SelectItem key={m.month} value={m.month}>
                {m.month} 2026
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* KPI верхний ряд — 4 карточки */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title={`Результат производства · ${periodLabel}`}
          value={fmtMln(periodResultProduction)}
          subtitle={periodVolume > 0 ? `Выручка ${fmtPerKg(periodAvgRevenuePerKg)} − СС ${fmtPerKg(periodAvgCostPerKg)} ₽/кг` : undefined}
          tone={periodResultProduction >= 0 ? "positive" : "negative"}
          icon={periodResultProduction >= 0 ? <TrendingUp size={28}/> : <TrendingDown size={28}/>}
          accent="dashboard"
        />
        {!selectedMonth ? (
          <KpiCard
            title={`Итог после инвестиций · ${MODEL_PERIOD}`}
            value={fmtMln(c.result_after_invest)}
            subtitle={`Инвестиции ${fmtMln(c.total_investments)}`}
            tone={c.result_after_invest >= 0 ? "positive" : "negative"}
            icon={<Wallet size={28}/>}
            accent="dashboard"
          />
        ) : (
          <KpiCard
            title={`Выручка молока · ${periodLabel}`}
            value={fmtMln(periodMilkRevenue)}
            subtitle={periodVolume > 0 ? `Цена ${fmtPerKg(periodMilkPrice)} ₽/кг` : undefined}
            icon={<Wallet size={28}/>}
            accent="dashboard"
          />
        )}
        <KpiCard
          title="Выручка на 1 кг молока"
          value={periodVolume > 0 ? `${fmtPerKg(periodAvgRevenuePerKg)} ₽` : "—"}
          subtitle={`Объём ${fmtKg(periodVolume)} кг`}
          icon={<Coins size={28}/>}
          accent="milk"
        />
        <KpiCard
          title="Полная СС 1 кг"
          value={periodVolume > 0 ? `${fmtPerKg(periodAvgCostPerKg)} ₽` : "—"}
          subtitle={periodVolume > 0 ? `Маржа ${fmtPerKg(periodMargin)} ₽/кг` : undefined}
          tone={periodVolume > 0 ? marginTone : undefined}
          icon={<Coins size={28}/>}
          accent="meat"
        />
      </div>

      {/* Детализация */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Section title={`Детализация выручки на 1 кг · ${periodLabel}`} accent="milk">
          <table className="w-full text-sm">
            <thead className="text-xs uppercase tracking-wider text-muted-foreground">
              <tr className="border-b">
                <th className="py-2 text-left font-medium">Строка</th>
                <th className="py-2 text-right font-medium">руб/кг</th>
              </tr>
            </thead>
            <tbody className="num">
              <Row label={selectedMonth ? `Цена молока (${period})` : "Цена молока (среднегод.)"} value={showRate(periodMilkPrice)} accent="bg-tab-milk" />
              <Row label="Выручка мяса/плем" value={showRate(c.revenue_meat_per_kg)} accent="bg-tab-meat" />
              <Row label="Субсидии" value={showRate(c.subsidies_per_kg)} accent="bg-tab-other" />
              <Row label="Прочие доходы" value={showRate(c.other_revenue_per_kg)} accent="bg-tab-other" />
              <tr className="border-t-2 border-foreground/30 font-bold">
                <td className="py-3">ИТОГО выручка/кг</td>
                <td className="py-3 text-right">{showRate(periodAvgRevenuePerKg)}</td>
              </tr>
            </tbody>
          </table>
        </Section>

        <Section title={`Детализация себестоимости на 1 кг · ${periodLabel}`} accent="meat">
          <table className="w-full text-sm">
            <thead className="text-xs uppercase tracking-wider text-muted-foreground">
              <tr className="border-b">
                <th className="py-2 text-left font-medium">Строка</th>
                <th className="py-2 text-right font-medium">руб/кг</th>
              </tr>
            </thead>
            <tbody className="num">
              <Row label="СС молока 2026 / кг реализации" value={showRate(c.cost_milk_2026)} accent="bg-tab-milk" />
              <Row label="СС мяса/кг молока" value={showRate(c.cost_meat_per_kg)} accent="bg-tab-meat" />
              <Row label="Прочие расходы 2026" value={showRate(c.other_costs_2026)} accent="bg-tab-other" />
              <Row label="Общехозяйственные расходы 2026" value={showRate(c.oxr_per_kg)} accent="bg-tab-other" />
              <tr className="border-t-2 border-foreground/30 font-bold">
                <td className="py-3">ИТОГО СС/кг</td>
                <td className="py-3 text-right">{showRate(periodAvgCostPerKg)}</td>
              </tr>
            </tbody>
          </table>
        </Section>
      </div>

      {/* Помесячный результат */}
      <Section title="Финансовый результат по месяцам, млн ₽" accent="monthly">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs uppercase tracking-wider text-muted-foreground">
              <tr className="border-b">
                <th className="py-2 text-left font-medium">Месяц</th>
                <th className="py-2 text-right font-medium">Объём, кг</th>
                <th className="py-2 text-right font-medium">Цена</th>
                <th className="py-2 text-right font-medium">Маржа/кг</th>
                <th className="py-2 text-right font-medium">Результат</th>
              </tr>
            </thead>
            <tbody className="num">
              {months.map((m) => {
                const isActive = period === m.month;
                return (
                  <tr
                    key={m.month}
                    onClick={() => setPeriod(m.month)}
                    className={
                      "border-b border-border/50 cursor-pointer hover:bg-muted/50 transition-colors " +
                      (isActive ? "bg-muted font-semibold" : "")
                    }
                  >
                    <td className="py-2 font-medium">{m.month}</td>
                    <td className="py-2 text-right">{fmtKg(m.volume)}</td>
                    <td className="py-2 text-right">{m.volume > 0 ? fmtPerKg(m.effective_price) : "—"}</td>
                    <td className={"py-2 text-right " + signClass(m.margin_per_kg)}>{m.volume > 0 ? fmtPerKg(m.margin_per_kg) : "—"}</td>
                    <td className={"py-2 text-right font-semibold " + signClass(m.result)}>{fmtMln(m.result)}</td>
                  </tr>
                );
              })}
              <tr
                onClick={() => setPeriod("year")}
                className={
                  "border-t-2 border-foreground/30 font-bold cursor-pointer hover:bg-muted/50 transition-colors " +
                  (!selectedMonth ? "bg-muted" : "")
                }
              >
                <td className="py-3">{MODEL_PERIOD}</td>
                <td className="py-3 text-right">{fmtKg(c.total_volume_kg)}</td>
                <td className="py-3 text-right">{c.total_volume_kg > 0 ? fmtPerKg(c.avg_milk_price) : "—"}</td>
                <td className={"py-3 text-right " + signClass(avgMargin)}>{c.total_volume_kg > 0 ? fmtPerKg(avgMargin) : "—"}</td>
                <td className={"py-3 text-right " + signClass(c.result_production)}>{fmtMln(c.result_production)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}

function Row({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <tr className="border-b border-border/50">
      <td className="py-2.5">
        <div className="flex items-center gap-2">
          <span className={"h-2 w-2 rounded-full " + accent} />
          <span>{label}</span>
        </div>
      </td>
      <td className="py-2.5 text-right">{value}</td>
    </tr>
  );
}
