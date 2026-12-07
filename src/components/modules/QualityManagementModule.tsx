import React, { useState } from 'react';
import { ClipboardCheck, X } from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import { InspectionLot } from '../../types/erp';
import { DataTable, KPITile, StatusLabel, SubTabBar } from '../ui/ERPPrimitives';

export const QualityManagementModule: React.FC = () => {
  const { state, evaluateInspectionLot } = useERP();
  const [tab, setTab] = useState<'lots' | 'notifications' | 'vendor-quality'>('lots');
  const [evalTarget, setEvalTarget] = useState<InspectionLot | null>(null);
  const [inspQty, setInspQty] = useState(0);
  const [defQty, setDefQty] = useState(0);
  const [decision, setDecision] = useState<InspectionLot['decision']>('Accepted (Unrestricted)');
  const [notes, setNotes] = useState('');

  const pendingLots = state.inspectionLots.filter((l) => l.decision === 'Pending').length;
  const rejectedLots = state.inspectionLots.filter((l) => l.decision === 'Rejected (Blocked)').length;
  const avgScore = Math.round(
    state.inspectionLots.filter((l) => l.qualityScore > 0).reduce((s, l) => s + l.qualityScore, 0) /
      Math.max(1, state.inspectionLots.filter((l) => l.qualityScore > 0).length)
  );

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold text-[#1D2D3E] dark:text-slate-100">
          Quality Management (SAP QM)
        </h1>
        <p className="text-xs text-[#556B82] dark:text-slate-400">
          Incoming, In-Process &amp; Final Inspection Lots, Defect Recording, QI-to-Unrestricted Stock Release, and Quality Notifications
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <KPITile label="Total Inspection Lots" value={state.inspectionLots.length} subtext={`${pendingLots} pending decision`} tone="primary" />
        <KPITile label="Avg Quality Score" value={`${avgScore}%`} subtext="Pass rate across completed lots" tone="success" />
        <KPITile label="Rejected Lots (Blocked)" value={rejectedLots} subtext="Moved to Blocked Stock" tone={rejectedLots > 0 ? 'danger' : 'success'} />
        <KPITile label="Quality Notifications" value={state.qualityNotifications.length} subtext="Vendor CAPA & Root Cause" tone="warning" />
      </div>

      <SubTabBar
        tabs={[
          { id: 'lots', label: `Inspection Lots (${state.inspectionLots.length})`, tcode: 'QA32' },
          { id: 'notifications', label: `Quality Notifications (${state.qualityNotifications.length})`, tcode: 'QM01' },
          { id: 'vendor-quality', label: 'Supplier Quality Report' },
        ]}
        active={tab}
        onChange={(id) => setTab(id as typeof tab)}
      />

      {tab === 'lots' && (
        <DataTable
          data={state.inspectionLots}
          searchFilter={(l, q) => l.lotNumber.toLowerCase().includes(q) || l.materialNumber.toLowerCase().includes(q) || l.inspectionType.toLowerCase().includes(q)}
          columns={[
            { key: 'lot', header: 'Inspection Lot', render: (l) => <div className="font-mono text-xs"><div className="font-semibold text-[#0070F2]">{l.lotNumber}</div><div className="text-[11px] text-[#556B82]">{l.inspectionType} · Ref {l.referenceDoc}</div></div> },
            { key: 'mat', header: 'Material & Batch', render: (l) => <div><div className="text-xs font-medium">{l.materialNumber} · {l.materialDescription}</div><div className="text-[11px] font-mono text-[#556B82]">Batch {l.batchNumber} · Plant {l.plantCode}</div></div> },
            { key: 'qty', header: 'Lot / Defective', align: 'right', render: (l) => <span className="font-mono text-xs">{l.lotQuantity} / {l.defectiveQuantity}</span> },
            { key: 'score', header: 'Score', align: 'right', render: (l) => <span className="font-mono text-xs">{l.qualityScore ? `${l.qualityScore}%` : '—'}</span> },
            { key: 'dec', header: 'Usage Decision', render: (l) => <StatusLabel status={l.decision} /> },
            {
              key: 'act',
              header: 'Inspect',
              align: 'right',
              render: (l) =>
                l.decision === 'Pending' ? (
                  <button
                    type="button"
                    onClick={() => {
                      setEvalTarget(l);
                      setInspQty(l.lotQuantity);
                      setDefQty(0);
                      setDecision('Accepted (Unrestricted)');
                      setNotes('Passed dimensional & functional inspection');
                    }}
                    className="px-2.5 py-1 text-[11px] bg-[#0070F2] text-white rounded inline-flex items-center gap-1"
                  >
                    <ClipboardCheck className="w-3 h-3" /><span>Record Result</span>
                  </button>
                ) : (
                  <span className="text-[11px] text-[#556B82]">{l.inspector}</span>
                ),
            },
          ]}
        />
      )}

      {tab === 'notifications' && (
        <DataTable
          data={state.qualityNotifications}
          columns={[
            { key: 'id', header: 'Notification', render: (n) => <span className="font-mono text-xs font-semibold text-[#0070F2]">{n.notificationId}</span> },
            { key: 'lot', header: 'Lot / Material', render: (n) => <span className="font-mono text-xs">{n.lotNumber} · {n.materialNumber}</span> },
            { key: 'sev', header: 'Severity', render: (n) => <StatusLabel status={n.severity} /> },
            { key: 'sum', header: 'Defect Summary', render: (n) => <span className="text-xs">{n.issueSummary}</span> },
            { key: 'st', header: 'Status', render: (n) => <StatusLabel status={n.status} /> },
          ]}
        />
      )}

      {tab === 'vendor-quality' && (
        <DataTable
          data={state.vendors}
          columns={[
            { key: 'v', header: 'Vendor', render: (v) => <span className="text-xs font-medium">{v.vendorCode} · {v.name}</span> },
            { key: 'q', header: 'Quality Performance', align: 'right', sortValue: (v) => v.qualityPerformance, render: (v) => <span className="font-mono text-xs font-semibold">{v.qualityPerformance}%</span> },
            { key: 'r', header: 'Rating', align: 'right', render: (v) => <span className="font-mono text-xs">{v.vendorRating} / 5.0</span> },
            { key: 'st', header: 'Status', render: (v) => <StatusLabel status={v.status} /> },
          ]}
        />
      )}

      {evalTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              evaluateInspectionLot(evalTarget.lotNumber, inspQty, defQty, decision, notes);
              setEvalTarget(null);
            }}
            className="w-full max-w-md bg-white dark:bg-slate-900 border rounded-md p-5 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="text-sm font-semibold">Record Quality Results &amp; Usage Decision · {evalTarget.lotNumber}</h3>
              <button type="button" onClick={() => setEvalTarget(null)}><X className="w-4 h-4" /></button>
            </div>
            <div><label className="block text-[#556B82] mb-1">Inspected Quantity (Lot: {evalTarget.lotQuantity})</label><input type="number" min={1} max={evalTarget.lotQuantity} value={inspQty} onChange={(e) => setInspQty(Number(e.target.value))} className="w-full px-2.5 py-1.5 border rounded font-mono bg-[#F5F6F7] dark:bg-slate-950" /></div>
            <div><label className="block text-[#556B82] mb-1">Defective Quantity</label><input type="number" min={0} max={inspQty} value={defQty} onChange={(e) => setDefQty(Number(e.target.value))} className="w-full px-2.5 py-1.5 border rounded font-mono bg-[#F5F6F7] dark:bg-slate-950" /></div>
            <div>
              <label className="block text-[#556B82] mb-1">Usage Decision (Stock Posting)</label>
              <select value={decision} onChange={(e) => setDecision(e.target.value as InspectionLot['decision'])} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950">
                <option value="Accepted (Unrestricted)">Accepted (Release to Unrestricted Stock)</option>
                <option value="Partial Release">Partial Release (Good to Unrestricted, Defect to Blocked)</option>
                <option value="Rejected (Blocked)">Rejected (Move Entire Lot to Blocked Stock)</option>
              </select>
            </div>
            <div><label className="block text-[#556B82] mb-1">Defect / Inspection Notes</label><input value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950" /></div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEvalTarget(null)} className="px-3 py-1.5 border rounded">Cancel</button>
              <button type="submit" className="px-3 py-1.5 bg-[#0070F2] text-white rounded">Post Usage Decision</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
