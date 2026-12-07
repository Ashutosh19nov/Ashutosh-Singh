import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import { ReturnOrder } from '../../types/erp';
import { formatINR } from '../../utils/exportUtils';
import { DataTable, KPITile, StatusLabel } from '../ui/ERPPrimitives';

export const ReturnsManagementModule: React.FC = () => {
  const { state, createReturnOrder, processReturnOrder } = useERP();
  const [formOpen, setFormOpen] = useState(false);
  const [retType, setRetType] = useState<ReturnOrder['returnType']>('Customer Return');
  const [partyId, setPartyId] = useState(state.customers[0]?.customerId ?? 'CUST-2001');
  const [refDoc, setRefDoc] = useState('DEL-800001');
  const [matNum, setMatNum] = useState('MAT-3001');
  const [qty, setQty] = useState(1);
  const [reason, setReason] = useState('Seal leakage during commissioning test');

  const [inspectTarget, setInspectTarget] = useState<ReturnOrder | null>(null);
  const [disp, setDisp] = useState<ReturnOrder['qiDisposition']>('Reusable Stock');
  const [res, setRes] = useState<ReturnOrder['resolution']>('Replacement Issued');

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold text-[#1D2D3E] dark:text-slate-100">
          Returns &amp; Reverse Logistics (RMA)
        </h1>
        <p className="text-xs text-[#556B82] dark:text-slate-400">
          Customer &amp; Vendor Return Material Authorizations (RMA), Return Deliveries, QI Disposition (Reusable / Repairable / Scrap), and Refunds/Replacements
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <KPITile label="Total RMA Orders" value={state.returnOrders.length} subtext="Customer & Vendor returns" tone="primary" />
        <KPITile label="Customer Returns" value={state.returnOrders.filter((r) => r.returnType === 'Customer Return').length} subtext="Inbound reverse flow" />
        <KPITile label="Vendor Returns" value={state.returnOrders.filter((r) => r.returnType === 'Vendor Return').length} subtext="Outbound defect claims" />
        <KPITile label="Total Return Value" value={formatINR(state.returnOrders.reduce((s, r) => s + r.resolutionValue, 0))} subtext="Refunds & Credit Notes" />
      </div>

      {formOpen && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createReturnOrder({ returnType: retType, referenceDoc: refDoc, partyId, materialNumber: matNum, quantity: qty, reason });
            setFormOpen(false);
          }}
          className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-4 space-y-3 text-xs"
        >
          <div className="flex items-center justify-between border-b pb-2">
            <h3 className="text-sm font-semibold">Create Return Material Authorization (RMA)</h3>
            <button type="button" onClick={() => setFormOpen(false)}><X className="w-4 h-4" /></button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[#556B82] mb-1">Return Type</label>
              <select
                value={retType}
                onChange={(e) => {
                  const t = e.target.value as ReturnOrder['returnType'];
                  setRetType(t);
                  setPartyId(t === 'Customer Return' ? state.customers[0].customerId : state.vendors[0].vendorCode);
                }}
                className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950"
              >
                <option value="Customer Return">Customer Return</option>
                <option value="Vendor Return">Vendor Return</option>
              </select>
            </div>
            <div>
              <label className="block text-[#556B82] mb-1">{retType === 'Customer Return' ? 'Customer' : 'Vendor'}</label>
              <select value={partyId} onChange={(e) => setPartyId(e.target.value)} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950">
                {retType === 'Customer Return'
                  ? state.customers.map((c) => <option key={c.customerId} value={c.customerId}>{c.customerId} · {c.name}</option>)
                  : state.vendors.map((v) => <option key={v.vendorCode} value={v.vendorCode}>{v.vendorCode} · {v.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[#556B82] mb-1">Reference Document (Delivery / GR)</label>
              <input value={refDoc} onChange={(e) => setRefDoc(e.target.value)} className="w-full px-2.5 py-1.5 border rounded font-mono bg-[#F5F6F7] dark:bg-slate-950" />
            </div>
            <div>
              <label className="block text-[#556B82] mb-1">Material</label>
              <select value={matNum} onChange={(e) => setMatNum(e.target.value)} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950">
                {state.materials.map((m) => <option key={m.materialNumber} value={m.materialNumber}>{m.materialNumber} · {m.description}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[#556B82] mb-1">Return Quantity</label>
              <input type="number" min={1} value={qty} onChange={(e) => setQty(Number(e.target.value))} className="w-full px-2.5 py-1.5 border rounded font-mono bg-[#F5F6F7] dark:bg-slate-950" />
            </div>
            <div>
              <label className="block text-[#556B82] mb-1">Return Reason</label>
              <input value={reason} onChange={(e) => setReason(e.target.value)} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFormOpen(false)} className="px-3 py-1.5 border rounded">Cancel</button>
            <button type="submit" className="px-4 py-1.5 bg-[#0070F2] text-white rounded">Create RMA &amp; Return Delivery</button>
          </div>
        </form>
      )}

      <DataTable
        data={state.returnOrders}
        searchFilter={(r, q) => r.rmaNumber.toLowerCase().includes(q) || r.partyName.toLowerCase().includes(q) || r.materialNumber.toLowerCase().includes(q)}
        toolbarExtra={
          <button type="button" onClick={() => setFormOpen(true)} className="px-3.5 py-1.5 bg-[#0070F2] text-white text-xs font-medium rounded inline-flex items-center gap-1.5">
            <Plus className="w-3.5 h-3.5" /><span>Create RMA</span>
          </button>
        }
        columns={[
          { key: 'rma', header: 'RMA / Return Del', render: (r) => <div className="font-mono text-xs"><div className="font-semibold text-[#0070F2]">{r.rmaNumber}</div><div className="text-[11px] text-[#556B82]">{r.returnDeliveryNumber} · {r.returnType}</div></div> },
          { key: 'party', header: 'Party & Material', render: (r) => <div><div className="text-xs font-medium">{r.partyName}</div><div className="text-[11px] text-[#556B82]">{r.materialNumber} · {r.quantity} units · {r.reason}</div></div> },
          { key: 'disp', header: 'QI Disposition', render: (r) => <StatusLabel status={r.qiDisposition} /> },
          { key: 'res', header: 'Resolution', render: (r) => <div className="text-xs"><div>{r.resolution}</div><div className="font-mono text-[11px] text-[#556B82]">{formatINR(r.resolutionValue)}</div></div> },
          { key: 'st', header: 'Status', render: (r) => <StatusLabel status={r.status} /> },
          {
            key: 'act',
            header: 'Process',
            align: 'right',
            render: (r) =>
              r.status !== 'Resolved' ? (
                <button
                  type="button"
                  onClick={() => {
                    setInspectTarget(r);
                    setDisp('Reusable Stock');
                    setRes(r.returnType === 'Customer Return' ? 'Refund Processed' : 'Vendor Credit Note');
                  }}
                  className="px-2.5 py-1 text-[11px] bg-[#0070F2] text-white rounded"
                >
                  Inspect &amp; Resolve
                </button>
              ) : (
                <span className="text-[11px] text-emerald-700 font-medium">Closed</span>
              ),
          },
        ]}
      />

      {inspectTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              processReturnOrder(inspectTarget.rmaNumber, disp, res);
              setInspectTarget(null);
            }}
            className="w-full max-w-md bg-white dark:bg-slate-900 border rounded-md p-5 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="text-sm font-semibold">Return QI Disposition · {inspectTarget.rmaNumber}</h3>
              <button type="button" onClick={() => setInspectTarget(null)}><X className="w-4 h-4" /></button>
            </div>
            <div>
              <label className="block text-[#556B82] mb-1">Stock Disposition</label>
              <select value={disp} onChange={(e) => setDisp(e.target.value as ReturnOrder['qiDisposition'])} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950">
                <option value="Reusable Stock">Reusable Stock (Restock to Unrestricted)</option>
                <option value="Repairable Stock">Repairable Stock (Move to QI / Refurbish)</option>
                <option value="Scrap Stock">Scrap Stock (Move to Blocked / Scrap)</option>
              </select>
            </div>
            <div>
              <label className="block text-[#556B82] mb-1">Financial / Order Resolution</label>
              <select value={res} onChange={(e) => setRes(e.target.value as ReturnOrder['resolution'])} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950">
                <option value="Refund Processed">Refund Processed</option>
                <option value="Replacement Issued">Replacement Issued</option>
                <option value="Vendor Credit Note">Vendor Credit Note</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setInspectTarget(null)} className="px-3 py-1.5 border rounded">Cancel</button>
              <button type="submit" className="px-3 py-1.5 bg-[#0070F2] text-white rounded">Confirm &amp; Update Stock</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
