import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  Edit2,
  Eye,
  FileDown,
  Plus,
  RotateCcw,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import { PurchaseOrder, PurchaseRequisition } from '../../types/erp';
import { exportToPDF, formatINR } from '../../utils/exportUtils';
import { DataTable, KPITile, StatusLabel, SubTabBar } from '../ui/ERPPrimitives';

export const ProcurementModule: React.FC = () => {
  const {
    state,
    activeSubTab,
    activeMode,
    activeUser,
    activeRole,
    navigateToModule,
    createPR,
    updatePR,
    deletePR,
    submitPR,
    createRFQ,
    recordQuotation,
    awardQuotationToPO,
    createPO,
    releasePO,
    postGoodsReceipt,
    reverseGoodsReceipt,
    createVendorInvoice,
    decideApproval,
    notify,
  } = useERP();

  const [tab, setTab] = useState<string>(activeSubTab === 'overview' ? 'pr' : activeSubTab);
  useEffect(() => {
    if (activeSubTab && activeSubTab !== 'overview') setTab(activeSubTab);
  }, [activeSubTab]);

  // PR Form State
  const [prFormOpen, setPrFormOpen] = useState(false);
  const [prEditTarget, setPrEditTarget] = useState<PurchaseRequisition | null>(null);
  const [prMat, setPrMat] = useState(state.materials[0]?.materialNumber ?? 'MAT-1001');
  const [prQty, setPrQty] = useState(100);
  const [prDelDate, setPrDelDate] = useState('2026-12-12');
  const [prAccount, setPrAccount] = useState<'Stock' | 'Cost Centre' | 'Production Order'>('Stock');
  const [prCostCentre, setPrCostCentre] = useState('CC-1000-INV');
  const [prNotes, setPrNotes] = useState('');

  // RFQ Form State
  const [rfqFormOpen, setRfqFormOpen] = useState(false);
  const [rfqPrRef, setRfqPrRef] = useState('');
  const [rfqMat, setRfqMat] = useState(state.materials[0]?.materialNumber ?? 'MAT-1001');
  const [rfqQty, setRfqQty] = useState(120);
  const [rfqDeadline, setRfqDeadline] = useState('2026-12-08');
  const [rfqVendors, setRfqVendors] = useState<string[]>(['VND-1001', 'VND-1002', 'VND-1003']);

  // Quotation Entry (ME47)
  const [quoteModal, setQuoteModal] = useState<{
    rfqNumber: string;
    vendorCode: string;
    quotedPrice: number;
    deliveryDays: number;
    transportationCost: number;
  } | null>(null);

  // Comparison selected RFQ
  const [compareRfq, setCompareRfq] = useState<string>(state.rfqs[0]?.rfqNumber ?? '');

  // PO Form State (ME21N)
  const [poFormOpen, setPoFormOpen] = useState(false);
  const [poViewTarget, setPoViewTarget] = useState<PurchaseOrder | null>(null);
  const [poVendor, setPoVendor] = useState(state.vendors[0]?.vendorCode ?? 'VND-1001');
  const [poMat, setPoMat] = useState(state.materials[0]?.materialNumber ?? 'MAT-1001');
  const [poQty, setPoQty] = useState(100);
  const [poPrice, setPoPrice] = useState(state.materials[0]?.standardPrice ?? 1450);
  const [poFreight, setPoFreight] = useState(3500);
  const [poDelDate, setPoDelDate] = useState('2026-12-14');
  const [poPrRef, setPoPrRef] = useState('');

  // MIGO Goods Receipt State
  const [migoPo, setMigoPo] = useState('');
  const [migoRecvQty, setMigoRecvQty] = useState(0);
  const [migoDamaged, setMigoDamaged] = useState(0);
  const [migoRejected, setMigoRejected] = useState(0);
  const [migoBatch, setMigoBatch] = useState('B26991');
  const [migoSloc, setMigoSloc] = useState('RM01');
  const [migoAllowExcess, setMigoAllowExcess] = useState(false);

  // MIRO Invoice Verification State
  const [miroPo, setMiroPo] = useState('');
  const [miroGr, setMiroGr] = useState('');
  const [miroInvRef, setMiroInvRef] = useState(`VINV-${Math.floor(1000 + Math.random() * 9000)}`);
  const [miroQty, setMiroQty] = useState(0);
  const [miroPrice, setMiroPrice] = useState(0);

  useEffect(() => {
    if (activeMode === 'create') {
      if (tab === 'pr') setPrFormOpen(true);
      if (tab === 'rfq') setRfqFormOpen(true);
      if (tab === 'po') setPoFormOpen(true);
    }
  }, [activeMode, tab]);

  const openPOsForGR = useMemo(
    () => state.purchaseOrders.filter((p) => p.approvalStatus === 'Approved' && p.releaseStatus !== 'Fully Received'),
    [state.purchaseOrders]
  );

  const selectedMigoPO = state.purchaseOrders.find((p) => p.poNumber === migoPo) ?? openPOsForGR[0];

  useEffect(() => {
    if (selectedMigoPO && !migoPo) {
      setMigoPo(selectedMigoPO.poNumber);
      setMigoRecvQty(Math.max(0, selectedMigoPO.quantity - selectedMigoPO.receivedQuantity));
      setMigoSloc(selectedMigoPO.storageLocation);
    }
  }, [selectedMigoPO, migoPo]);

  const grsForMiro = useMemo(
    () => state.goodsReceipts.filter((g) => !g.reversed),
    [state.goodsReceipts]
  );

  const selectedMiroGR = state.goodsReceipts.find((g) => g.grNumber === miroGr) ?? grsForMiro[0];
  const selectedMiroPO = selectedMiroGR
    ? state.purchaseOrders.find((p) => p.poNumber === selectedMiroGR.poNumber)
    : undefined;

  useEffect(() => {
    if (selectedMiroGR && !miroGr) {
      setMiroGr(selectedMiroGR.grNumber);
      setMiroPo(selectedMiroGR.poNumber);
      setMiroQty(selectedMiroGR.acceptedQuantity);
      const p = state.purchaseOrders.find((x) => x.poNumber === selectedMiroGR.poNumber);
      if (p) setMiroPrice(p.unitPrice);
    }
  }, [selectedMiroGR, miroGr, state.purchaseOrders]);

  const comparisonQuotes = useMemo(() => {
    const list = state.vendorQuotations.filter((q) => q.rfqNumber === compareRfq);
    return [...list].sort((a, b) => a.totalProcurementCost - b.totalProcurementCost);
  }, [compareRfq, state.vendorQuotations]);

  const totalSpend = useMemo(
    () => state.purchaseOrders.reduce((s, p) => s + p.totalPoValue, 0),
    [state.purchaseOrders]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-[#1D2D3E] dark:text-slate-100">
            Procurement Management (SAP MM)
          </h1>
          <p className="text-xs text-[#556B82] dark:text-slate-400">
            End-to-end Source-to-Pay: Purchase Requisition → RFQ → Price Comparison → Purchase Order → Goods Receipt → 3-Way Invoice Match
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <KPITile label="Purchase Requisitions" value={state.purchaseRequisitions.length} subtext={`${state.purchaseRequisitions.filter((p) => p.approvalStatus === 'Pending Approval').length} pending approval`} />
        <KPITile label="Active RFQs / Quotations" value={`${state.rfqs.length} / ${state.vendorQuotations.length}`} subtext="Ready for ME49 comparison" />
        <KPITile label="Total Committed PO Spend" value={formatINR(totalSpend)} subtext={`${state.purchaseOrders.length} Purchase Orders`} tone="primary" />
        <KPITile
          label="MIRO Invoice Exceptions"
          value={state.vendorInvoices.filter((i) => i.matchStatus !== 'Matched').length}
          subtext={`${state.vendorInvoices.length} total vendor invoices`}
          tone="warning"
        />
      </div>

      <SubTabBar
        tabs={[
          { id: 'pr', label: `Purchase Requisitions (${state.purchaseRequisitions.length})`, tcode: 'ME51N' },
          { id: 'rfq', label: `RFQs & Quotes (${state.rfqs.length})`, tcode: 'ME41/47' },
          { id: 'comparison', label: 'Quotation Comparison', tcode: 'ME49' },
          { id: 'po', label: `Purchase Orders (${state.purchaseOrders.length})`, tcode: 'ME21N' },
          { id: 'migo', label: `Goods Receipt (${state.goodsReceipts.length})`, tcode: 'MIGO' },
          { id: 'miro', label: `Invoice Verification (${state.vendorInvoices.length})`, tcode: 'MIRO' },
        ]}
        active={tab}
        onChange={(id) => {
          setTab(id);
          navigateToModule('procurement', id);
        }}
      />

      {/* TAB 1: PURCHASE REQUISITIONS (ME51N) */}
      {tab === 'pr' && (
        <div className="space-y-4">
          {prFormOpen && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const mat = state.materials.find((m) => m.materialNumber === prMat);
                if (!mat || prQty <= 0) {
                  notify('error', 'Validation Error', 'Select a valid material and positive quantity.');
                  return;
                }
                if (prEditTarget) {
                  updatePR({
                    ...prEditTarget,
                    materialNumber: mat.materialNumber,
                    materialDescription: mat.description,
                    quantity: prQty,
                    deliveryDate: prDelDate,
                    accountAssignment: prAccount,
                    costCentre: prCostCentre,
                    notes: prNotes,
                  });
                } else {
                  createPR({
                    materialNumber: mat.materialNumber,
                    materialDescription: mat.description,
                    quantity: prQty,
                    unit: mat.baseUom,
                    deliveryDate: prDelDate,
                    plantCode: mat.plantCode,
                    storageLocation: mat.storageLocation,
                    purchasingGroup: 'PG1',
                    estimatedPrice: mat.standardPrice,
                    accountAssignment: prAccount,
                    costCentre: prCostCentre,
                    requester: activeUser.fullName,
                    submitImmediately: true,
                    notes: prNotes,
                  });
                }
                setPrFormOpen(false);
                setPrEditTarget(null);
              }}
              className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-4 space-y-3 text-xs"
            >
              <div className="flex items-center justify-between border-b pb-2">
                <h3 className="text-sm font-semibold">
                  {prEditTarget ? `Change Purchase Requisition ${prEditTarget.prNumber} (ME52N)` : 'Create Purchase Requisition (ME51N)'}
                </h3>
                <button type="button" onClick={() => { setPrFormOpen(false); setPrEditTarget(null); }}><X className="w-4 h-4" /></button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[#556B82] mb-1">Material *</label>
                  <select value={prMat} onChange={(e) => setPrMat(e.target.value)} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950">
                    {state.materials.map((m) => (
                      <option key={m.materialNumber} value={m.materialNumber}>
                        {m.materialNumber} · {m.description} ({formatINR(m.standardPrice)})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[#556B82] mb-1">Quantity *</label>
                  <input type="number" min={1} value={prQty} onChange={(e) => setPrQty(Number(e.target.value))} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono" />
                </div>
                <div>
                  <label className="block text-[#556B82] mb-1">Required Delivery Date *</label>
                  <input type="date" value={prDelDate} onChange={(e) => setPrDelDate(e.target.value)} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono" />
                </div>
                <div>
                  <label className="block text-[#556B82] mb-1">Account Assignment</label>
                  <select value={prAccount} onChange={(e) => setPrAccount(e.target.value as 'Stock')} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950">
                    <option value="Stock">Stock</option>
                    <option value="Cost Centre">Cost Centre</option>
                    <option value="Production Order">Production Order</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[#556B82] mb-1">Cost Centre</label>
                  <input value={prCostCentre} onChange={(e) => setPrCostCentre(e.target.value)} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[#556B82] mb-1">Requisition Justification</label>
                  <input value={prNotes} onChange={(e) => setPrNotes(e.target.value)} placeholder="e.g., Replenish safety stock buffer" className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950" />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setPrFormOpen(false)} className="px-3 py-1.5 border rounded">Cancel</button>
                <button type="submit" className="px-4 py-1.5 bg-[#0070F2] text-white rounded hover:bg-[#0058C4]">
                  {prEditTarget ? 'Save Changes' : 'Create & Submit PR'}
                </button>
              </div>
            </form>
          )}

          <DataTable
            data={state.purchaseRequisitions}
            searchPlaceholder="Search PR Number, Material, Requester, Status..."
            searchFilter={(p, q) =>
              p.prNumber.toLowerCase().includes(q) ||
              p.materialNumber.toLowerCase().includes(q) ||
              p.materialDescription.toLowerCase().includes(q) ||
              p.approvalStatus.toLowerCase().includes(q)
            }
            toolbarExtra={
              <button
                type="button"
                onClick={() => {
                  setPrEditTarget(null);
                  setPrFormOpen(true);
                }}
                className="px-3.5 py-1.5 bg-[#0070F2] text-white text-xs font-medium rounded hover:bg-[#0058C4] inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create PR (ME51N)</span>
              </button>
            }
            columns={[
              {
                key: 'pr',
                header: 'PR Number',
                sortValue: (p) => p.prNumber,
                render: (p) => (
                  <div>
                    <div className="font-mono text-xs font-semibold text-[#0070F2]">{p.prNumber}</div>
                    <div className="text-[11px] text-[#556B82] font-mono">{p.documentDate}</div>
                  </div>
                ),
              },
              {
                key: 'mat',
                header: 'Material & Plant',
                render: (p) => (
                  <div>
                    <div className="text-xs font-medium">{p.materialNumber} · {p.materialDescription}</div>
                    <div className="text-[11px] text-[#556B82]">Plant {p.plantCode} · {p.accountAssignment} ({p.costCentre})</div>
                  </div>
                ),
              },
              {
                key: 'qty',
                header: 'Qty / Est. Value',
                align: 'right',
                sortValue: (p) => p.quantity * p.estimatedPrice,
                render: (p) => (
                  <div className="font-mono text-xs">
                    <div>{p.quantity} {p.unit}</div>
                    <div className="text-[11px] text-[#556B82]">{formatINR(p.quantity * p.estimatedPrice)}</div>
                  </div>
                ),
              },
              {
                key: 'status',
                header: 'Status & Downstream',
                render: (p) => (
                  <div className="space-y-1">
                    <StatusLabel status={p.approvalStatus} />
                    {(p.linkedRfqNumber || p.linkedPoNumber) && (
                      <div className="text-[11px] font-mono text-[#556B82]">
                        {p.linkedRfqNumber && `RFQ: ${p.linkedRfqNumber}`} {p.linkedPoNumber && `· PO: ${p.linkedPoNumber}`}
                      </div>
                    )}
                  </div>
                ),
              },
              {
                key: 'actions',
                header: 'Actions',
                align: 'right',
                render: (p) => (
                  <div className="inline-flex items-center gap-1">
                    {p.approvalStatus === 'Draft' && (
                      <button
                        type="button"
                        onClick={() => submitPR(p.prNumber)}
                        className="px-2 py-1 text-[11px] bg-[#0070F2] text-white rounded"
                      >
                        Submit
                      </button>
                    )}
                    {p.approvalStatus === 'Approved' && !p.linkedRfqNumber && (
                      <button
                        type="button"
                        onClick={() => {
                          setRfqPrRef(p.prNumber);
                          setRfqMat(p.materialNumber);
                          setRfqQty(p.quantity);
                          setRfqFormOpen(true);
                          setTab('rfq');
                        }}
                        className="px-2 py-1 text-[11px] border border-[#0070F2] text-[#0070F2] rounded hover:bg-[#EBF5FF]"
                      >
                        → RFQ
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setPrEditTarget(p);
                        setPrMat(p.materialNumber);
                        setPrQty(p.quantity);
                        setPrDelDate(p.deliveryDate);
                        setPrAccount(p.accountAssignment);
                        setPrCostCentre(p.costCentre);
                        setPrNotes(p.notes ?? '');
                        setPrFormOpen(true);
                      }}
                      className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-[#0070F2]"
                      title="Edit (ME52N)"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deletePR(p.prNumber)}
                      className="p-1.5 rounded hover:bg-red-50 text-red-600"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ),
              },
            ]}
          />
        </div>
      )}

      {/* TAB 2: RFQ & QUOTATIONS (ME41 / ME47) */}
      {tab === 'rfq' && (
        <div className="space-y-4">
          {rfqFormOpen && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (rfqVendors.length < 2) {
                  notify('error', 'Select Vendors', 'Select at least 2 vendors for competitive RFQ.');
                  return;
                }
                const mat = state.materials.find((m) => m.materialNumber === rfqMat);
                const created = createRFQ({
                  prNumber: rfqPrRef || undefined,
                  materialNumber: rfqMat,
                  quantity: rfqQty,
                  plantCode: mat?.plantCode ?? '1000',
                  deadlineDate: rfqDeadline,
                  invitedVendorCodes: rfqVendors,
                });
                if (created) {
                  setCompareRfq(created.rfqNumber);
                  setRfqFormOpen(false);
                }
              }}
              className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-4 space-y-3 text-xs"
            >
              <div className="flex items-center justify-between border-b pb-2">
                <h3 className="text-sm font-semibold">Create Request for Quotation (ME41)</h3>
                <button type="button" onClick={() => setRfqFormOpen(false)}><X className="w-4 h-4" /></button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[#556B82] mb-1">Reference PR (Optional)</label>
                  <select
                    value={rfqPrRef}
                    onChange={(e) => {
                      setRfqPrRef(e.target.value);
                      const pr = state.purchaseRequisitions.find((p) => p.prNumber === e.target.value);
                      if (pr) {
                        setRfqMat(pr.materialNumber);
                        setRfqQty(pr.quantity);
                      }
                    }}
                    className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950"
                  >
                    <option value="">Standalone RFQ</option>
                    {state.purchaseRequisitions.filter((p) => p.approvalStatus === 'Approved').map((p) => (
                      <option key={p.prNumber} value={p.prNumber}>{p.prNumber} ({p.materialNumber})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[#556B82] mb-1">Material *</label>
                  <select value={rfqMat} onChange={(e) => setRfqMat(e.target.value)} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950">
                    {state.materials.map((m) => <option key={m.materialNumber} value={m.materialNumber}>{m.materialNumber} · {m.description}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[#556B82] mb-1">Required Quantity *</label>
                  <input type="number" min={1} value={rfqQty} onChange={(e) => setRfqQty(Number(e.target.value))} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono" />
                </div>
                <div>
                  <label className="block text-[#556B82] mb-1">Quotation Deadline *</label>
                  <input type="date" value={rfqDeadline} onChange={(e) => setRfqDeadline(e.target.value)} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono" />
                </div>
              </div>
              <div>
                <label className="block text-[#556B82] mb-1.5">Invite Multiple Vendors (Select 2+):</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-36 overflow-y-auto p-2 border rounded bg-[#F5F6F7] dark:bg-slate-950">
                  {state.vendors.filter((v) => v.status === 'Active').map((v) => {
                    const checked = rfqVendors.includes(v.vendorCode);
                    return (
                      <label key={v.vendorCode} className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setRfqVendors((prev) =>
                              checked ? prev.filter((x) => x !== v.vendorCode) : [...prev, v.vendorCode]
                            )
                          }
                        />
                        <span className="truncate">{v.vendorCode} · {v.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setRfqFormOpen(false)} className="px-3 py-1.5 border rounded">Cancel</button>
                <button type="submit" className="px-4 py-1.5 bg-[#0070F2] text-white rounded inline-flex items-center gap-1.5">
                  <Send className="w-3.5 h-3.5" />
                  <span>Send Simulated RFQ</span>
                </button>
              </div>
            </form>
          )}

          <DataTable
            data={state.rfqs}
            searchPlaceholder="Search RFQ Number, Material, PR..."
            searchFilter={(r, q) =>
              r.rfqNumber.toLowerCase().includes(q) ||
              r.materialNumber.toLowerCase().includes(q) ||
              (r.prNumber ?? '').toLowerCase().includes(q)
            }
            toolbarExtra={
              <button
                type="button"
                onClick={() => setRfqFormOpen(true)}
                className="px-3.5 py-1.5 bg-[#0070F2] text-white text-xs font-medium rounded hover:bg-[#0058C4] inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create RFQ (ME41)</span>
              </button>
            }
            columns={[
              {
                key: 'rfq',
                header: 'RFQ / PR Ref',
                sortValue: (r) => r.rfqNumber,
                render: (r) => (
                  <div>
                    <div className="font-mono text-xs font-semibold text-[#0070F2]">{r.rfqNumber}</div>
                    <div className="text-[11px] font-mono text-[#556B82]">{r.prNumber ? `PR: ${r.prNumber}` : 'Direct RFQ'} · Due {r.deadlineDate}</div>
                  </div>
                ),
              },
              {
                key: 'mat',
                header: 'Material & Quantity',
                render: (r) => (
                  <div>
                    <div className="text-xs font-medium">{r.materialNumber} · {r.materialDescription}</div>
                    <div className="text-[11px] font-mono text-[#556B82]">{r.quantity} {r.unit} · Plant {r.plantCode}</div>
                  </div>
                ),
              },
              {
                key: 'vendors',
                header: 'Invited Vendors',
                render: (r) => <span className="font-mono text-xs">{r.invitedVendorCodes.join(', ')}</span>,
              },
              {
                key: 'status',
                header: 'Status',
                render: (r) => <StatusLabel status={r.status} />,
              },
              {
                key: 'actions',
                header: 'Actions',
                align: 'right',
                render: (r) => (
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const mat = state.materials.find((m) => m.materialNumber === r.materialNumber);
                        setQuoteModal({
                          rfqNumber: r.rfqNumber,
                          vendorCode: r.invitedVendorCodes[0],
                          quotedPrice: mat?.standardPrice ?? 1000,
                          deliveryDays: 7,
                          transportationCost: 2500,
                        });
                      }}
                      className="px-2 py-1 text-[11px] border border-[#D9E0E6] dark:border-slate-700 rounded hover:border-[#0070F2]"
                    >
                      Enter Quote (ME47)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCompareRfq(r.rfqNumber);
                        setTab('comparison');
                      }}
                      className="px-2 py-1 text-[11px] bg-[#0070F2] text-white rounded"
                    >
                      Compare (ME49)
                    </button>
                  </div>
                ),
              },
            ]}
          />
        </div>
      )}

      {/* TAB 3: QUOTATION COMPARISON (ME49) */}
      {tab === 'comparison' && (
        <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold">Vendor Quotation Price &amp; Value Comparison (ME49)</h3>
              <p className="text-xs text-[#556B82]">Best-value supplier (lowest total landed cost) is highlighted for 1-click Purchase Order creation.</p>
            </div>
            <select
              value={compareRfq}
              onChange={(e) => setCompareRfq(e.target.value)}
              className="px-3 py-1.5 text-xs border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
            >
              {state.rfqs.map((r) => (
                <option key={r.rfqNumber} value={r.rfqNumber}>
                  {r.rfqNumber} — {r.materialNumber} ({r.quantity} {r.unit})
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F5F6F7] dark:bg-slate-950 border-b border-[#D9E0E6] dark:border-slate-800 text-[#556B82]">
                  <th className="p-3">Rank</th>
                  <th className="p-3">Vendor</th>
                  <th className="p-3 text-right">Quoted Price</th>
                  <th className="p-3 text-right">Delivery Time</th>
                  <th className="p-3">Payment Terms</th>
                  <th className="p-3 text-right">Quality / Reliability</th>
                  <th className="p-3 text-right">Freight Cost</th>
                  <th className="p-3 text-right">Total Procurement Cost</th>
                  <th className="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E9EE] dark:divide-slate-800">
                {comparisonQuotes.map((q, idx) => {
                  const isBest = idx === 0;
                  const rfqObj = state.rfqs.find((r) => r.rfqNumber === q.rfqNumber);
                  return (
                    <tr key={q.id} className={isBest ? 'bg-emerald-50/50 dark:bg-emerald-950/20' : ''}>
                      <td className="p-3 font-mono font-semibold">
                        {isBest ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                            <Award className="w-4 h-4" /> #1 Best Value
                          </span>
                        ) : (
                          `#${idx + 1}`
                        )}
                      </td>
                      <td className="p-3">
                        <div className="font-semibold">{q.vendorName}</div>
                        <div className="font-mono text-[11px] text-[#556B82]">{q.vendorCode}</div>
                      </td>
                      <td className="p-3 text-right font-mono">{formatINR(q.quotedPrice)}</td>
                      <td className="p-3 text-right font-mono">{q.deliveryDays} days</td>
                      <td className="p-3">{q.paymentTerms}</td>
                      <td className="p-3 text-right font-mono">{q.qualityRating}% / {q.reliabilityScore}%</td>
                      <td className="p-3 text-right font-mono">{formatINR(q.transportationCost)}</td>
                      <td className="p-3 text-right font-mono font-semibold text-[#1D2D3E] dark:text-slate-100">
                        {formatINR(q.totalProcurementCost)}
                      </td>
                      <td className="p-3 text-right">
                        {rfqObj?.linkedPoNumber ? (
                          <span className="font-mono text-[11px] text-emerald-700">PO: {rfqObj.linkedPoNumber}</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              const po = awardQuotationToPO(q.rfqNumber, q.id);
                              if (po) setTab('po');
                            }}
                            className="px-2.5 py-1 bg-[#0070F2] text-white rounded hover:bg-[#0058C4] inline-flex items-center gap-1"
                          >
                            <span>Select &amp; Create PO</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: PURCHASE ORDERS (ME21N / ME22N / ME23N) */}
      {tab === 'po' && (
        <div className="space-y-4">
          {poFormOpen && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const mat = state.materials.find((m) => m.materialNumber === poMat);
                if (!mat || poQty <= 0) return;
                createPO({
                  vendorCode: poVendor,
                  materialNumber: poMat,
                  quantity: poQty,
                  unitPrice: poPrice,
                  plantCode: mat.plantCode,
                  storageLocation: mat.storageLocation,
                  deliveryDate: poDelDate,
                  freightCharges: poFreight,
                  linkedPrNumber: poPrRef || undefined,
                });
                setPoFormOpen(false);
              }}
              className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-4 space-y-3 text-xs"
            >
              <div className="flex items-center justify-between border-b pb-2">
                <h3 className="text-sm font-semibold">Create Purchase Order (ME21N)</h3>
                <button type="button" onClick={() => setPoFormOpen(false)}><X className="w-4 h-4" /></button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[#556B82] mb-1">Vendor *</label>
                  <select value={poVendor} onChange={(e) => setPoVendor(e.target.value)} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950">
                    {state.vendors.map((v) => <option key={v.vendorCode} value={v.vendorCode}>{v.vendorCode} · {v.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[#556B82] mb-1">Material *</label>
                  <select
                    value={poMat}
                    onChange={(e) => {
                      setPoMat(e.target.value);
                      const m = state.materials.find((x) => x.materialNumber === e.target.value);
                      if (m) setPoPrice(m.standardPrice);
                    }}
                    className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950"
                  >
                    {state.materials.map((m) => <option key={m.materialNumber} value={m.materialNumber}>{m.materialNumber} · {m.description}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[#556B82] mb-1">Quantity *</label>
                  <input type="number" min={1} value={poQty} onChange={(e) => setPoQty(Number(e.target.value))} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono" />
                </div>
                <div>
                  <label className="block text-[#556B82] mb-1">Unit Price (INR) *</label>
                  <input type="number" min={1} value={poPrice} onChange={(e) => setPoPrice(Number(e.target.value))} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono" />
                </div>
                <div>
                  <label className="block text-[#556B82] mb-1">Freight Charges (INR)</label>
                  <input type="number" min={0} value={poFreight} onChange={(e) => setPoFreight(Number(e.target.value))} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono" />
                </div>
                <div>
                  <label className="block text-[#556B82] mb-1">Delivery Date</label>
                  <input type="date" value={poDelDate} onChange={(e) => setPoDelDate(e.target.value)} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono" />
                </div>
                <div>
                  <label className="block text-[#556B82] mb-1">Reference PR</label>
                  <select value={poPrRef} onChange={(e) => setPoPrRef(e.target.value)} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950">
                    <option value="">None</option>
                    {state.purchaseRequisitions.filter((p) => p.approvalStatus === 'Approved').map((p) => (
                      <option key={p.prNumber} value={p.prNumber}>{p.prNumber}</option>
                    ))}
                  </select>
                </div>
                <div className="flex items-end">
                  <div className="w-full p-2 rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono">
                    Total incl. 18% GST: <strong>{formatINR((poQty * poPrice + poFreight) * 1.18)}</strong>
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setPoFormOpen(false)} className="px-3 py-1.5 border rounded">Cancel</button>
                <button type="submit" className="px-4 py-1.5 bg-[#0070F2] text-white rounded">Create PO</button>
              </div>
            </form>
          )}

          <DataTable
            data={state.purchaseOrders}
            searchPlaceholder="Search PO Number, Vendor, Material, Release Status..."
            searchFilter={(p, q) =>
              p.poNumber.toLowerCase().includes(q) ||
              p.vendorName.toLowerCase().includes(q) ||
              p.materialNumber.toLowerCase().includes(q) ||
              p.releaseStatus.toLowerCase().includes(q)
            }
            toolbarExtra={
              <button
                type="button"
                onClick={() => setPoFormOpen(true)}
                className="px-3.5 py-1.5 bg-[#0070F2] text-white text-xs font-medium rounded hover:bg-[#0058C4] inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create PO (ME21N)</span>
              </button>
            }
            columns={[
              {
                key: 'po',
                header: 'PO Number',
                sortValue: (p) => p.poNumber,
                render: (p) => (
                  <div>
                    <div className="font-mono text-xs font-semibold text-[#0070F2]">{p.poNumber}</div>
                    <div className="text-[11px] font-mono text-[#556B82]">
                      {p.linkedPrNumber || 'Direct'} {p.linkedRfqNumber ? `· ${p.linkedRfqNumber}` : ''}
                    </div>
                  </div>
                ),
              },
              {
                key: 'vendor',
                header: 'Vendor & Material',
                render: (p) => (
                  <div>
                    <div className="text-xs font-medium">{p.vendorName}</div>
                    <div className="text-[11px] text-[#556B82]">{p.materialNumber} · {p.materialDescription}</div>
                  </div>
                ),
              },
              {
                key: 'qty',
                header: 'Ordered / Recv',
                align: 'right',
                render: (p) => <span className="font-mono text-xs">{p.receivedQuantity} / {p.quantity} {p.unit}</span>,
              },
              {
                key: 'val',
                header: 'Total PO Value',
                align: 'right',
                sortValue: (p) => p.totalPoValue,
                render: (p) => <span className="font-mono text-xs font-medium">{formatINR(p.totalPoValue)}</span>,
              },
              {
                key: 'status',
                header: 'Approval & Receipt Status',
                render: (p) => (
                  <div className="flex flex-wrap gap-1">
                    <StatusLabel status={p.approvalStatus} />
                    <StatusLabel status={p.releaseStatus} />
                  </div>
                ),
              },
              {
                key: 'actions',
                header: 'Actions',
                align: 'right',
                render: (p) => (
                  <div className="inline-flex items-center gap-1">
                    {p.approvalStatus === 'Pending Approval' && activeRole.permissions.approvePO && (
                      <button
                        type="button"
                        onClick={() => releasePO(p.poNumber)}
                        className="px-2 py-1 text-[11px] bg-emerald-600 text-white rounded hover:bg-emerald-700"
                      >
                        Approve &amp; Release
                      </button>
                    )}
                    {p.releaseStatus === 'Released' || p.releaseStatus === 'Partially Received' ? (
                      <button
                        type="button"
                        onClick={() => {
                          setMigoPo(p.poNumber);
                          setMigoRecvQty(Math.max(1, p.quantity - p.receivedQuantity));
                          setMigoSloc(p.storageLocation);
                          setTab('migo');
                        }}
                        className="px-2 py-1 text-[11px] bg-[#0070F2] text-white rounded"
                      >
                        Receive (MIGO)
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => setPoViewTarget(p)}
                      className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-[#556B82]"
                      title="Display PO (ME23N)"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        exportToPDF(
                          p.poNumber,
                          `Purchase Order ${p.poNumber}`,
                          `Vendor: ${p.vendorName} (${p.vendorCode}) · Payment Terms: ${p.paymentTerms}`,
                          ['Material', 'Description', 'Qty', 'Unit Price', 'Freight', 'GST 18%', 'Total Value'],
                          [[p.materialNumber, p.materialDescription, `${p.quantity} ${p.unit}`, formatINR(p.unitPrice), formatINR(p.freightCharges), formatINR(p.gstAmount), formatINR(p.totalPoValue)]]
                        )
                      }
                      className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-[#0070F2]"
                      title="Export PO PDF"
                    >
                      <FileDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ),
              },
            ]}
          />
        </div>
      )}

      {/* TAB 5: GOODS RECEIPT (MIGO) */}
      {tab === 'migo' && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!selectedMigoPO) return;
              postGoodsReceipt({
                poNumber: selectedMigoPO.poNumber,
                receivedQuantity: migoRecvQty,
                damagedQuantity: migoDamaged,
                rejectedQuantity: migoRejected,
                batchNumber: migoBatch,
                storageLocation: migoSloc,
                allowExcess: migoAllowExcess,
              });
            }}
            className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-5 space-y-4 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5">
              <div>
                <h3 className="text-sm font-semibold">Post Goods Receipt against Purchase Order (MIGO · Movement 101)</h3>
                <p className="text-xs text-[#556B82]">Supports Full, Partial, and Excess Receipt with automatic inventory, warehouse putaway &amp; FI-MM posting.</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[#556B82] mb-1">Released Purchase Order *</label>
                <select
                  value={migoPo}
                  onChange={(e) => {
                    setMigoPo(e.target.value);
                    const po = state.purchaseOrders.find((p) => p.poNumber === e.target.value);
                    if (po) {
                      setMigoRecvQty(Math.max(0, po.quantity - po.receivedQuantity));
                      setMigoSloc(po.storageLocation);
                    }
                  }}
                  className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
                >
                  {openPOsForGR.map((p) => (
                    <option key={p.poNumber} value={p.poNumber}>
                      {p.poNumber} · {p.materialNumber} (Open: {p.quantity - p.receivedQuantity} {p.unit}) · {p.vendorName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">Received Qty *</label>
                <input type="number" min={1} value={migoRecvQty} onChange={(e) => setMigoRecvQty(Number(e.target.value))} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono" />
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">Storage Location *</label>
                <select value={migoSloc} onChange={(e) => setMigoSloc(e.target.value)} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950">
                  <option value="RM01">RM01 – Raw Materials</option>
                  <option value="FG01">FG01 – Finished Goods</option>
                  <option value="SP01">SP01 – Spare Parts</option>
                  <option value="PK01">PK01 – Packaging Materials</option>
                </select>
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">Damaged Qty</label>
                <input type="number" min={0} value={migoDamaged} onChange={(e) => setMigoDamaged(Number(e.target.value))} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono" />
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">Rejected Qty</label>
                <input type="number" min={0} value={migoRejected} onChange={(e) => setMigoRejected(Number(e.target.value))} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono" />
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">Batch Number *</label>
                <input value={migoBatch} onChange={(e) => setMigoBatch(e.target.value)} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono" />
              </div>
              <div className="flex items-end">
                <label className="flex items-center gap-2 cursor-pointer py-1.5">
                  <input type="checkbox" checked={migoAllowExcess} onChange={(e) => setMigoAllowExcess(e.target.checked)} />
                  <span>Allow Excess Tolerance</span>
                </label>
              </div>
            </div>
            <div className="flex justify-end">
              <button type="submit" disabled={!selectedMigoPO} className="px-4 py-2 bg-[#0070F2] text-white rounded hover:bg-[#0058C4] font-medium">
                Post Goods Receipt (MIGO 101)
              </button>
            </div>
          </form>

          <DataTable
            data={state.goodsReceipts}
            searchPlaceholder="Search GR Number, PO Number, Material, Batch..."
            searchFilter={(g, q) =>
              g.grNumber.toLowerCase().includes(q) ||
              g.poNumber.toLowerCase().includes(q) ||
              g.materialNumber.toLowerCase().includes(q)
            }
            columns={[
              { key: 'gr', header: 'GR / Mat Doc', render: (g) => <div className="font-mono text-xs"><div className="font-semibold text-[#0070F2]">{g.grNumber}</div><div className="text-[11px] text-[#556B82]">{g.materialDocNumber}</div></div> },
              { key: 'po', header: 'PO & Material', render: (g) => <div><div className="text-xs font-medium">{g.poNumber} · {g.materialNumber}</div><div className="text-[11px] text-[#556B82]">{g.materialDescription}</div></div> },
              { key: 'qty', header: 'Recv / Accepted / Blocked', align: 'right', render: (g) => <span className="font-mono text-xs">{g.receivedQuantity} / {g.acceptedQuantity} / {g.damagedQuantity + g.rejectedQuantity}</span> },
              { key: 'type', header: 'GR Type', render: (g) => <StatusLabel status={g.reversed ? 'Reversal' : g.grType} /> },
              {
                key: 'act',
                header: 'Actions',
                align: 'right',
                render: (g) => (
                  <div className="inline-flex items-center gap-1.5">
                    {!g.reversed && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setMiroGr(g.grNumber);
                            setMiroPo(g.poNumber);
                            setMiroQty(g.acceptedQuantity);
                            const p = state.purchaseOrders.find((x) => x.poNumber === g.poNumber);
                            if (p) setMiroPrice(p.unitPrice);
                            setTab('miro');
                          }}
                          className="px-2 py-1 text-[11px] bg-[#0070F2] text-white rounded"
                        >
                          Verify Invoice (MIRO)
                        </button>
                        <button
                          type="button"
                          onClick={() => reverseGoodsReceipt(g.grNumber)}
                          className="px-2 py-1 text-[11px] border border-red-200 text-red-600 rounded hover:bg-red-50 inline-flex items-center gap-1"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Reverse (102)</span>
                        </button>
                      </>
                    )}
                  </div>
                ),
              },
            ]}
          />
        </div>
      )}

      {/* TAB 6: INVOICE VERIFICATION (MIRO 3-WAY MATCH) */}
      {tab === 'miro' && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!selectedMiroGR || !selectedMiroPO) return;
              createVendorInvoice({
                poNumber: selectedMiroPO.poNumber,
                grNumber: selectedMiroGR.grNumber,
                vendorInvoiceRef: miroInvRef,
                invoicedQuantity: miroQty,
                invoicedUnitPrice: miroPrice,
              });
            }}
            className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-5 space-y-4 text-xs"
          >
            <div>
              <h3 className="text-sm font-semibold">Incoming Vendor Invoice &amp; 3-Way Matching (MIRO)</h3>
              <p className="text-xs text-[#556B82]">Automatically compares Purchase Order vs. Goods Receipt vs. Vendor Invoice for quantity and price discrepancies.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[#556B82] mb-1">Reference Goods Receipt &amp; PO *</label>
                <select
                  value={miroGr}
                  onChange={(e) => {
                    const gr = state.goodsReceipts.find((g) => g.grNumber === e.target.value);
                    if (gr) {
                      setMiroGr(gr.grNumber);
                      setMiroPo(gr.poNumber);
                      setMiroQty(gr.acceptedQuantity);
                      const p = state.purchaseOrders.find((x) => x.poNumber === gr.poNumber);
                      if (p) setMiroPrice(p.unitPrice);
                    }
                  }}
                  className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
                >
                  {grsForMiro.map((g) => (
                    <option key={g.grNumber} value={g.grNumber}>
                      {g.grNumber} · {g.poNumber} · {g.materialNumber} (GR Qty: {g.acceptedQuantity})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">Vendor Invoice Ref *</label>
                <input value={miroInvRef} onChange={(e) => setMiroInvRef(e.target.value)} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono" />
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">Invoiced Qty *</label>
                <input type="number" min={1} value={miroQty} onChange={(e) => setMiroQty(Number(e.target.value))} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono" />
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">Invoiced Unit Price (INR) *</label>
                <input type="number" min={1} value={miroPrice} onChange={(e) => setMiroPrice(Number(e.target.value))} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono" />
              </div>
              {selectedMiroPO && selectedMiroGR && (
                <div className="sm:col-span-3 p-2.5 rounded border border-[#E5E9EE] dark:border-slate-800 bg-[#F5F6F7] dark:bg-slate-950 flex flex-wrap items-center justify-between gap-3 font-mono">
                  <span>PO Qty: <strong>{selectedMiroPO.quantity}</strong> @ {formatINR(selectedMiroPO.unitPrice)}</span>
                  <span>GR Accepted: <strong>{selectedMiroGR.acceptedQuantity}</strong></span>
                  <span>
                    Qty Var:{' '}
                    <strong className={miroQty !== selectedMiroGR.acceptedQuantity ? 'text-red-600' : 'text-emerald-600'}>
                      {miroQty - selectedMiroGR.acceptedQuantity}
                    </strong>
                  </span>
                  <span>
                    Price Var:{' '}
                    <strong className={miroPrice !== selectedMiroPO.unitPrice ? 'text-red-600' : 'text-emerald-600'}>
                      {formatINR(miroPrice - selectedMiroPO.unitPrice)}
                    </strong>
                  </span>
                  <span>Invoice Total (incl. 18% GST): <strong>{formatINR(miroQty * miroPrice * 1.18)}</strong></span>
                </div>
              )}
            </div>
            <div className="flex justify-end">
              <button type="submit" className="px-4 py-2 bg-[#0070F2] text-white rounded hover:bg-[#0058C4] font-medium">
                Execute 3-Way Match &amp; Post (MIRO)
              </button>
            </div>
          </form>

          <DataTable
            data={state.vendorInvoices}
            searchPlaceholder="Search Invoice Number, PO, Vendor, Match Status..."
            searchFilter={(i, q) =>
              i.invoiceNumber.toLowerCase().includes(q) ||
              i.poNumber.toLowerCase().includes(q) ||
              i.vendorName.toLowerCase().includes(q) ||
              i.matchStatus.toLowerCase().includes(q)
            }
            columns={[
              { key: 'inv', header: 'Invoice / Ref', render: (i) => <div className="font-mono text-xs"><div className="font-semibold text-[#0070F2]">{i.invoiceNumber}</div><div className="text-[11px] text-[#556B82]">{i.vendorInvoiceRef}</div></div> },
              { key: 'ref', header: 'PO / GR Link', render: (i) => <div className="font-mono text-xs">{i.poNumber} · {i.grNumber}</div> },
              { key: 'qty', header: 'PO / GR / Inv Qty', align: 'right', render: (i) => <span className="font-mono text-xs">{i.poQuantity} / {i.grQuantity} / {i.invoicedQuantity}</span> },
              { key: 'amt', header: 'Total Invoice', align: 'right', sortValue: (i) => i.totalInvoiceAmount, render: (i) => <span className="font-mono text-xs font-medium">{formatINR(i.totalInvoiceAmount)}</span> },
              { key: 'match', header: '3-Way Match', render: (i) => <StatusLabel status={i.matchStatus} /> },
              { key: 'app', header: 'Approval', render: (i) => <StatusLabel status={i.approvalStatus} /> },
              {
                key: 'act',
                header: 'Finance Decision',
                align: 'right',
                render: (i) => {
                  const wf = state.approvals.find((a) => a.documentNumber === i.invoiceNumber && a.status === 'Pending Approval');
                  if (!wf) return <span className="text-[11px] text-[#556B82]">Processed</span>;
                  return (
                    <div className="inline-flex gap-1">
                      <button type="button" onClick={() => decideApproval(wf.id, 'Approved', 'Variance accepted by Finance')} className="p-1.5 rounded bg-emerald-600 text-white"><Check className="w-3 h-3" /></button>
                      <button type="button" onClick={() => decideApproval(wf.id, 'Rejected', 'Disputed with vendor')} className="p-1.5 rounded bg-red-600 text-white"><X className="w-3 h-3" /></button>
                    </div>
                  );
                },
              },
            ]}
          />
        </div>
      )}

      {/* ME47 Quotation Modal */}
      {quoteModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              recordQuotation(quoteModal);
              setQuoteModal(null);
            }}
            className="w-full max-w-md bg-white dark:bg-slate-900 border rounded-md p-5 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="text-sm font-semibold">Maintain Vendor Quotation (ME47) · {quoteModal.rfqNumber}</h3>
              <button type="button" onClick={() => setQuoteModal(null)}><X className="w-4 h-4" /></button>
            </div>
            <div>
              <label className="block text-[#556B82] mb-1">Vendor</label>
              <select value={quoteModal.vendorCode} onChange={(e) => setQuoteModal({ ...quoteModal, vendorCode: e.target.value })} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950">
                {state.vendors.map((v) => <option key={v.vendorCode} value={v.vendorCode}>{v.vendorCode} · {v.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[#556B82] mb-1">Quoted Unit Price (INR)</label>
              <input type="number" min={1} value={quoteModal.quotedPrice} onChange={(e) => setQuoteModal({ ...quoteModal, quotedPrice: Number(e.target.value) })} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono" />
            </div>
            <div>
              <label className="block text-[#556B82] mb-1">Delivery Lead Time (Days)</label>
              <input type="number" min={1} value={quoteModal.deliveryDays} onChange={(e) => setQuoteModal({ ...quoteModal, deliveryDays: Number(e.target.value) })} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono" />
            </div>
            <div>
              <label className="block text-[#556B82] mb-1">Transportation Cost (INR)</label>
              <input type="number" min={0} value={quoteModal.transportationCost} onChange={(e) => setQuoteModal({ ...quoteModal, transportationCost: Number(e.target.value) })} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setQuoteModal(null)} className="px-3 py-1.5 border rounded">Cancel</button>
              <button type="submit" className="px-3 py-1.5 bg-[#0070F2] text-white rounded">Save Quotation</button>
            </div>
          </form>
        </div>
      )}

      {/* Display PO Modal (ME23N) */}
      {poViewTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border rounded-md p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="text-sm font-semibold">Purchase Order {poViewTarget.poNumber} (ME23N)</h3>
              <button type="button" onClick={() => setPoViewTarget(null)}><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div><span className="text-[#556B82]">Vendor:</span> <div className="font-semibold">{poViewTarget.vendorName}</div></div>
              <div><span className="text-[#556B82]">Material:</span> <div className="font-semibold">{poViewTarget.materialNumber} · {poViewTarget.materialDescription}</div></div>
              <div><span className="text-[#556B82]">Ordered / Received:</span> <div className="font-mono">{poViewTarget.quantity} / {poViewTarget.receivedQuantity} {poViewTarget.unit}</div></div>
              <div><span className="text-[#556B82]">Unit Price:</span> <div className="font-mono">{formatINR(poViewTarget.unitPrice)}</div></div>
              <div><span className="text-[#556B82]">Freight &amp; GST (18%):</span> <div className="font-mono">{formatINR(poViewTarget.freightCharges)} / {formatINR(poViewTarget.gstAmount)}</div></div>
              <div><span className="text-[#556B82]">Total PO Value:</span> <div className="font-mono font-bold text-[#0070F2]">{formatINR(poViewTarget.totalPoValue)}</div></div>
              <div><span className="text-[#556B82]">Linked PR / RFQ:</span> <div className="font-mono">{poViewTarget.linkedPrNumber ?? '—'} / {poViewTarget.linkedRfqNumber ?? '—'}</div></div>
              <div><span className="text-[#556B82]">Status:</span> <div className="mt-0.5"><StatusLabel status={poViewTarget.releaseStatus} /></div></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
