import React, { useMemo, useRef, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import * as XLSX from 'xlsx';
import { Download, Upload } from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import { computeForecastSeries, ForecastMethod, formatNum } from '../../utils/exportUtils';
import { KPITile } from '../ui/ERPPrimitives';

const HORIZON_MAP = {
  '7D': { label: '7 Days', periods: 1 },
  '30D': { label: '30 Days (1 Mo)', periods: 1 },
  '90D': { label: '90 Days (3 Mo)', periods: 3 },
  '6M': { label: '6 Months', periods: 6 },
  '12M': { label: '12 Months', periods: 12 },
} as const;

export const DemandPlanningModule: React.FC = () => {
  const { state, addDemandPoints, notify } = useERP();
  const availableSkus = useMemo(
    () => Array.from(new Set(state.demandHistory.map((d) => d.materialNumber))),
    [state.demandHistory]
  );

  const [selectedSku, setSelectedSku] = useState(availableSkus[0] ?? 'MAT-3001');
  const [method, setMethod] = useState<ForecastMethod>('SEASONAL');
  const [horizon, setHorizon] = useState<keyof typeof HORIZON_MAP>('6M');
  const fileRef = useRef<HTMLInputElement>(null);

  const skuHistory = useMemo(() => {
    const pts = state.demandHistory
      .filter((d) => d.materialNumber === selectedSku)
      .sort((a, b) => a.period.localeCompare(b.period))
      .map((d) => ({ period: d.period, actual: d.actualDemand }));
    return pts;
  }, [selectedSku, state.demandHistory]);

  const series = useMemo(
    () => computeForecastSeries(skuHistory, method, HORIZON_MAP[horizon].periods),
    [horizon, method, skuHistory]
  );

  const metrics = useMemo(() => {
    const historicalPts = series.filter((s) => s.actual !== null);
    const futurePts = series.filter((s) => s.actual === null);
    let absPctErr = 0;
    let absDiff = 0;
    historicalPts.forEach((p) => {
      const a = p.actual ?? 1;
      absDiff += Math.abs(a - p.forecast);
      absPctErr += Math.abs(a - p.forecast) / Math.max(1, a);
    });
    const mape = (absPctErr / Math.max(1, historicalPts.length)) * 100;
    const accuracy = Math.max(0, Number((100 - mape).toFixed(1)));
    const mad = Math.round(absDiff / Math.max(1, historicalPts.length));
    const lastHist = historicalPts[historicalPts.length - 1];
    const variancePct = lastHist && lastHist.actual
      ? Number((((lastHist.actual - lastHist.forecast) / lastHist.actual) * 100).toFixed(1))
      : 0;
    const totalFuture = futurePts.reduce((s, p) => s + p.forecast, 0);
    const totalHist = historicalPts.reduce((s, p) => s + (p.actual ?? 0), 0);
    return { accuracy, mad, variancePct, totalFuture, totalHist, futurePts };
  }, [series]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf);
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);
      const parsed = rows
        .map((r) => ({
          period: String(r.period ?? r.Period ?? r.Month ?? '').trim(),
          actualDemand: Number(r.actualDemand ?? r.demand ?? r.Demand ?? r.Actual ?? 0),
        }))
        .filter((r) => r.period && !Number.isNaN(r.actualDemand) && r.actualDemand >= 0);
      if (parsed.length < 3) {
        notify('error', 'Invalid File Format', 'Include at least 3 rows with columns: period (YYYY-MM), actualDemand.');
        return;
      }
      addDemandPoints(selectedSku, parsed);
    } catch {
      notify('error', 'Upload Failed', 'Unable to parse CSV/Excel file.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const downloadSampleCSV = () => {
    const csv = ['period,actualDemand', ...skuHistory.map((h) => `${h.period},${h.actual}`)].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedSku}_demand_template.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-[#1D2D3E] dark:text-slate-100">
            Demand Planning &amp; Statistical Forecasting
          </h1>
          <p className="text-xs text-[#556B82] dark:text-slate-400">
            Compare Moving Average, Exponential Smoothing, Linear Regression, and Seasonal models across 7D–12M horizons or upload custom CSV/Excel history
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input ref={fileRef} type="file" accept=".csv,.xlsx,.xls" onChange={handleFileUpload} className="hidden" />
          <button
            type="button"
            onClick={downloadSampleCSV}
            className="px-3 py-1.5 text-xs border border-[#D9E0E6] dark:border-slate-700 rounded hover:border-[#0070F2] inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /><span>Sample CSV</span>
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="px-3 py-1.5 text-xs bg-[#0070F2] text-white rounded hover:bg-[#0058C4] inline-flex items-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5" /><span>Upload CSV / Excel</span>
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-4 flex flex-wrap items-center gap-4 text-xs">
        <div>
          <label className="block text-[#556B82] mb-1">Target SKU</label>
          <select value={selectedSku} onChange={(e) => setSelectedSku(e.target.value)} className="px-3 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono">
            {availableSkus.map((s) => {
              const m = state.materials.find((x) => x.materialNumber === s);
              return <option key={s} value={s}>{s} · {m?.description ?? ''}</option>;
            })}
          </select>
        </div>
        <div>
          <label className="block text-[#556B82] mb-1">Forecasting Model</label>
          <select value={method} onChange={(e) => setMethod(e.target.value as ForecastMethod)} className="px-3 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950">
            <option value="SMA">Simple Moving Average (SMA-3)</option>
            <option value="WMA">Weighted Moving Average (WMA)</option>
            <option value="EXPONENTIAL">Exponential Smoothing (α=0.35)</option>
            <option value="LINEAR_REG">Linear Regression Trend</option>
            <option value="SEASONAL">Seasonal Trend Decomposition</option>
          </select>
        </div>
        <div>
          <label className="block text-[#556B82] mb-1">Forecast Horizon</label>
          <div className="flex gap-1 p-0.5 bg-[#F5F6F7] dark:bg-slate-950 rounded border border-[#D9E0E6] dark:border-slate-800">
            {(Object.keys(HORIZON_MAP) as (keyof typeof HORIZON_MAP)[]).map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => setHorizon(h)}
                className={`px-2.5 py-1 rounded text-xs font-medium ${horizon === h ? 'bg-[#0070F2] text-white' : 'text-[#556B82]'}`}
              >
                {h}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <KPITile label="Forecast Accuracy (1 - MAPE)" value={`${metrics.accuracy}%`} subtext={`Model: ${method}`} tone="primary" />
        <KPITile label="Mean Absolute Deviation" value={formatNum(metrics.mad)} subtext="Units per period" />
        <KPITile label="Last Period Demand Variance" value={`${metrics.variancePct > 0 ? '+' : ''}${metrics.variancePct}%`} subtext="Actual vs Fitted" tone={Math.abs(metrics.variancePct) > 12 ? 'warning' : 'success'} />
        <KPITile label={`Projected Demand (${HORIZON_MAP[horizon].label})`} value={formatNum(metrics.totalFuture)} subtext={`Hist Total: ${formatNum(metrics.totalHist)}`} />
      </div>

      <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-5">
        <h3 className="text-sm font-semibold mb-4">Historical Actual vs. Statistical Forecast ({selectedSku})</h3>
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={series}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E9EE" />
              <XAxis dataKey="period" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="actual" name="Historical Actual" stroke="#1D2D3E" strokeWidth={2} dot={{ r: 3 }} connectNulls={false} />
              <Line type="monotone" dataKey="forecast" name="Forecasted Demand" stroke="#0070F2" strokeWidth={2.5} strokeDasharray="5 3" dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
