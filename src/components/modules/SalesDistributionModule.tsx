import React, { useEffect, useState } from 'react';
import { Check, Eye, FileDown, Plus, Truck, X } from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import { SalesOrder } from '../../types/erp';
import { exportToPDF, formatINR } from '../../utils/exportUtils';
import { DataTable, KPITile, StatusLabel, SubTabBar } from '../ui/ERPPrimitives';

export const SalesDistributionModule: React.FC = () => {
  const {
    state,
    activeSubTab,
    activeMode,
    navigateToModule,
    createSalesOrder,
    createOutboundDelivery,
    advanceOutboundDelivery,
    createBillingDocument,
    markBillingPaid,
  } = useERP();

  const [tab, setTab] = useState<string>(activeSubTab === 'overview' ? 'orders' : activeSubTab);
  useEffect(() => {
    if (activeSubTab && activeSubTab !== 'overview') setTab(activeSubTab);
  }, [activeSubTab]);

  const [soFormOpen, setSoFormOpen] = useState(false);
  const [soCustomer, setSoCustomer] = useState(state.customers[0]?.customerId ?? 'CUST-2001');
  const fgMats = state.materials.filter((m) => m.materialType === 'FERT');
  const [soMat, setSoMat] = useState(fgMats[0]?.materialNumber ?? 'MAT-3001');
  const [soQty, setSoQty] = useState(3);
  const [soPrice, setSoPrice] = useState(Math.round((fgMats[0]?.standardPrice ?? 48500) * 1.28));
  const [soDelDate, setSoDelDate] = useState('2026-12-08');
  const [soReserve, setSoReserve] = useState(true);
  const [viewSO, setViewSO] = useState<SalesOrder | null>(null);

  // Billing modal
  const [billDel, setBillDel] = useState<string | null>(null);
  const [billDisc, setBillDisc] = useState(2);
  const [billFreight, setBillFreight] = useState(5500);

  useEffect(() => {
    if (activeMode === 'create' && tab === 'orders') setSoFormOpen(true);
  }, [activeMode, tab]);

  const atpInv = state.inventory.find((i) => i.materialNumber === soMat);
  const atpAvail = Math.max(0, (atpInv?.unrestrictedStock ?? 0) - (atpInv?.reservedStock ?? 0));

  const totalSalesRev = state.billingDocuments.reduce((s, b) => s + b.totalInvoiceAmount, 0);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold text-[#1D2D3E] dark:text-slate-100">
          Sales and Distribution (SAP SD)
        </h1>
        <p className="text-xs text-[#556B82] dark:text-slate-400">
          Order-to-Cash: Sales Order with ATP Check (VA01) → Outbound Delivery Pick/Pack/PGI (VL01N) → TMS Shipment → Customer Billing (VF01)
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <KPITile label="Total Sales Orders" value={state.salesOrders.length} subtext={`${state.salesOrders.filter((s) => s.atpConfirmed).length} ATP Confirmed`} />
        <KPITile label="Outbound Deliveries" value={state.outboundDeliveries.length} subtext={`${state.outboundDeliveries.filter((d) => d.pgiPosted).length} PGI Posted`} />
        <KPITile label="Billed Revenue (incl. GST)" value={formatINR(totalSalesRev)} subtext={`${state.billingDocuments.length} Customer Invoices`} tone="primary" />
        <KPITile label="Paid Invoices" value={`${state.billingDocuments.filter((b) => b.paymentStatus === 'Paid').length} / ${state.billingDocuments.length}`} subtext="AR Collection Status" tone="success" />
      </div>

      <SubTabBar
        tabs={[
          { id: 'orders', label: `Sales Orders (${state.salesOrders.length})`, tcode: 'VA01/02/03' },
          { id: 'deliveries', label: `Outbound Deliveries (${state.outboundDeliveries.length})`, tcode: 'VL01N/02N' },
          { id: 'billing', label: `Billing Documents (${state.billingDocuments.length})`, tcode: 'VF01/03' },
        ]}
        active={tab}
        onChange={(id) => {
          setTab(id);
          navigateToModule('sales', id);
        }}
      />

      {tab === 'orders' && (
        <div className="space-y-4">
          {soFormOpen && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const mat = state.materials.find((m) => m.materialNumber === soMat);
                if (!mat || soQty <= 0) return;
                createSalesOrder({
                  customerId: soCustomer,
                  materialNumber: soMat,
                  quantity: soQty,
                  sellingPrice: soPrice,
                  deliveryDate: soDelDate,
                  plantCode: mat.plantCode,
                  reserveInventory: soReserve,
                });
                setSoFormOpen(false);
              }}
              className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-4 space-y-3 text-xs"
            >
              <div className="flex items-center justify-between border-b pb-2">
                <h3 className="text-sm font-semibold">Create Sales Order (VA01) with Real-Time ATP Check</h3>
                <button type="button" onClick={() => setSoFormOpen(false)}><X className="w-4 h-4" /></button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[#556B82] mb-1">Customer *</label>
                  <select value={soCustomer} onChange={(e) => setSoCustomer(e.target.value)} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950">
                    {state.customers.map((c) => <option key={c.customerId} value={c.customerId}>{c.customerId} · {c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[#556B82] mb-1">Finished Good Material *</label>
                  <select
                    value={soMat}
                    onChange={(e) => {
                      setSoMat(e.target.value);
                      const m = state.materials.find((x) => x.materialNumber === e.target.value);
                      if (m) setSoPrice(Math.round(m.standardPrice * 1.28));
                    }}
                    className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950"
                  >
                    {fgMats.map((m) => <option key={m.materialNumber} value={m.materialNumber}>{m.materialNumber} · {m.description}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[#556B82] mb-1">Order Quantity * (ATP Available: {atpAvail})</label>
                  <input type="number" min={1} value={soQty} onChange={(e) => setSoQty(Number(e.target.value))} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono" />
                </div>
                <div>
                  <label className="block text-[#556B82] mb-1">Selling Price (INR)</label>
                  <input type="number" min={1} value={soPrice} onChange={(e) => setSoPrice(Number(e.target.value))} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono" />
                </div>
                <div>
                  <label className="block text-[#556B82] mb-1">Requested Delivery Date</label>
                  <input type="date" value={soDelDate} onChange={(e) => setSoDelDate(e.target.value)} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono" />
                </div>
                <div className="flex items-end pb-1">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={soReserve} onChange={(e) => setSoReserve(e.target.checked)} />
                    <span>Reserve Stock on Confirmation ({atpAvail >= soQty ? 'ATP OK' : 'Shortage'})</span>
                  </label>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setSoFormOpen(false)} className="px-3 py-1.5 border rounded">Cancel</button>
                <button type="submit" className="px-4 py-1.5 bg-[#0070F2] text-white rounded">Save Sales Order</button>
              </div>
            </form>
          )}

          <DataTable
            data={state.salesOrders}
            searchPlaceholder="Search SO Number, Customer, Material, Status..."
            searchFilter={(s, q) =>
              s.salesOrderNumber.toLowerCase().includes(q) ||
              s.customerName.toLowerCase().includes(q) ||
              s.materialNumber.toLowerCase().includes(q) ||
              s.orderStatus.toLowerCase().includes(q)
            }
            toolbarExtra={
              <button
                type="button"
                onClick={() => setSoFormOpen(true)}
                className="px-3.5 py-1.5 bg-[#0070F2] text-white text-xs font-medium rounded inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Sales Order (VA01)</span>
              </button>
            }
            columns={[
              { key: 'so', header: 'SO Number', sortValue: (s) => s.salesOrderNumber, render: (s) => <div><div className="font-mono text-xs font-semibold text-[#0070F2]">{s.salesOrderNumber}</div><div className="text-[11px] font-mono text-[#556B82]">{s.orderDate}</div></div> },
              { key: 'cust', header: 'Customer & Material', render: (s) => <div><div className="text-xs font-medium">{s.customerName}</div><div className="text-[11px] text-[#556B82]">{s.materialNumber} · {s.materialDescription}</div></div> },
              { key: 'qty', header: 'Qty / Value', align: 'right', sortValue: (s) => s.totalValue, render: (s) => <div className="font-mono text-xs"><div>{s.quantity} EA</div><div className="text-[11px] text-[#556B82]">{formatINR(s.totalValue)}</div></div> },
              { key: 'atp', header: 'ATP / Reserved', render: (s) => <span className="text-xs font-mono">{s.atpConfirmed ? 'Confirmed' : 'Unconfirmed'} {s.inventoryReserved ? '· Reserved' : ''}</span> },
              { key: 'st', header: 'Order Status', render: (s) => <StatusLabel status={s.orderStatus} /> },
              {
                key: 'act',
                header: 'Actions',
                align: 'right',
                render: (s) => (
                  <div className="inline-flex items-center gap-1">
                    {!s.linkedDeliveryNumber && (
                      <button
                        type="button"
                        onClick={() => {
                          const d = createOutboundDelivery(s.salesOrderNumber);
                          if (d) setTab('deliveries');
                        }}
                        className="px-2 py-1 text-[11px] bg-[#0070F2] text-white rounded"
                      >
                        Create Delivery (VL01N)
                      </button>
                    )}
                    <button type="button" onClick={() => setViewSO(s)} className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-[#556B82]">
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ),
              },
            ]}
          />
        </div>
      )}

      {tab === 'deliveries' && (
        <DataTable
          data={state.outboundDeliveries}
          searchPlaceholder="Search Delivery, Sales Order, Customer..."
          searchFilter={(d, q) =>
            d.deliveryNumber.toLowerCase().includes(q) ||
            d.salesOrderNumber.toLowerCase().includes(q) ||
            d.customerName.toLowerCase().includes(q)
          }
          columns={[
            { key: 'del', header: 'Delivery / SO', render: (d) => <div className="font-mono text-xs"><div className="font-semibold text-[#0070F2]">{d.deliveryNumber}</div><div className="text-[11px] text-[#556B82]">{d.salesOrderNumber} · {d.shippingPoint}</div></div> },
            { key: 'cust', header: 'Customer & Material', render: (d) => <div><div className="text-xs font-medium">{d.customerName}</div><div className="text-[11px] text-[#556B82]">{d.materialNumber} · {d.deliveryQuantity} EA</div></div> },
            { key: 'steps', header: 'Pick / Pack / PGI', render: (d) => <span className="font-mono text-xs">{d.pickedQuantity > 0 ? 'Picked' : 'Pending'} · {d.packed ? 'Packed' : 'Unpacked'} · {d.pgiPosted ? 'PGI Done' : 'Open'}</span> },
            { key: 'shp', header: 'TMS Shipment', render: (d) => <span className="font-mono text-xs text-[#0070F2]">{d.linkedShipmentId ?? 'Pending PGI'}</span> },
            { key: 'st', header: 'Status', render: (d) => <StatusLabel status={d.status} /> },
            {
              key: 'act',
              header: 'Execution (VL02N)',
              align: 'right',
              render: (d) => (
                <div className="inline-flex items-center gap-1">
                  {d.pickedQuantity === 0 && (
                    <button type="button" onClick={() => advanceOutboundDelivery(d.deliveryNumber, 'pick')} className="px-2 py-1 text-[11px] border border-[#0070F2] text-[#0070F2] rounded">Pick</button>
                  )}
                  {d.pickedQuantity > 0 && !d.packed && (
                    <button type="button" onClick={() => advanceOutboundDelivery(d.deliveryNumber, 'pack')} className="px-2 py-1 text-[11px] border border-[#0070F2] text-[#0070F2] rounded">Pack</button>
                  )}
                  {d.packed && !d.pgiPosted && (
                    <button type="button" onClick={() => advanceOutboundDelivery(d.deliveryNumber, 'pgi')} className="px-2 py-1 text-[11px] bg-[#0070F2] text-white rounded inline-flex items-center gap-1">
                      <Truck className="w-3 h-3" /><span>Post Goods Issue</span>
                    </button>
                  )}
                  {d.pgiPosted && !state.billingDocuments.some((b) => b.deliveryNumber === d.deliveryNumber) && (
                    <button
                      type="button"
                      onClick={() => setBillDel(d.deliveryNumber)}
                      className="px-2 py-1 text-[11px] bg-emerald-600 text-white rounded"
                    >
                      Bill (VF01)
                    </button>
                  )}
                </div>
              ),
            },
          ]}
        />
      )}

      {tab === 'billing' && (
        <DataTable
          data={state.billingDocuments}
          searchPlaceholder="Search Billing Doc, Sales Order, Customer..."
          searchFilter={(b, q) =>
            b.billingNumber.toLowerCase().includes(q) ||
            b.customerName.toLowerCase().includes(q) ||
            b.salesOrderNumber.toLowerCase().includes(q)
          }
          columns={[
            { key: 'bill', header: 'Invoice / Date', render: (b) => <div className="font-mono text-xs"><div className="font-semibold text-[#0070F2]">{b.billingNumber}</div><div className="text-[11px] text-[#556B82]">{b.billingDate} · {b.salesOrderNumber}</div></div> },
            { key: 'cust', header: 'Customer & SKU', render: (b) => <div><div className="text-xs font-medium">{b.customerName}</div><div className="text-[11px] text-[#556B82]">{b.materialNumber} · {b.quantity} EA</div></div> },
            { key: 'tax', header: 'Net / Disc / GST', align: 'right', render: (b) => <span className="font-mono text-xs">{formatINR(b.netValue)} / -{formatINR(b.discountAmount)} / {formatINR(b.gstAmount)}</span> },
            { key: 'tot', header: 'Total Invoice', align: 'right', sortValue: (b) => b.totalInvoiceAmount, render: (b) => <span className="font-mono text-xs font-semibold">{formatINR(b.totalInvoiceAmount)}</span> },
            { key: 'st', header: 'Payment Status', render: (b) => <StatusLabel status={b.paymentStatus} /> },
            {
              key: 'act',
              header: 'Actions',
              align: 'right',
              render: (b) => (
                <div className="inline-flex items-center gap-1">
                  {b.paymentStatus !== 'Paid' && (
                    <button type="button" onClick={() => markBillingPaid(b.billingNumber)} className="px-2 py-1 text-[11px] bg-emerald-600 text-white rounded inline-flex items-center gap-1">
                      <Check className="w-3 h-3" /><span>Mark Paid</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      exportToPDF(
                        b.billingNumber,
                        `Customer Tax Invoice ${b.billingNumber}`,
                        `Customer: ${b.customerName} · SO: ${b.salesOrderNumber} · Delivery: ${b.deliveryNumber}`,
                        ['Material', 'Qty', 'Net Value', 'Discount', 'Freight', 'GST 18%', 'Total'],
                        [[b.materialNumber, b.quantity, formatINR(b.netValue), formatINR(b.discountAmount), formatINR(b.freightAmount), formatINR(b.gstAmount), formatINR(b.totalInvoiceAmount)]]
                      )
                    }
                    className="p-1.5 rounded hover:bg-slate-100 text-[#0070F2]"
                    title="Export Invoice PDF"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              ),
            },
          ]}
        />
      )}

      {billDel && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const b = createBillingDocument(billDel, billDisc, billFreight);
              setBillDel(null);
              if (b) setTab('billing');
            }}
            className="w-full max-w-md bg-white dark:bg-slate-900 border rounded-md p-5 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="text-sm font-semibold">Create Billing Document (VF01) · {billDel}</h3>
              <button type="button" onClick={() => setBillDel(null)}><X className="w-4 h-4" /></button>
            </div>
            <div><label className="block text-[#556B82] mb-1">Customer Discount (%)</label><input type="number" min={0} max={25} value={billDisc} onChange={(e) => setBillDisc(Number(e.target.value))} className="w-full px-2.5 py-1.5 border rounded font-mono bg-[#F5F6F7] dark:bg-slate-950" /></div>
            <div><label className="block text-[#556B82] mb-1">Freight Charge (INR)</label><input type="number" min={0} value={billFreight} onChange={(e) => setBillFreight(Number(e.target.value))} className="w-full px-2.5 py-1.5 border rounded font-mono bg-[#F5F6F7] dark:bg-slate-950" /></div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setBillDel(null)} className="px-3 py-1.5 border rounded">Cancel</button>
              <button type="submit" className="px-3 py-1.5 bg-[#0070F2] text-white rounded">Generate GST Invoice</button>
            </div>
          </form>
        </div>
      )}

      {viewSO && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border rounded-md p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="text-sm font-semibold">Sales Order {viewSO.salesOrderNumber} (VA03)</h3>
              <button type="button" onClick={() => setViewSO(null)}><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div><span className="text-[#556B82]">Customer:</span> <div className="font-semibold">{viewSO.customerName}</div></div>
              <div><span className="text-[#556B82]">Material:</span> <div className="font-semibold">{viewSO.materialNumber}</div></div>
              <div><span className="text-[#556B82]">Quantity:</span> <div className="font-mono">{viewSO.quantity} EA</div></div>
              <div><span className="text-[#556B82]">Total Value:</span> <div className="font-mono font-semibold">{formatINR(viewSO.totalValue)}</div></div>
              <div><span className="text-[#556B82]">Linked Delivery:</span> <div className="font-mono">{viewSO.linkedDeliveryNumber ?? '—'}</div></div>
              <div><span className="text-[#556B82]">Linked Invoice:</span> <div className="font-mono">{viewSO.linkedInvoiceNumber ?? '—'}</div></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
