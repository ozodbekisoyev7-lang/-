import { RotateCcw } from 'lucide-react';
import { DEFAULT_ASSUMPTIONS } from '../data/initialData';
import type { TranslationDict } from '../i18n/translations';
import type { Assumptions, RouteTrip } from '../types/pharma';

interface ReportsViewProps {
  t: TranslationDict;
  assumptions: Assumptions;
  trips: RouteTrip[];
  completedOrdersCount: number;
  blockedExpiredCount: number;
  onUpdateAssumption: <K extends keyof Assumptions>(key: K, value: number) => void;
  onResetAssumptions: () => void;
}

function GroupedBarChart({
  title,
  manualValue,
  autoValue,
  manualLabel,
  autoLabel,
  unit,
}: {
  title: string;
  manualValue: number;
  autoValue: number;
  manualLabel: string;
  autoLabel: string;
  unit: string;
}) {
  const maxVal = Math.max(manualValue, autoValue, 1);
  const manualH = Math.max(12, Math.round((manualValue / maxVal) * 112));
  const autoH = Math.max(12, Math.round((autoValue / maxVal) * 112));

  return (
    <div className="bg-white border border-[#D5E0D9] rounded-xl p-4 flex flex-col shadow-xs">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h3 className="text-[13px] font-bold text-[#10211B]">{title}</h3>
        <span className="w-5 h-0.5 bg-[#C6922B] rounded-full shrink-0" aria-hidden="true" />
      </div>
      <div className="relative flex-1 flex items-end justify-center gap-10 h-[152px] pt-6 pb-0 border-b border-[#CBD8CF]">
        {/* Subtle horizontal chart guide lines */}
        <div className="pointer-events-none absolute inset-x-0 top-6 bottom-0 flex flex-col justify-between">
          <div className="border-t border-dashed border-[#E6EEE8]" />
          <div className="border-t border-dashed border-[#E6EEE8]" />
          <div className="border-t border-dashed border-[#E6EEE8]" />
        </div>

        <div className="relative z-10 flex flex-col items-center justify-end gap-1.5 w-20">
          <span className="font-mono text-[12px] font-semibold text-[#5E736A] tabular-nums whitespace-nowrap">
            {manualValue.toLocaleString()} {unit}
          </span>
          <div
            className="w-12 rounded-t-[5px] bg-[#91A69C] transition-all duration-200"
            style={{ height: `${manualH}px` }}
          />
        </div>

        <div className="relative z-10 flex flex-col items-center justify-end gap-1.5 w-20">
          <span className="font-mono text-[12px] font-bold text-[#0B3D2E] tabular-nums whitespace-nowrap">
            {autoValue.toLocaleString()} {unit}
          </span>
          <div className="w-12 flex flex-col overflow-hidden rounded-t-[5px]">
            <div className="h-[3px] w-full bg-[#C6922B]" />
            <div
              className="w-full bg-[#0B3D2E] transition-all duration-200"
              style={{ height: `${Math.max(9, autoH - 3)}px` }}
            />
          </div>
        </div>
      </div>
      <div className="flex justify-center gap-10 pt-2.5 text-[12px] text-[#435A51]">
        <span className="w-20 text-center">{manualLabel}</span>
        <span className="w-20 text-center font-bold text-[#0B3D2E]">
          {autoLabel}
        </span>
      </div>
    </div>
  );
}

export function ReportsView({
  t,
  assumptions,
  trips,
  completedOrdersCount,
  blockedExpiredCount,
  onUpdateAssumption,
  onResetAssumptions,
}: ReportsViewProps) {
  const autoDistanceKm = Number(
    trips.reduce((s, tr) => s + tr.distanceKm, 0).toFixed(1),
  );
  const manualDistanceKm = Number((autoDistanceKm * 1.28).toFixed(1));

  const autoFuelCost = trips.reduce((s, tr) => s + tr.fuelCostUzs, 0);
  const manualFuelCost = Math.round(autoFuelCost * 1.28);

  const avgFill =
    trips.length > 0
      ? Math.round(trips.reduce((s, tr) => s + tr.fillPercent, 0) / trips.length)
      : 0;
  const manualFill = Math.max(40, Math.round(avgFill * 0.78));

  const manualLaborCost = Math.round(assumptions.manualStaffHourlyUzs * 8 * 16);
  const autoLaborCost = Math.round(assumptions.manualStaffHourlyUzs * 8 * 10);

  const manualOrdersPerHr = Math.max(
    1,
    Math.round((3600 / Math.max(10, assumptions.manualPickSecPerOrder)) * 4),
  );
  const autoOrdersPerHr = Math.max(
    1,
    Math.round((3600 / Math.max(5, assumptions.autoPickSecPerOrder)) * 4),
  );

  const compareRows = [
    {
      label: t.reports.metrics.pickTime,
      manual: `${assumptions.manualPickSecPerOrder} s`,
      auto: `${assumptions.autoPickSecPerOrder} s`,
      diff: `-${Math.round(
        ((assumptions.manualPickSecPerOrder - assumptions.autoPickSecPerOrder) /
          Math.max(1, assumptions.manualPickSecPerOrder)) *
          100,
      )}%`,
    },
    {
      label: t.reports.metrics.ordersPerHour,
      manual: `${manualOrdersPerHr}`,
      auto: `${autoOrdersPerHr}`,
      diff: `+${Math.round(
        ((autoOrdersPerHr - manualOrdersPerHr) / Math.max(1, manualOrdersPerHr)) * 100,
      )}%`,
    },
    {
      label: t.reports.metrics.dailyDistance,
      manual: `${manualDistanceKm} ${t.transport.units.km}`,
      auto: `${autoDistanceKm} ${t.transport.units.km}`,
      diff: `-${(manualDistanceKm - autoDistanceKm).toFixed(1)} km`,
    },
    {
      label: t.reports.metrics.fuelCost,
      manual: `${manualFuelCost.toLocaleString()} ${t.transport.units.uzs}`,
      auto: `${autoFuelCost.toLocaleString()} ${t.transport.units.uzs}`,
      diff: `-${(manualFuelCost - autoFuelCost).toLocaleString()}`,
    },
    {
      label: t.reports.metrics.fillRate,
      manual: `${manualFill}%`,
      auto: `${avgFill}%`,
      diff: `+${avgFill - manualFill}%`,
    },
    {
      label: t.reports.metrics.errorCount,
      manual: `${assumptions.manualErrorRatePct.toFixed(1)}`,
      auto: `${assumptions.autoErrorRatePct.toFixed(1)}`,
      diff: `-${(assumptions.manualErrorRatePct - assumptions.autoErrorRatePct).toFixed(1)}`,
    },
    {
      label: t.reports.metrics.laborCost,
      manual: `${manualLaborCost.toLocaleString()} ${t.transport.units.uzs}`,
      auto: `${autoLaborCost.toLocaleString()} ${t.transport.units.uzs}`,
      diff: `-${(manualLaborCost - autoLaborCost).toLocaleString()}`,
    },
  ];

  const numericFields: Array<{
    key: keyof Assumptions;
    label: string;
    step?: number;
  }> = [
    { key: 'dieselPriceUzs', label: t.reports.fields.dieselPrice, step: 100 },
    { key: 'petrolPriceUzs', label: t.reports.fields.petrolPrice, step: 100 },
    { key: 'cngPriceUzs', label: t.reports.fields.cngPrice, step: 100 },
    { key: 'robotSpeedPxPerSec', label: t.reports.fields.robotSpeed, step: 5 },
    { key: 'avgTruckSpeedKmh', label: t.reports.fields.truckSpeed, step: 2 },
    { key: 'manualPickSecPerOrder', label: t.reports.fields.manualPickSec, step: 5 },
    { key: 'autoPickSecPerOrder', label: t.reports.fields.autoPickSec, step: 2 },
    { key: 'manualErrorRatePct', label: t.reports.fields.manualErrorPct, step: 0.1 },
    { key: 'autoErrorRatePct', label: t.reports.fields.autoErrorPct, step: 0.1 },
    { key: 'manualStaffHourlyUzs', label: t.reports.fields.staffHourly, step: 1000 },
    { key: 'nearExpiryDays', label: t.reports.fields.nearExpiryDays, step: 5 },
    { key: 'lowStockThreshold', label: t.reports.fields.lowStock, step: 5 },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-[22px] font-bold tracking-tight text-[#10211B]">
          {t.reports.title}
        </h1>
        <p className="text-[13.5px] text-[#435A51]">{t.reports.subtitle}</p>
      </div>

      {/* Top KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="bg-white border border-[#D5E0D9] rounded-xl p-3.5 shadow-xs">
          <p className="text-[11.5px] text-[#5E736A]">{t.reports.kpi.avgPickTime}</p>
          <p className="font-mono font-bold text-[20px] text-[#10211B] tabular-nums mt-1">
            {assumptions.autoPickSecPerOrder} s
          </p>
        </div>
        <div className="bg-white border border-[#D5E0D9] rounded-xl p-3.5 shadow-xs">
          <p className="text-[11.5px] text-[#5E736A]">{t.reports.kpi.totalDistance}</p>
          <p className="font-mono font-bold text-[20px] text-[#10211B] tabular-nums mt-1">
            {autoDistanceKm} {t.transport.units.km}
          </p>
        </div>
        <div className="bg-white border border-[#D5E0D9] rounded-xl p-3.5 shadow-xs">
          <p className="text-[11.5px] text-[#5E736A]">{t.reports.kpi.avgFill}</p>
          <p className="font-mono font-bold text-[20px] text-[#0B3D2E] tabular-nums mt-1">
            {avgFill}%
          </p>
        </div>
        <div className="bg-white border border-[#D5E0D9] rounded-xl p-3.5 shadow-xs">
          <p className="text-[11.5px] text-[#5E736A]">{t.reports.kpi.fuelCost}</p>
          <p className="font-mono font-bold text-[18px] text-[#10211B] tabular-nums mt-1">
            {Math.round(autoFuelCost / 1000)}k {t.transport.units.uzs}
          </p>
        </div>
        <div className="bg-white border border-[#D5E0D9] border-t-2 border-t-[#C6922B] rounded-xl p-3.5 col-span-2 md:col-span-1 shadow-xs">
          <p className="text-[11.5px] text-[#5E736A]">{t.reports.kpi.errorsPrevented}</p>
          <p className="font-mono font-bold text-[20px] text-[#0B3D2E] tabular-nums mt-1">
            {blockedExpiredCount + Math.max(0, Math.round(completedOrdersCount * 0.1))}
          </p>
        </div>
      </div>

      {/* Grouped Comparison Charts */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <GroupedBarChart
          title={t.reports.charts.pickTimeTitle}
          manualValue={assumptions.manualPickSecPerOrder}
          autoValue={assumptions.autoPickSecPerOrder}
          manualLabel={t.reports.charts.manualLabel}
          autoLabel={t.reports.charts.autoLabel}
          unit="s"
        />
        <GroupedBarChart
          title={t.reports.charts.costBreakdownTitle}
          manualValue={Math.round((manualFuelCost + manualLaborCost) / 1000)}
          autoValue={Math.round((autoFuelCost + autoLaborCost) / 1000)}
          manualLabel={t.reports.charts.manualLabel}
          autoLabel={t.reports.charts.autoLabel}
          unit="k"
        />
        <GroupedBarChart
          title={t.reports.charts.errorsTitle}
          manualValue={assumptions.manualErrorRatePct}
          autoValue={assumptions.autoErrorRatePct}
          manualLabel={t.reports.charts.manualLabel}
          autoLabel={t.reports.charts.autoLabel}
          unit=""
        />
      </div>

      {/* Comparison Table */}
      <div className="bg-white border border-[#D5E0D9] rounded-xl overflow-hidden shadow-xs">
        <div className="px-4 py-3 border-b border-[#E2EAE4] bg-[#F8FBF9]">
          <h2 className="text-[14px] font-bold text-[#10211B]">
            {t.reports.compareTitle}
          </h2>
          <p className="text-[12px] text-[#5E736A]">{t.reports.compareSubtitle}</p>
        </div>
        <div className="overflow-x-auto custom-scroll">
          <table className="w-full text-left border-collapse min-w-[540px]">
            <thead>
              <tr className="border-b border-[#D5E0D9] bg-[#EEF4F0] text-[12px] font-semibold text-[#2F473E]">
                <th className="py-2.5 px-4">—</th>
                <th className="py-2.5 px-4 text-right">{t.reports.manualCol}</th>
                <th className="py-2.5 px-4 text-right">{t.reports.autoCol}</th>
                <th className="py-2.5 px-4 text-right">{t.reports.diffCol}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6EDE8] text-[13px]">
              {compareRows.map((row) => (
                <tr key={row.label} className="hover:bg-[#F4F8F5] transition-colors">
                  <td className="py-2.5 px-4 font-medium text-[#10211B]">{row.label}</td>
                  <td className="py-2.5 px-4 font-mono tabular-nums text-right text-[#5E736A]">
                    {row.manual}
                  </td>
                  <td className="py-2.5 px-4 font-mono tabular-nums text-right font-bold text-[#0B3D2E]">
                    {row.auto}
                  </td>
                  <td className="py-2.5 px-4 font-mono tabular-nums text-right font-semibold text-[#9A6D14]">
                    {row.diff}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Editable Assumptions Form */}
      <section className="girih-light-bg border border-[#D5E0D9] rounded-xl p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-[14px] font-bold text-[#10211B]">
              {t.reports.assumptionsTitle}
            </h2>
            <p className="text-[12px] text-[#435A51]">
              {t.reports.assumptionsSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onResetAssumptions}
            className="h-9 px-3.5 rounded-lg border border-[#C9D6CE] bg-white text-[12px] font-semibold text-[#10211B] hover:bg-[#EAF2EE] inline-flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#0B3D2E]" />
            {t.reports.resetDefaults}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {numericFields.map((field) => (
            <label key={field.key} className="block space-y-1">
              <span className="text-[12px] font-medium text-[#2F473E] block truncate">
                {field.label}
              </span>
              <input
                type="number"
                step={field.step ?? 1}
                min={0}
                value={assumptions[field.key]}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (Number.isFinite(val) && val >= 0) {
                    onUpdateAssumption(field.key, val);
                  } else {
                    onUpdateAssumption(field.key, DEFAULT_ASSUMPTIONS[field.key]);
                  }
                }}
                className="w-full h-9 px-3 text-[13px] font-mono tabular-nums bg-white border border-[#C9D6CE] text-[#10211B] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6922B]"
              />
            </label>
          ))}
        </div>
      </section>
    </div>
  );
}
