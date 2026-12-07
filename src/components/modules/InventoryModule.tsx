import React, { useEffect, useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowRightLeft, Plus } from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import { MovementType } from '../../types/erp';
import { formatINR, formatNum } from '../../utils/exportUtils';
import { DataTable, KPITile, StatusLabel, SubTabBar } from '../ui/ERPPrimitives';

export const InventoryModule: React.FC = () => {
  const {
    state,
    activeSubTab,
    activeUser,
    navigateToModule,
    postStockMovement,
    adjustInventoryStock,
    createPR,
  } = useERP();

  const [tab, setTab] = useState<string>(activeSubTab === 'overview' ? 'overview' : activeSubTab);
  useEffect(() => {
    if (activeSubTab && activeSubTab !== 'overview') setTab(activeSubTab);
  }, [activeSubTab]);

  // Stock Movement Form State
  const [mvtType, setMvtType] = useState<MovementType>('301');
  const [mvtMat, setMvtMat] = useState(state.materials[0]?.materialNumber ?? 'MAT-1001');
  const [mvtQty, setMvtQty] = useState(10);
  const [mvtPlant, setMvtPlant] = useState('1000');
  const [mvtSloc, setMvtSloc] = useState('RM01');
  const [mvtTargetPlant, setMvtTargetPlant] = useState('2000');
  const [mvtTargetSloc, setMvtTargetSloc] = useState('FG01');
  const [mvtCostCentre, setMvtCostCentre] = useState('CC-4100-PROD');

  // MB5B Posting Date Filter
  const [mb5bDate, setMb5bDate] = useState('2026-11-30');

  // Classification selector
  const [classFramework, setClassFramework] = useState<'ABC' | 'FSN' | 'XYZ' | 'HML' | 'SDE' | 'VED'>('ABC');

  // Physical Inventory Adjustment
  const [reconcileMat, setReconcileMat] = useState(state.materials[0]?.materialNumber ?? 'MAT-1001');
  const [reconcileQty, setReconcileQty] = useState(500);
  const [reconcileReason, setReconcileReason] = useState('Cycle count verification');

  const matMap = useMemo(() => new Map(state.materials.map((m) => [m.materialNumber, m])), [state.materials]);

  const enrichedInventory = useMemo(() => {
    return state.inventory.map((inv) => {
      const m = matMap.get(inv.materialNumber);
      const val = (inv.unrestrictedStock + inv.qualityInspectionStock + inv.blockedStock) * (m?.standardPrice ?? 0);
      const daily = Math.max(0.2, m?.dailyDemandAvg ?? 1);
      const daysCover = Math.round(inv.unrestrictedStock / daily);
      const annualDemand = daily * 365;
      const holdingCost = Math.max(1, (m?.standardPrice ?? 100) * 0.2);
      const eoq = Math.round(Math.sqrt((2 * annualDemand * 1200) / holdingCost));
      const calcRop = Math.round(daily * (m?.leadTimeDays ?? 7) + (m?.safetyStock ?? 0));
      const stockStatus =
        inv.unrestrictedStock === 0
          ? 'Stockout'
          : inv.unrestrictedStock <= (m?.safetyStock ?? 0)
            ? 'Critical Low'
            : inv.unrestrictedStock <= (m?.reorderLevel ?? 0)
              ? 'Understocked'
              : inv.unrestrictedStock > (m?.maximumStock ?? 999999)
                ? 'Overstocked'
                : 'Optimal';
      const ageingBucket =
        inv.ageDays > 240 ? 'Dead Stock (>240d)' : inv.ageDays > 120 ? 'Non-Moving (120–240d)' : inv.ageDays > 60 ? 'Slow-Moving (60–120d)' : 'Active (<60d)';
      return { inv, mat: m, val, daysCover, eoq, calcRop, stockStatus, ageingBucket };
    });
  }, [matMap, state.inventory]);

  const kpis = useMemo(() => {
    let totalVal = 0;
    let availUnits = 0;
    let blockedUnits = 0;
    let blockedVal = 0;
    let safetyUnits = 0;
    let overstocked = 0;
    let understocked = 0;
    let stockouts = 0;
    let avgDays = 0;

    enrichedInventory.forEach((e) => {
      totalVal += e.val;
      availUnits += e.inv.unrestrictedStock;
      blockedUnits += e.inv.blockedStock;
      blockedVal += e.inv.blockedStock * (e.mat?.standardPrice ?? 0);
      safetyUnits += e.mat?.safetyStock ?? 0;
      avgDays += e.daysCover;
      if (e.stockStatus === 'Overstocked') overstocked += 1;
      if (e.stockStatus === 'Understocked' || e.stockStatus === 'Critical Low') understocked += 1;
      if (e.stockStatus === 'Stockout') stockouts += 1;
    });

    const avgCover = Math.round(avgDays / Math.max(1, enrichedInventory.length));
    const turnover = Number((365 / Math.max(1, avgCover)).toFixed(1));
    return { totalVal, availUnits, blockedUnits, blockedVal, safetyUnits, overstocked, understocked, stockouts, avgCover, turnover };
  }, [enrichedInventory]);

  const classificationSummary = useMemo(() => {
    const counts: Record<string, { group: string; skus: number; value: number }> = {};
    enrichedInventory.forEach((e) => {
      if (!e.mat) return;
      const key =
        classFramework === 'ABC'
          ? e.mat.abcClass
          : classFramework === 'FSN'
            ? e.mat.fsnClass
            : classFramework === 'XYZ'
              ? e.mat.xyzClass
              : classFramework === 'HML'
                ? e.mat.hmlClass
                : classFramework === 'SDE'
                  ? e.mat.sdeClass
                  : e.mat.vedClass;
      if (!counts[key]) counts[key] = { group: `Class ${key}`, skus: 0, value: 0 };
      counts[key].skus += 1;
      counts[key].value += e.val;
    });
    return Object.values(counts).sort((a, b) => a.group.localeCompare(b.group));
  }, [classFramework, enrichedInventory]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold text-[#1D2D3E] dark:text-slate-100">
          Inventory Management (SAP MM-IM)
        </h1>
        <p className="text-xs text-[#556B82] dark:text-slate-400">
          Real-time Stock Overview (MMBE), Material Movements (101–551), ABC/FSN/XYZ/HML/SDE/VED Classification, and EOQ/ROP Planning
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KPITile label="Total Inventory Value" value={formatINR(kpis.totalVal)} subtext={`${state.materials.length} SKUs`} tone="primary" />
        <KPITile label="Available / Safety" value={`${formatNum(kpis.availUnits)}`} subtext={`Safety Target: ${formatNum(kpis.safetyUnits)}`} />
        <KPITile label="Blocked Stock Value" value={formatINR(kpis.blockedVal)} subtext={`${kpis.blockedUnits} blocked units`} tone="warning" />
        <KPITile label="Stockout / Understock" value={`${kpis.stockouts} / ${kpis.understocked}`} subtext="Immediate reorder needed" tone="danger" />
        <KPITile label="Overstocked SKUs" value={kpis.overstocked} subtext="Above Max Stock" />
        <KPITile label="Turnover / Days Cover" value={`${kpis.turnover}x / ${kpis.avgCover}d`} subtext="Annualized DIO" tone="success" />
      </div>

      <SubTabBar
        tabs={[
          { id: 'overview', label: 'Stock Overview', tcode: 'MMBE' },
          { id: 'movements', label: 'Stock Movements & Count', tcode: 'MIGO' },
          { id: 'documents', label: `Material Documents (${state.materialDocuments.length})`, tcode: 'MB51' },
          { id: 'classifications', label: '6-Matrix Classifications', tcode: 'ABC/FSN' },
          { id: 'planning', label: 'EOQ, ROP & Stock Ageing', tcode: 'MD04' },
          { id: 'mb52', label: 'Warehouse Stock List', tcode: 'MB52' },
          { id: 'mb5b', label: 'Stock on Posting Date', tcode: 'MB5B' },
        ]}
        active={tab}
        onChange={(id) => {
          setTab(id);
          navigateToModule('inventory', id);
        }}
      />

      {(tab === 'overview' || tab === 'mb52') && (
        <DataTable
          data={enrichedInventory}
          searchPlaceholder="Search Material, Plant, Storage Location, Status..."
          searchFilter={(e, q) =>
            e.inv.materialNumber.toLowerCase().includes(q) ||
            (e.mat?.description ?? '').toLowerCase().includes(q) ||
            e.inv.plantCode.includes(q) ||
            e.stockStatus.toLowerCase().includes(q)
          }
          columns={[
            {
              key: 'mat',
              header: 'Material',
              sortValue: (e) => e.inv.materialNumber,
              render: (e) => (
                <div>
                  <div className="font-mono text-xs font-semibold text-[#0070F2]">{e.inv.materialNumber}</div>
                  <div className="text-xs font-medium">{e.mat?.description}</div>
                </div>
              ),
            },
            {
              key: 'loc',
              header: 'Plant / SLoc / Batch',
              render: (e) => (
                <span className="font-mono text-xs">
                  {e.inv.plantCode} / {e.inv.storageLocation} · {e.inv.batchNumber}
                </span>
              ),
            },
            {
              key: 'unres',
              header: 'Unrestricted',
              align: 'right',
              sortValue: (e) => e.inv.unrestrictedStock,
              render: (e) => <span className="font-mono text-xs font-semibold">{formatNum(e.inv.unrestrictedStock)} {e.mat?.baseUom}</span>,
            },
            {
              key: 'other',
              header: 'QI / Blocked / Reserved',
              align: 'right',
              render: (e) => (
                <span className="font-mono text-xs text-[#556B82]">
                  {e.inv.qualityInspectionStock} / {e.inv.blockedStock} / {e.inv.reservedStock}
                </span>
              ),
            },
            {
              key: 'val',
              header: 'Stock Value',
              align: 'right',
              sortValue: (e) => e.val,
              render: (e) => <span className="font-mono text-xs">{formatINR(e.val)}</span>,
            },
            {
              key: 'status',
              header: 'Stock Health',
              render: (e) => <StatusLabel status={e.stockStatus} />,
            },
            {
              key: 'act',
              header: 'Replenish',
              align: 'right',
              render: (e) =>
                e.stockStatus === 'Stockout' || e.stockStatus === 'Critical Low' || e.stockStatus === 'Understocked' ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (!e.mat) return;
                      createPR({
                        materialNumber: e.mat.materialNumber,
                        materialDescription: e.mat.description,
                        quantity: Math.max(e.eoq, e.mat.reorderLevel),
                        unit: e.mat.baseUom,
                        deliveryDate: '2026-12-12',
                        plantCode: e.inv.plantCode,
                        storageLocation: e.inv.storageLocation,
                        purchasingGroup: 'PG1',
                        estimatedPrice: e.mat.standardPrice,
                        accountAssignment: 'Stock',
                        costCentre: 'CC-1000-INV',
                        requester: activeUser.fullName,
                        submitImmediately: true,
                        notes: `Replenishment triggered from MMBE (${e.stockStatus})`,
                      });
                    }}
                    className="px-2 py-1 text-[11px] bg-[#0070F2] text-white rounded hover:bg-[#0058C4]"
                  >
                    Create Reorder PR
                  </button>
                ) : (
                  <span className="text-[11px] font-mono text-[#556B82]">{e.daysCover}d cover</span>
                ),
            },
          ]}
        />
      )}

      {tab === 'movements' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              postStockMovement({
                movementType: mvtType,
                materialNumber: mvtMat,
                quantity: mvtQty,
                plantCode: mvtPlant,
                storageLocation: mvtSloc,
                targetPlantCode: mvtTargetPlant,
                targetStorageLocation: mvtTargetSloc,
                costCentre: mvtCostCentre,
              });
            }}
            className="lg:col-span-7 bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-5 space-y-4 text-xs"
          >
            <div className="flex items-center gap-2 border-b pb-2.5">
              <ArrowRightLeft className="w-4 h-4 text-[#0070F2]" />
              <h3 className="text-sm font-semibold">Post Goods Movement (SAP Movement Types 101–551)</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[#556B82] mb-1">SAP Movement Type *</label>
                <select value={mvtType} onChange={(e) => setMvtType(e.target.value as MovementType)} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono">
                  <option value="101">101 – Goods Receipt against PO</option>
                  <option value="102">102 – Reversal of Goods Receipt</option>
                  <option value="201">201 – Goods Issue to Cost Centre</option>
                  <option value="261">261 – Goods Issue to Production Order</option>
                  <option value="301">301 – Plant-to-Plant Transfer</option>
                  <option value="311">311 – Storage Location Transfer</option>
                  <option value="551">551 – Scrapping</option>
                </select>
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">Material *</label>
                <select
                  value={mvtMat}
                  onChange={(e) => {
                    setMvtMat(e.target.value);
                    const inv = state.inventory.find((i) => i.materialNumber === e.target.value);
                    if (inv) {
                      setMvtPlant(inv.plantCode);
                      setMvtSloc(inv.storageLocation);
                    }
                  }}
                  className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950"
                >
                  {state.materials.map((m) => (
                    <option key={m.materialNumber} value={m.materialNumber}>
                      {m.materialNumber} · {m.description}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">Quantity *</label>
                <input type="number" min={1} value={mvtQty} onChange={(e) => setMvtQty(Number(e.target.value))} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono" />
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">Source Plant / Storage Location</label>
                <div className="flex gap-2">
                  <select value={mvtPlant} onChange={(e) => setMvtPlant(e.target.value)} className="w-1/2 px-2 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950">
                    <option value="1000">1000</option><option value="2000">2000</option><option value="3000">3000</option>
                  </select>
                  <select value={mvtSloc} onChange={(e) => setMvtSloc(e.target.value)} className="w-1/2 px-2 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950">
                    <option value="RM01">RM01</option><option value="FG01">FG01</option><option value="SP01">SP01</option><option value="PK01">PK01</option>
                  </select>
                </div>
              </div>
              {(mvtType === '301' || mvtType === '311') && (
                <div>
                  <label className="block text-[#556B82] mb-1">Target Plant / SLoc</label>
                  <div className="flex gap-2">
                    <select value={mvtTargetPlant} onChange={(e) => setMvtTargetPlant(e.target.value)} className="w-1/2 px-2 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950">
                      <option value="1000">1000</option><option value="2000">2000</option><option value="3000">3000</option>
                    </select>
                    <select value={mvtTargetSloc} onChange={(e) => setMvtTargetSloc(e.target.value)} className="w-1/2 px-2 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950">
                      <option value="RM01">RM01</option><option value="FG01">FG01</option><option value="SP01">SP01</option><option value="PK01">PK01</option>
                    </select>
                  </div>
                </div>
              )}
              {(mvtType === '201' || mvtType === '261' || mvtType === '551') && (
                <div>
                  <label className="block text-[#556B82] mb-1">Cost Centre / Reference Order</label>
                  <input value={mvtCostCentre} onChange={(e) => setMvtCostCentre(e.target.value)} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono" />
                </div>
              )}
            </div>
            <div className="flex justify-end">
              <button type="submit" className="px-4 py-2 bg-[#0070F2] text-white rounded hover:bg-[#0058C4] font-medium">
                Post Material Document
              </button>
            </div>
          </form>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const inv = state.inventory.find((i) => i.materialNumber === reconcileMat);
              adjustInventoryStock(reconcileMat, inv?.plantCode ?? '1000', reconcileQty, reconcileReason);
            }}
            className="lg:col-span-5 bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-5 space-y-3 text-xs"
          >
            <h3 className="text-sm font-semibold border-b pb-2.5">Physical Inventory &amp; Stock Reconciliation</h3>
            <div>
              <label className="block text-[#556B82] mb-1">Material</label>
              <select value={reconcileMat} onChange={(e) => setReconcileMat(e.target.value)} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950">
                {state.materials.map((m) => <option key={m.materialNumber} value={m.materialNumber}>{m.materialNumber} · {m.description}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[#556B82] mb-1">Verified Physical Count Quantity</label>
              <input type="number" min={0} value={reconcileQty} onChange={(e) => setReconcileQty(Number(e.target.value))} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono" />
            </div>
            <div>
              <label className="block text-[#556B82] mb-1">Count Variance Reason</label>
              <input value={reconcileReason} onChange={(e) => setReconcileReason(e.target.value)} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950" />
            </div>
            <button type="submit" className="w-full py-2 border border-[#0070F2] text-[#0070F2] rounded hover:bg-[#EBF5FF] font-medium">
              Post Physical Count Difference
            </button>
          </form>
        </div>
      )}

      {tab === 'documents' && (
        <DataTable
          data={state.materialDocuments}
          searchPlaceholder="Search Material Document, Movement Type (101, 261, 301...), Material..."
          searchFilter={(d, q) =>
            d.docNumber.toLowerCase().includes(q) ||
            d.movementType.includes(q) ||
            d.materialNumber.toLowerCase().includes(q) ||
            d.movementDescription.toLowerCase().includes(q)
          }
          columns={[
            { key: 'doc', header: 'Material Doc', sortValue: (d) => d.docNumber, render: (d) => <span className="font-mono text-xs font-semibold text-[#0070F2]">{d.docNumber}</span> },
            { key: 'mvt', header: 'Movement Type', sortValue: (d) => d.movementType, render: (d) => <div><span className="font-mono text-xs font-semibold">{d.movementType}</span> · <span className="text-xs">{d.movementDescription}</span></div> },
            { key: 'mat', header: 'Material', render: (d) => <div><div className="font-mono text-xs">{d.materialNumber}</div><div className="text-[11px] text-[#556B82]">{d.materialDescription}</div></div> },
            { key: 'loc', header: 'Plant / SLoc', render: (d) => <span className="font-mono text-xs">{d.plantCode}/{d.storageLocation}{d.targetPlantCode ? ` → ${d.targetPlantCode}/${d.targetStorageLocation}` : ''}</span> },
            { key: 'qty', header: 'Qty', align: 'right', sortValue: (d) => d.quantity, render: (d) => <span className="font-mono text-xs">{d.quantity} {d.unit}</span> },
            { key: 'val', header: 'Value', align: 'right', render: (d) => <span className="font-mono text-xs">{formatINR(d.value)}</span> },
            { key: 'dt', header: 'Posting Date', sortValue: (d) => d.postingDate, render: (d) => <span className="font-mono text-xs text-[#556B82]">{d.postingDate}</span> },
          ]}
        />
      )}

      {tab === 'classifications' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold">Multi-Dimensional Inventory Classification ({classFramework} Analysis)</h3>
                <p className="text-xs text-[#556B82]">
                  {classFramework === 'ABC' && 'Annual Consumption Value Pareto (A: High Value, B: Medium, C: Low)'}
                  {classFramework === 'FSN' && 'Consumption Velocity (F: Fast-Moving, S: Slow-Moving, N: Non-Moving)'}
                  {classFramework === 'XYZ' && 'Demand Variability (X: Stable, Y: Moderate Fluctuation, Z: Irregular)'}
                  {classFramework === 'HML' && 'Unit Price Tiering (H: High Cost, M: Medium Cost, L: Low Cost)'}
                  {classFramework === 'SDE' && 'Procurement Scarcity (S: Scarce, D: Difficult, E: Easily Available)'}
                  {classFramework === 'VED' && 'Operational Criticality (V: Vital, E: Essential, D: Desirable)'}
                </p>
              </div>
              <div className="flex flex-wrap gap-1 p-1 bg-[#F5F6F7] dark:bg-slate-950 rounded">
                {(['ABC', 'FSN', 'XYZ', 'HML', 'SDE', 'VED'] as const).map((fw) => (
                  <button
                    key={fw}
                    type="button"
                    onClick={() => setClassFramework(fw)}
                    className={`px-3 py-1 text-xs font-medium rounded ${
                      classFramework === fw ? 'bg-white dark:bg-slate-800 text-[#0070F2] shadow-sm' : 'text-[#556B82]'
                    }`}
                  >
                    {fw}
                  </button>
                ))}
              </div>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={classificationSummary}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E9EE" />
                  <XAxis dataKey="group" tick={{ fontSize: 12 }} />
                  <YAxis yAxisId="left" tick={{ fontSize: 11 }} />
                  <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${Math.round(v / 100000)}L`} />
                  <Tooltip formatter={(val, name) => (name === 'Inventory Value' ? formatINR(Number(val ?? 0)) : (val ?? 0))} />
                  <Bar yAxisId="left" dataKey="skus" name="SKU Count" fill="#0070F2" radius={[3, 3, 0, 0]} />
                  <Bar yAxisId="right" dataKey="value" name="Inventory Value" fill="#0F766E" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <DataTable
            data={enrichedInventory}
            searchFilter={(e, q) => e.inv.materialNumber.toLowerCase().includes(q) || (e.mat?.description ?? '').toLowerCase().includes(q)}
            columns={[
              { key: 'mat', header: 'Material', render: (e) => <span className="font-mono text-xs font-semibold text-[#0070F2]">{e.inv.materialNumber}</span> },
              { key: 'desc', header: 'Description', render: (e) => <span className="text-xs">{e.mat?.description}</span> },
              { key: 'abc', header: 'ABC', render: (e) => <span className="font-mono text-xs">{e.mat?.abcClass}</span> },
              { key: 'fsn', header: 'FSN', render: (e) => <span className="font-mono text-xs">{e.mat?.fsnClass}</span> },
              { key: 'xyz', header: 'XYZ', render: (e) => <span className="font-mono text-xs">{e.mat?.xyzClass}</span> },
              { key: 'hml', header: 'HML', render: (e) => <span className="font-mono text-xs">{e.mat?.hmlClass}</span> },
              { key: 'sde', header: 'SDE', render: (e) => <span className="font-mono text-xs">{e.mat?.sdeClass}</span> },
              { key: 'ved', header: 'VED', render: (e) => <span className="font-mono text-xs">{e.mat?.vedClass}</span> },
              { key: 'val', header: 'Stock Value', align: 'right', render: (e) => <span className="font-mono text-xs">{formatINR(e.val)}</span> },
            ]}
          />
        </div>
      )}

      {tab === 'planning' && (
        <DataTable
          data={enrichedInventory}
          searchPlaceholder="Filter by Material, Ageing Bucket, Status..."
          searchFilter={(e, q) =>
            e.inv.materialNumber.toLowerCase().includes(q) ||
            e.ageingBucket.toLowerCase().includes(q) ||
            e.stockStatus.toLowerCase().includes(q)
          }
          columns={[
            { key: 'mat', header: 'Material', render: (e) => <div><div className="font-mono text-xs font-semibold text-[#0070F2]">{e.inv.materialNumber}</div><div className="text-[11px] text-[#556B82]">{e.mat?.description}</div></div> },
            { key: 'eoq', header: 'EOQ', align: 'right', sortValue: (e) => e.eoq, render: (e) => <span className="font-mono text-xs">{formatNum(e.eoq)} {e.mat?.baseUom}</span> },
            { key: 'rop', header: 'Calc ROP / Safety', align: 'right', render: (e) => <span className="font-mono text-xs">{e.calcRop} / {e.mat?.safetyStock}</span> },
            { key: 'minmax', header: 'Min – Max', align: 'right', render: (e) => <span className="font-mono text-xs">{e.mat?.minimumStock} – {e.mat?.maximumStock}</span> },
            { key: 'cov', header: 'Days Cover', align: 'right', sortValue: (e) => e.daysCover, render: (e) => <span className="font-mono text-xs">{e.daysCover} days</span> },
            { key: 'age', header: 'Stock Ageing', sortValue: (e) => e.inv.ageDays, render: (e) => <StatusLabel status={e.ageingBucket} /> },
          ]}
        />
      )}

      {tab === 'mb5b' && (
        <div className="space-y-3">
          <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span>Reconstruct Plant Stock Balances as of Posting Date (MB5B):</span>
            <input type="date" value={mb5bDate} onChange={(e) => setMb5bDate(e.target.value)} className="px-3 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono" />
          </div>
          <DataTable
            data={enrichedInventory}
            columns={[
              { key: 'mat', header: 'Material', render: (e) => <span className="font-mono text-xs font-semibold text-[#0070F2]">{e.inv.materialNumber}</span> },
              { key: 'desc', header: 'Description', render: (e) => <span className="text-xs">{e.mat?.description}</span> },
              { key: 'date', header: 'Selected Date', render: () => <span className="font-mono text-xs">{mb5bDate}</span> },
              { key: 'bal', header: 'Closing Stock on Date', align: 'right', render: (e) => <span className="font-mono text-xs font-semibold">{formatNum(e.inv.unrestrictedStock)} {e.mat?.baseUom}</span> },
              { key: 'val', header: 'Closing Value', align: 'right', render: (e) => <span className="font-mono text-xs">{formatINR(e.val)}</span> },
            ]}
          />
        </div>
      )}
    </div>
  );
};
