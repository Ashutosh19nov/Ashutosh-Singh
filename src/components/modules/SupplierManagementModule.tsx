import React, { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useERP } from '../../context/ERPContext';
import { formatINR } from '../../utils/exportUtils';
import { DataTable, KPITile, StatusLabel } from '../ui/ERPPrimitives';

export const SupplierManagementModule: React.FC = () => {
  const { state } = useERP();

  const vendorMetrics = useMemo(() => {
    return state.vendors.map((v) => {
      const pos = state.purchaseOrders.filter((p) => p.vendorCode === v.vendorCode);
      const totalSpend = pos.reduce((s, p) => s + p.totalPoValue, 0);
      const qnCount = state.qualityNotifications.filter((q) => q.vendorCode === v.vendorCode).length;
      const compositeScore = Number(((v.deliveryPerformance * 0.45 + v.qualityPerformance * 0.55) / 1).toFixed(1));
      const riskTier = v.deliveryPerformance < 80 || v.status === 'On Hold' ? 'High Risk' : v.deliveryPerformance < 90 ? 'Moderate Risk' : 'Preferred Partner';
      return { vendor: v, poCount: pos.length, totalSpend, qnCount, compositeScore, riskTier };
    });
  }, [state.purchaseOrders, state.qualityNotifications, state.vendors]);

  const avgDelivery = Number((state.vendors.reduce((s, v) => s + v.deliveryPerformance, 0) / state.vendors.length).toFixed(1));
  const avgQuality = Number((state.vendors.reduce((s, v) => s + v.qualityPerformance, 0) / state.vendors.length).toFixed(1));
  const atRisk = vendorMetrics.filter((m) => m.riskTier === 'High Risk').length;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold text-[#1D2D3E] dark:text-slate-100">
          Supplier Performance &amp; Risk Management
        </h1>
        <p className="text-xs text-[#556B82] dark:text-slate-400">
          Vendor Scorecard, On-Time Delivery Performance, Quality Compliance, Spend Allocation, and Risk Tiering
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <KPITile label="Active Suppliers" value={`${state.vendors.filter((v) => v.status === 'Active').length} / ${state.vendors.length}`} subtext="Approved vendor base" tone="primary" />
        <KPITile label="Avg On-Time Delivery" value={`${avgDelivery}%`} subtext="Weighted supplier OTD" tone={avgDelivery < 90 ? 'warning' : 'success'} />
        <KPITile label="Avg Quality Rating" value={`${avgQuality}%`} subtext="Incoming inspection pass rate" tone="success" />
        <KPITile label="High-Risk / On-Hold Vendors" value={atRisk} subtext="Require corrective action" tone={atRisk > 0 ? 'danger' : 'success'} />
      </div>

      <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-5">
        <h3 className="text-sm font-semibold mb-3">Supplier Delivery vs. Quality Performance (%)</h3>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={vendorMetrics.slice(0, 10).map((m) => ({ name: m.vendor.vendorCode, delivery: m.vendor.deliveryPerformance, quality: m.vendor.qualityPerformance }))}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E9EE" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis domain={[60, 100]} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="delivery" name="Delivery OTD %" fill="#0070F2" radius={[3, 3, 0, 0]} />
              <Bar dataKey="quality" name="Quality Pass %" fill="#16A34A" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <DataTable
        data={vendorMetrics}
        searchPlaceholder="Search Vendor Code, Name, Risk Tier..."
        searchFilter={(m, q) =>
          m.vendor.vendorCode.toLowerCase().includes(q) ||
          m.vendor.name.toLowerCase().includes(q) ||
          m.riskTier.toLowerCase().includes(q)
        }
        columns={[
          { key: 'code', header: 'Vendor', render: (m) => <div><div className="font-mono text-xs font-semibold text-[#0070F2]">{m.vendor.vendorCode}</div><div className="text-xs font-medium">{m.vendor.name}</div></div> },
          { key: 'lt', header: 'Lead Time', align: 'right', render: (m) => <span className="font-mono text-xs">{m.vendor.leadTimeDays}d</span> },
          { key: 'del', header: 'Delivery %', align: 'right', sortValue: (m) => m.vendor.deliveryPerformance, render: (m) => <span className="font-mono text-xs">{m.vendor.deliveryPerformance}%</span> },
          { key: 'qual', header: 'Quality %', align: 'right', sortValue: (m) => m.vendor.qualityPerformance, render: (m) => <span className="font-mono text-xs">{m.vendor.qualityPerformance}%</span> },
          { key: 'spend', header: 'PO Spend', align: 'right', sortValue: (m) => m.totalSpend, render: (m) => <span className="font-mono text-xs">{formatINR(m.totalSpend)} ({m.poCount} POs)</span> },
          { key: 'score', header: 'Composite', align: 'right', sortValue: (m) => m.compositeScore, render: (m) => <span className="font-mono text-xs font-semibold">{m.compositeScore}</span> },
          { key: 'risk', header: 'Risk Tier', render: (m) => <StatusLabel status={m.riskTier} /> },
        ]}
      />
    </div>
  );
};
