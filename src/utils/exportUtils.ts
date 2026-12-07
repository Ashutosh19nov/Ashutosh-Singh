import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export function formatINR(value: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatNum(value: number, decimals = 0): string {
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function exportToExcel(filename: string, sheetName: string, rows: object[]) {
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  XLSX.writeFile(wb, `${filename}.xlsx`);
}

export function exportToPDF(
  filename: string,
  title: string,
  subtitle: string,
  headers: string[],
  rows: (string | number)[][]
) {
  const doc = new jsPDF({ orientation: headers.length > 6 ? 'landscape' : 'portrait' });
  doc.setFontSize(14);
  doc.setTextColor(0, 112, 242);
  doc.text('Global Industrial Manufacturing Ltd. (GIM001) — SAP S/4HANA Prototype', 14, 14);
  doc.setFontSize(12);
  doc.setTextColor(29, 45, 62);
  doc.text(title, 14, 22);
  doc.setFontSize(9);
  doc.setTextColor(85, 107, 130);
  doc.text(`${subtitle} · Generated ${new Date().toISOString().split('T')[0]}`, 14, 28);

  autoTable(doc, {
    startY: 33,
    head: [headers],
    body: rows.map((r) => r.map((c) => String(c ?? ''))),
    styles: { fontSize: 8, cellPadding: 2.5 },
    headStyles: { fillColor: [0, 112, 242], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [245, 246, 247] },
  });

  doc.save(`${filename}.pdf`);
}

export type ForecastMethod = 'SMA' | 'WMA' | 'EXPONENTIAL' | 'LINEAR_REG' | 'SEASONAL';

export function computeForecastSeries(
  history: { period: string; actual: number }[],
  method: ForecastMethod,
  horizonPeriods: number
): { period: string; actual: number | null; forecast: number }[] {
  if (history.length === 0) return [];
  const values = history.map((h) => h.actual);
  const result: { period: string; actual: number | null; forecast: number }[] = [];

  // In-sample fitted forecasts + future forecast
  const n = values.length;
  // Precompute linear regression parameters
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  values.forEach((y, x) => {
    sumX += x;
    sumY += y;
    sumXY += x * y;
    sumXX += x * x;
  });
  const slope = (n * sumXY - sumX * sumY) / Math.max(1, n * sumXX - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;

  // Exponential smoothing
  const alpha = 0.35;
  const expSeries: number[] = [values[0]];
  for (let i = 1; i < n; i++) {
    expSeries.push(alpha * values[i - 1] + (1 - alpha) * expSeries[i - 1]);
  }

  for (let i = 0; i < n; i++) {
    let fitted = values[i];
    if (method === 'SMA') {
      const slice = values.slice(Math.max(0, i - 3), i);
      fitted = slice.length > 0 ? slice.reduce((a, b) => a + b, 0) / slice.length : values[i];
    } else if (method === 'WMA') {
      const slice = values.slice(Math.max(0, i - 3), i);
      if (slice.length > 0) {
        const weights = slice.map((_, idx) => idx + 1);
        const wSum = weights.reduce((a, b) => a + b, 0);
        fitted = slice.reduce((acc, v, idx) => acc + v * weights[idx], 0) / wSum;
      }
    } else if (method === 'EXPONENTIAL') {
      fitted = expSeries[i];
    } else if (method === 'LINEAR_REG') {
      fitted = intercept + slope * i;
    } else if (method === 'SEASONAL') {
      const baseTrend = intercept + slope * i;
      const monthIdx = i % 12;
      const seasonalFactor = 1 + 0.16 * Math.sin(((monthIdx + 1) / 12) * Math.PI * 2);
      fitted = baseTrend * seasonalFactor;
    }
    result.push({
      period: history[i].period,
      actual: values[i],
      forecast: Math.max(0, Math.round(fitted)),
    });
  }

  // Future periods
  const lastPeriod = history[n - 1].period;
  const [yrStr, moStr] = lastPeriod.split('-');
  let yr = Number(yrStr) || 2026;
  let mo = Number(moStr) || 11;

  const recent3 = values.slice(-3);
  const smaLast = recent3.reduce((a, b) => a + b, 0) / Math.max(1, recent3.length);
  const wWeights = recent3.map((_, idx) => idx + 1);
  const wSum = wWeights.reduce((a, b) => a + b, 0);
  const wmaLast = recent3.reduce((acc, v, idx) => acc + v * wWeights[idx], 0) / Math.max(1, wSum);
  const expNext = alpha * values[n - 1] + (1 - alpha) * expSeries[n - 1];

  for (let h = 1; h <= horizonPeriods; h++) {
    mo += 1;
    if (mo > 12) {
      mo = 1;
      yr += 1;
    }
    const pLabel = `${yr}-${String(mo).padStart(2, '0')}`;
    const idx = n - 1 + h;
    let pred = smaLast;
    if (method === 'SMA') pred = smaLast;
    else if (method === 'WMA') pred = wmaLast;
    else if (method === 'EXPONENTIAL') pred = expNext + slope * (h - 1) * 0.35;
    else if (method === 'LINEAR_REG') pred = intercept + slope * idx;
    else if (method === 'SEASONAL') {
      const baseTrend = intercept + slope * idx;
      const seasonalFactor = 1 + 0.16 * Math.sin((mo / 12) * Math.PI * 2);
      pred = baseTrend * seasonalFactor;
    }
    result.push({
      period: pLabel,
      actual: null,
      forecast: Math.max(0, Math.round(pred)),
    });
  }

  return result;
}
