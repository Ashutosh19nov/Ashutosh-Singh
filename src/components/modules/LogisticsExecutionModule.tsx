import React from 'react';
import { ArrowRight } from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import { KPITile, StatusLabel } from '../ui/ERPPrimitives';

export const LogisticsExecutionModule: React.FC = () => {
  const { state, navigateToModule } = useERP();

  // Build real end-to-end linked chains from Sales Orders -> Outbound Delivery -> Shipment -> Billing
  const o2cChains = state.salesOrders.slice(0, 12).map((so) => {
    const del = state.outboundDeliveries.find((d) => d.salesOrderNumber === so.salesOrderNumber);
    const shp = state.shipments.find((s) => s.deliveryNumber === del?.deliveryNumber || s.salesOrderNumber === so.salesOrderNumber);
    const bill = state.billingDocuments.find((b) => b.salesOrderNumber === so.salesOrderNumber);
    return { so, del, shp, bill };
  });

  // Build real Source-to-Pay chains from PR -> RFQ -> PO -> GR -> Invoice
  const s2pChains = state.purchaseRequisitions.slice(0, 10).map((pr) => {
    const rfq = state.rfqs.find((r) => r.prNumber === pr.prNumber);
    const po = state.purchaseOrders.find((p) => p.linkedPrNumber === pr.prNumber || p.poNumber === pr.linkedPoNumber);
    const gr = po ? state.goodsReceipts.find((g) => g.poNumber === po.poNumber) : undefined;
    const inv = po ? state.vendorInvoices.find((i) => i.poNumber === po.poNumber) : undefined;
    return { pr, rfq, po, gr, inv };
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-semibold text-[#1D2D3E] dark:text-slate-100">
          Logistics Execution &amp; End-to-End Document Flow
        </h1>
        <p className="text-xs text-[#556B82] dark:text-slate-400">
          Live cross-module traceability connecting Inbound Dock-to-Stock (PR → RFQ → PO → MIGO → MIRO) and Outbound Order-to-Cash (SO → VL01N → TMS → VF01)
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <KPITile label="Inbound GRs Posted" value={state.goodsReceipts.length} subtext="Linked to PO & Inventory" tone="primary" onClick={() => navigateToModule('procurement', 'migo')} />
        <KPITile label="Open Warehouse Tasks" value={state.warehouseTasks.filter((t) => t.status !== 'Completed').length} subtext="Putaway & Picking queue" onClick={() => navigateToModule('warehouse')} />
        <KPITile label="Active Outbound Deliveries" value={state.outboundDeliveries.length} subtext="Linked to TMS Shipments" onClick={() => navigateToModule('sales', 'deliveries')} />
        <KPITile label="In-Transit / Outbound Trips" value={state.shipments.filter((s) => s.status !== 'Delivered' && s.status !== 'Cancelled').length} subtext="Live TMS execution" onClick={() => navigateToModule('transportation')} />
      </div>

      {/* Inbound Source-to-Pay Trace */}
      <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Inbound Dock-to-Stock Document Flow</h2>
          <button type="button" onClick={() => navigateToModule('procurement')} className="text-xs text-[#0070F2] hover:underline">Open Procurement →</button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F5F6F7] dark:bg-slate-950 border-b border-[#D9E0E6] dark:border-slate-800 text-[#556B82]">
                <th className="p-2.5">Material</th>
                <th className="p-2.5">1. PR (ME51N)</th>
                <th className="p-2.5">2. RFQ (ME41)</th>
                <th className="p-2.5">3. PO (ME21N)</th>
                <th className="p-2.5">4. GR (MIGO)</th>
                <th className="p-2.5">5. Invoice (MIRO)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E9EE] dark:divide-slate-800 font-mono">
              {s2pChains.map(({ pr, rfq, po, gr, inv }) => (
                <tr key={pr.prNumber}>
                  <td className="p-2.5 font-sans font-medium">{pr.materialNumber}</td>
                  <td className="p-2.5 text-[#0070F2]">{pr.prNumber}</td>
                  <td className="p-2.5">{rfq?.rfqNumber ?? '—'}</td>
                  <td className="p-2.5">{po?.poNumber ?? '—'}</td>
                  <td className="p-2.5">{gr?.grNumber ?? '—'}</td>
                  <td className="p-2.5">{inv ? <StatusLabel status={inv.matchStatus} /> : 'Pending'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Outbound Order-to-Cash Trace */}
      <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Outbound Order-to-Cash Execution Flow</h2>
          <button type="button" onClick={() => navigateToModule('sales')} className="text-xs text-[#0070F2] hover:underline inline-flex items-center gap-1">
            <span>Open Sales &amp; Distribution</span><ArrowRight className="w-3 h-3" />
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F5F6F7] dark:bg-slate-950 border-b border-[#D9E0E6] dark:border-slate-800 text-[#556B82]">
                <th className="p-2.5">Customer &amp; SKU</th>
                <th className="p-2.5">1. Sales Order (VA01)</th>
                <th className="p-2.5">2. Delivery (VL01N)</th>
                <th className="p-2.5">3. TMS Shipment</th>
                <th className="p-2.5">4. Billing (VF01)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E9EE] dark:divide-slate-800 font-mono">
              {o2cChains.map(({ so, del, shp, bill }) => (
                <tr key={so.salesOrderNumber}>
                  <td className="p-2.5 font-sans">
                    <div className="font-medium">{so.customerName}</div>
                    <div className="text-[11px] text-[#556B82]">{so.materialNumber} · {so.quantity} EA</div>
                  </td>
                  <td className="p-2.5 text-[#0070F2]">{so.salesOrderNumber}</td>
                  <td className="p-2.5">{del ? `${del.deliveryNumber} (${del.status})` : '—'}</td>
                  <td className="p-2.5">{shp ? <StatusLabel status={`${shp.shipmentId} · ${shp.status}`} /> : 'Pending PGI'}</td>
                  <td className="p-2.5">{bill ? `${bill.billingNumber} (${bill.paymentStatus})` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
