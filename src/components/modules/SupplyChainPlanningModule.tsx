import React, { useMemo, useState } from 'react';
import { Play, SlidersHorizontal } from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import { formatINR, formatNum } from '../../utils/exportUtils';
import { DataTable, KPITile, StatusLabel, SubTabBar } from '../ui/ERPPrimitives';

export const SupplyChainPlanningModule: React.FC = () => {
  const { state, activeSubTab, runMRP } = useERP();
  const [tab, setTab] = useState<'mrp' | 'matching' | 'scenarios'>(
    activeSubTab === 'scenarios' ? 'scenarios' : 'mrp'
  );
  const [singleSku, setSingleSku] = useState('');
  const [lastRunSummary, setLastRunSummary] = useState<{ shortages: number; prsCreated: number } | null>(null);

  // What-If Scenario Simulator State
  const [demandIncreasePct, setDemandIncreasePct] = useState(20);
  const [supplierDelayDays, setSupplierDelayDays] = useState(5);
  const [transportDisruptionPct, setTransportDisruptionPct] = useState(15);
  const [rawMaterialShortagePct, setRawMaterialShortagePct] = useState(10);
  const [procurementInflationPct, setProcurementInflationPct] = useState(8);

  const mrpRows = useMemo(() => {
    return state.materials.map((mat) => {
      const inv = state.inventory.find((i) => i.materialNumber === mat.materialNumber);
      const stock = inv?.unrestrictedStock ?? 0;
      const openPo = state.purchaseOrders
        .filter((p) => p.materialNumber === mat.materialNumber && p.releaseStatus !== 'Fully Received')
        .reduce((s, p) => s + (p.quantity - p.receivedQuantity), 0);
      const openPr = state.purchaseRequisitions
        .filter((r) => r.materialNumber === mat.materialNumber && !r.linkedPoNumber && r.approvalStatus !== 'Rejected')
        .reduce((s, r) => s + r.quantity, 0);
      const prodDemand = state.productionOrders
        .filter((po) => po.status !== 'Completed')
        .reduce((s, po) => {
          const c = po.componentsRequired.find((x) => x.materialNumber === mat.materialNumber);
          return s + (c ? Math.max(0, c.requiredQty - c.issuedQty) : 0);
        }, 0);
      const forecast30d = Math.round(mat.dailyDemandAvg * 30);
      const grossReq = forecast30d + prodDemand + mat.safetyStock;
      const netAvailable = stock + openPo + openPr;
      const netShortage = Math.max(0, grossReq - netAvailable);
      return {
        mat,
        stock,
        openPo,
        openPr,
        prodDemand,
        forecast30d,
        netShortage,
        status: netAvailable < mat.reorderLevel ? 'MRP Shortage' : netShortage > 0 ? 'Replenish Soon' : 'Balanced',
      };
    });
  }, [state.inventory, state.materials, state.productionOrders, state.purchaseOrders, state.purchaseRequisitions]);

  const scenarioImpact = useMemo(() => {
    const baseServiceLevel = 96.2;
    const baseInvVal = mrpRows.reduce((s, r) => s + r.stock * r.mat.standardPrice, 0);
    const baseProcCost = state.purchaseOrders.reduce((s, p) => s + p.totalPoValue, 0);
    const baseOtd = 88.5;

    const serviceDrop =
      demandIncreasePct * 0.14 +
      supplierDelayDays * 0.65 +
      transportDisruptionPct * 0.22 +
      rawMaterialShortagePct * 0.35;
    const simServiceLevel = Math.max(55, Number((baseServiceLevel - serviceDrop).toFixed(1)));
    const simOtd = Math.max(50, Number((baseOtd - supplierDelayDays * 0.9 - transportDisruptionPct * 0.38).toFixed(1)));
    const simProcCost = Math.round(baseProcCost * (1 + procurementInflationPct / 100) * (1 + demandIncreasePct / 200));
    const simBufferNeeded = Math.round(baseInvVal * (demandIncreasePct / 100 + supplierDelayDays * 0.015));

    const atRiskSkus = mrpRows.filter(
      (r) => r.stock < r.mat.reorderLevel * (1 + demandIncreasePct / 100) + r.mat.dailyDemandAvg * supplierDelayDays
    ).length;

    return { baseServiceLevel, simServiceLevel, baseOtd, simOtd, baseProcCost, simProcCost, simBufferNeeded, atRiskSkus };
  }, [demandIncreasePct, mrpRows, procurementInflationPct, rawMaterialShortagePct, state.purchaseOrders, supplierDelayDays, transportDisruptionPct]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold text-[#1D2D3E] dark:text-slate-100">
          Supply Chain Planning &amp; MRP Engine
        </h1>
        <p className="text-xs text-[#556B82] dark:text-slate-400">
          Material Requirements Planning (MD01 / MD02), Supply-Demand Netting, and What-If Disruption Scenario Simulation
        </p>
      </div>

      <SubTabBar
        tabs={[
          { id: 'mrp', label: 'MRP Run & Net Requirements', tcode: 'MD01 / MD02' },
          { id: 'matching', label: 'Supply-Demand Matching' },
          { id: 'scenarios', label: 'What-If Scenario Simulator' },
        ]}
        active={tab}
        onChange={(id) => setTab(id as typeof tab)}
      />

      {tab === 'mrp' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <button
                type="button"
                onClick={() => setLastRunSummary(runMRP())}
                className="px-4 py-2 bg-[#0070F2] text-white font-medium rounded hover:bg-[#0058C4] inline-flex items-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Run Total Plant MRP (MD01)</span>
              </button>
              <div className="flex items-center gap-1.5">
                <select
                  value={singleSku}
                  onChange={(e) => setSingleSku(e.target.value)}
                  className="px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
                >
                  <option value="">Select Material for MD02...</option>
                  {state.materials.map((m) => (
                    <option key={m.materialNumber} value={m.materialNumber}>
                      {m.materialNumber} · {m.description}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!singleSku}
                  onClick={() => singleSku && setLastRunSummary(runMRP(singleSku))}
                  className="px-3 py-1.5 border border-[#0070F2] text-[#0070F2] rounded hover:bg-[#EBF5FF] disabled:opacity-40"
                >
                  Run Single-Item (MD02)
                </button>
              </div>
            </div>
            {lastRunSummary && (
              <div className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
                Last MRP Result: {lastRunSummary.shortages} shortages detected · {lastRunSummary.prsCreated} PRs auto-generated
              </div>
            )}
          </div>

          <DataTable
            data={mrpRows}
            searchPlaceholder="Search Material, Status..."
            searchFilter={(r, q) =>
              r.mat.materialNumber.toLowerCase().includes(q) ||
              r.mat.description.toLowerCase().includes(q) ||
              r.status.toLowerCase().includes(q)
            }
            columns={[
              { key: 'mat', header: 'Material', render: (r) => <div><div className="font-mono text-xs font-semibold text-[#0070F2]">{r.mat.materialNumber}</div><div className="text-[11px] text-[#556B82]">{r.mat.description}</div></div> },
              { key: 'stk', header: 'Stock', align: 'right', render: (r) => <span className="font-mono text-xs">{r.stock} {r.mat.baseUom}</span> },
              { key: 'open', header: 'Open PO / PR', align: 'right', render: (r) => <span className="font-mono text-xs">{r.openPo} / {r.openPr}</span> },
              { key: 'dem', header: '30d Fcst + Prod Req', align: 'right', render: (r) => <span className="font-mono text-xs">{r.forecast30d} + {r.prodDemand}</span> },
              { key: 'short', header: 'Net Shortage', align: 'right', sortValue: (r) => r.netShortage, render: (r) => <span className={`font-mono text-xs font-semibold ${r.netShortage > 0 ? 'text-red-600' : 'text-emerald-600'}`}>{r.netShortage}</span> },
              { key: 'st', header: 'MRP Signal', render: (r) => <StatusLabel status={r.status} /> },
            ]}
          />
        </div>
      )}

      {tab === 'matching' && (
        <DataTable
          data={mrpRows.filter((r) => r.netShortage > 0 || r.openPo > 0 || r.prodDemand > 0)}
          columns={[
            { key: 'mat', header: 'Material', render: (r) => <span className="font-mono text-xs font-semibold text-[#0070F2]">{r.mat.materialNumber} · {r.mat.description}</span> },
            { key: 'sup', header: 'Total Supply (Stock + PO + PR)', align: 'right', render: (r) => <span className="font-mono text-xs">{r.stock + r.openPo + r.openPr}</span> },
            { key: 'dem', header: 'Total Demand (Fcst + Prod + SS)', align: 'right', render: (r) => <span className="font-mono text-xs">{r.forecast30d + r.prodDemand + r.mat.safetyStock}</span> },
            { key: 'lt', header: 'Lead Time', align: 'right', render: (r) => <span className="font-mono text-xs">{r.mat.leadTimeDays} days</span> },
            { key: 'st', header: 'Match Health', render: (r) => <StatusLabel status={r.status} /> },
          ]}
        />
      )}

      {tab === 'scenarios' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-5 space-y-4 text-xs">
            <div className="flex items-center gap-2 border-b pb-2.5">
              <SlidersHorizontal className="w-4 h-4 text-[#0070F2]" />
              <h3 className="text-sm font-semibold">Supply Chain Disruption Parameters</h3>
            </div>
            <div>
              <div className="flex justify-between mb-1"><span>Demand Surge</span><strong className="font-mono">+{demandIncreasePct}%</strong></div>
              <input type="range" min={0} max={60} value={demandIncreasePct} onChange={(e) => setDemandIncreasePct(Number(e.target.value))} className="w-full" />
            </div>
            <div>
              <div className="flex justify-between mb-1"><span>Supplier Lead-Time Delay</span><strong className="font-mono">+{supplierDelayDays} days</strong></div>
              <input type="range" min={0} max={21} value={supplierDelayDays} onChange={(e) => setSupplierDelayDays(Number(e.target.value))} className="w-full" />
            </div>
            <div>
              <div className="flex justify-between mb-1"><span>Transportation Lane Disruption</span><strong className="font-mono">{transportDisruptionPct}%</strong></div>
              <input type="range" min={0} max={50} value={transportDisruptionPct} onChange={(e) => setTransportDisruptionPct(Number(e.target.value))} className="w-full" />
            </div>
            <div>
              <div className="flex justify-between mb-1"><span>Raw Material Shortage Severity</span><strong className="font-mono">{rawMaterialShortagePct}%</strong></div>
              <input type="range" min={0} max={50} value={rawMaterialShortagePct} onChange={(e) => setRawMaterialShortagePct(Number(e.target.value))} className="w-full" />
            </div>
            <div>
              <div className="flex justify-between mb-1"><span>Procurement Cost Inflation</span><strong className="font-mono">+{procurementInflationPct}%</strong></div>
              <input type="range" min={0} max={35} value={procurementInflationPct} onChange={(e) => setProcurementInflationPct(Number(e.target.value))} className="w-full" />
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5 content-start">
            <KPITile
              label="Simulated Customer Service Level"
              value={`${scenarioImpact.simServiceLevel}%`}
              subtext={`Baseline: ${scenarioImpact.baseServiceLevel}%`}
              tone={scenarioImpact.simServiceLevel < 85 ? 'danger' : 'warning'}
            />
            <KPITile
              label="Simulated On-Time Delivery (OTD)"
              value={`${scenarioImpact.simOtd}%`}
              subtext={`Baseline: ${scenarioImpact.baseOtd}%`}
              tone={scenarioImpact.simOtd < 80 ? 'danger' : 'warning'}
            />
            <KPITile
              label="Projected Procurement Spend Impact"
              value={formatINR(scenarioImpact.simProcCost)}
              subtext={`Baseline: ${formatINR(scenarioImpact.baseProcCost)}`}
              tone="primary"
            />
            <KPITile
              label="Additional Safety Buffer Capital"
              value={formatINR(scenarioImpact.simBufferNeeded)}
              subtext={`${formatNum(scenarioImpact.atRiskSkus)} SKUs exposed to stockout`}
              tone="danger"
            />
          </div>
        </div>
      )}
    </div>
  );
};
