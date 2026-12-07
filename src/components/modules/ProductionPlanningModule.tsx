import React, { useEffect, useState } from 'react';
import { Eye, Plus, X } from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import { ProductionOrder } from '../../types/erp';
import { formatINR } from '../../utils/exportUtils';
import { DataTable, KPITile, StatusLabel, SubTabBar } from '../ui/ERPPrimitives';

export const ProductionPlanningModule: React.FC = () => {
  const { state, activeMode, createProductionOrder, advanceProductionOrder } = useERP();
  const [tab, setTab] = useState<'orders' | 'boms' | 'workcentres'>('orders');
  const [formOpen, setFormOpen] = useState(false);
  const [prodMat, setProdMat] = useState(state.boms[0]?.finishedMaterialNumber ?? 'MAT-3001');
  const [prodQty, setProdQty] = useState(10);
  const [startDate, setStartDate] = useState('2026-12-01');
  const [endDate, setEndDate] = useState('2026-12-06');
  const [selectedOrder, setSelectedOrder] = useState<ProductionOrder | null>(null);

  useEffect(() => {
    if (activeMode === 'create') setFormOpen(true);
  }, [activeMode]);

  const previewBom = state.boms.find((b) => b.finishedMaterialNumber === prodMat);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold text-[#1D2D3E] dark:text-slate-100">
          Production Planning (SAP PP-Inspired)
        </h1>
        <p className="text-xs text-[#556B82] dark:text-slate-400">
          Bills of Material (BOM), Routings, Work Centres, Production Orders (CO01/02/03), Component Issue (261) &amp; Finished Goods Receipt (101)
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <KPITile label="Production Orders" value={state.productionOrders.length} subtext={`${state.productionOrders.filter((p) => p.status !== 'Completed').length} active shop-floor`} tone="primary" />
        <KPITile label="Active BOMs" value={state.boms.length} subtext="Multi-component assemblies" />
        <KPITile label="Work Centres" value={state.workCentres.length} subtext="Plant 1000 Pune" />
        <KPITile
          label="Avg Work Centre Load"
          value={`${Math.round((state.workCentres.reduce((s, w) => s + w.utilizedHoursPerDay / w.capacityHoursPerDay, 0) / state.workCentres.length) * 100)}%`}
          subtext="Daily capacity utilization"
          tone="success"
        />
      </div>

      <SubTabBar
        tabs={[
          { id: 'orders', label: `Production Orders (${state.productionOrders.length})`, tcode: 'CO01/02/03' },
          { id: 'boms', label: `Bills of Material & Routings (${state.boms.length})`, tcode: 'CS03/CA03' },
          { id: 'workcentres', label: `Work Centres (${state.workCentres.length})`, tcode: 'CR03' },
        ]}
        active={tab}
        onChange={(id) => setTab(id as typeof tab)}
      />

      {tab === 'orders' && (
        <div className="space-y-4">
          {formOpen && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (prodQty <= 0) return;
                createProductionOrder({ materialNumber: prodMat, plannedQuantity: prodQty, startDate, endDate });
                setFormOpen(false);
              }}
              className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-4 space-y-3 text-xs"
            >
              <div className="flex items-center justify-between border-b pb-2">
                <h3 className="text-sm font-semibold">Create Production Order (CO01) — Automatic BOM Component Calculation</h3>
                <button type="button" onClick={() => setFormOpen(false)}><X className="w-4 h-4" /></button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[#556B82] mb-1">Finished Good Material *</label>
                  <select value={prodMat} onChange={(e) => setProdMat(e.target.value)} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950">
                    {state.boms.map((b) => <option key={b.bomId} value={b.finishedMaterialNumber}>{b.finishedMaterialNumber} · {b.finishedDescription}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[#556B82] mb-1">Planned Quantity *</label>
                  <input type="number" min={1} value={prodQty} onChange={(e) => setProdQty(Number(e.target.value))} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono" />
                </div>
                <div>
                  <label className="block text-[#556B82] mb-1">Schedule Dates</label>
                  <div className="flex gap-1">
                    <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-1/2 px-1.5 py-1.5 border rounded font-mono bg-[#F5F6F7] dark:bg-slate-950" />
                    <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-1/2 px-1.5 py-1.5 border rounded font-mono bg-[#F5F6F7] dark:bg-slate-950" />
                  </div>
                </div>
              </div>
              {previewBom && (
                <div className="p-3 rounded bg-[#F5F6F7] dark:bg-slate-950 border border-[#E5E9EE] dark:border-slate-800 space-y-1.5">
                  <div className="font-semibold">BOM Explosion &amp; Material Availability Check ({previewBom.bomId}):</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {previewBom.components.map((c) => {
                      const req = c.quantityPerUnit * prodQty;
                      const avail = state.inventory.find((i) => i.materialNumber === c.componentMaterialNumber)?.unrestrictedStock ?? 0;
                      const ok = avail >= req;
                      return (
                        <div key={c.componentMaterialNumber} className="flex items-center justify-between font-mono text-[11px] px-2 py-1 rounded bg-white dark:bg-slate-900 border border-[#E5E9EE] dark:border-slate-800">
                          <span className="truncate">{c.componentMaterialNumber} · {c.componentDescription}</span>
                          <span className={ok ? 'text-emerald-600' : 'text-red-600'}>
                            Req {req} / Avail {avail}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setFormOpen(false)} className="px-3 py-1.5 border rounded">Cancel</button>
                <button type="submit" className="px-4 py-1.5 bg-[#0070F2] text-white rounded">Create Production Order</button>
              </div>
            </form>
          )}

          <DataTable
            data={state.productionOrders}
            searchFilter={(o, q) => o.orderNumber.toLowerCase().includes(q) || o.materialNumber.toLowerCase().includes(q) || o.status.toLowerCase().includes(q)}
            toolbarExtra={
              <button type="button" onClick={() => setFormOpen(true)} className="px-3.5 py-1.5 bg-[#0070F2] text-white text-xs font-medium rounded inline-flex items-center gap-1.5">
                <Plus className="w-3.5 h-3.5" /><span>Create Production Order (CO01)</span>
              </button>
            }
            columns={[
              { key: 'ord', header: 'Order / WC', sortValue: (o) => o.orderNumber, render: (o) => <div className="font-mono text-xs"><div className="font-semibold text-[#0070F2]">{o.orderNumber}</div><div className="text-[11px] text-[#556B82]">{o.workCentreCode} · {o.startDate} → {o.endDate}</div></div> },
              { key: 'mat', header: 'Assembly Material', render: (o) => <div><div className="text-xs font-medium">{o.materialNumber}</div><div className="text-[11px] text-[#556B82]">{o.materialDescription}</div></div> },
              { key: 'qty', header: 'Planned / Confirmed', align: 'right', render: (o) => <span className="font-mono text-xs">{o.confirmedQuantity} / {o.plannedQuantity} EA</span> },
              { key: 'st', header: 'Order Status', render: (o) => <StatusLabel status={o.status} /> },
              {
                key: 'act',
                header: 'Shop-Floor Execution (CO02)',
                align: 'right',
                render: (o) => (
                  <div className="inline-flex items-center gap-1">
                    {o.status === 'Planned' && (
                      <button type="button" onClick={() => advanceProductionOrder(o.orderNumber, 'release')} className="px-2 py-1 text-[11px] border border-[#0070F2] text-[#0070F2] rounded">Release</button>
                    )}
                    {o.status === 'Released' && (
                      <button type="button" onClick={() => advanceProductionOrder(o.orderNumber, 'issue')} className="px-2 py-1 text-[11px] bg-[#0070F2] text-white rounded">Issue BOM (261)</button>
                    )}
                    {(o.status === 'Components Issued' || o.status === 'Confirmed') && (
                      <button type="button" onClick={() => advanceProductionOrder(o.orderNumber, 'complete')} className="px-2 py-1 text-[11px] bg-emerald-600 text-white rounded">Confirm &amp; GR (101)</button>
                    )}
                    <button type="button" onClick={() => setSelectedOrder(o)} className="p-1.5 rounded hover:bg-slate-100 text-[#556B82]"><Eye className="w-3.5 h-3.5" /></button>
                  </div>
                ),
              },
            ]}
          />
        </div>
      )}

      {tab === 'boms' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {state.boms.map((b) => (
            <div key={b.bomId} className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b pb-2">
                <div>
                  <span className="font-mono font-semibold text-[#0070F2]">{b.bomId}</span> · <span className="font-semibold">{b.finishedMaterialNumber}</span>
                  <div className="text-[#556B82]">{b.finishedDescription}</div>
                </div>
                <span className="font-mono text-[#556B82]">WC: {b.workCentreCode}</span>
              </div>
              <div>
                <div className="font-semibold text-[#556B82] mb-1">BOM Components (per 1 EA):</div>
                <div className="space-y-1">
                  {b.components.map((c) => (
                    <div key={c.componentMaterialNumber} className="flex justify-between font-mono text-[11px]">
                      <span>{c.componentMaterialNumber} · {c.componentDescription}</span>
                      <span>{c.quantityPerUnit} {c.unit}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="pt-2 border-t border-[#E5E9EE] dark:border-slate-800">
                <div className="font-semibold text-[#556B82] mb-1">Routing Operations:</div>
                <div className="text-[11px] text-[#1D2D3E] dark:text-slate-300">{b.routingSteps.join(' → ')}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'workcentres' && (
        <DataTable
          data={state.workCentres}
          columns={[
            { key: 'code', header: 'Work Centre', render: (w) => <span className="font-mono text-xs font-semibold text-[#0070F2]">{w.code}</span> },
            { key: 'name', header: 'Description', render: (w) => <span className="text-xs font-medium">{w.name}</span> },
            { key: 'cap', header: 'Utilized / Capacity (hrs/day)', align: 'right', render: (w) => <span className="font-mono text-xs">{w.utilizedHoursPerDay} / {w.capacityHoursPerDay} hrs ({Math.round((w.utilizedHoursPerDay / w.capacityHoursPerDay) * 100)}%)</span> },
            { key: 'rate', header: 'Machine Hourly Rate', align: 'right', render: (w) => <span className="font-mono text-xs">{formatINR(w.hourlyRate)}/hr</span> },
          ]}
        />
      )}

      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border rounded-md p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="text-sm font-semibold">Production Order {selectedOrder.orderNumber} (CO03)</h3>
              <button type="button" onClick={() => setSelectedOrder(null)}><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-1.5">
              {selectedOrder.componentsRequired.map((c) => (
                <div key={c.materialNumber} className="flex items-center justify-between p-2 rounded border font-mono text-[11px]">
                  <span>{c.materialNumber} · {c.description}</span>
                  <span>Req: {c.requiredQty} / Issued: {c.issuedQty}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
