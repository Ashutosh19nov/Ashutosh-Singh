import React, { useMemo } from 'react';
import { ArrowRight, Bot, Check, Play, X } from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import { formatINR, formatNum } from '../../utils/exportUtils';
import { KPITile, StatusLabel } from '../ui/ERPPrimitives';

export const HomeLaunchpad: React.FC = () => {
  const {
    state,
    activeUser,
    activeRole,
    navigateToModule,
    navigateToTCode,
    decideApproval,
    setAiDrawerOpen,
  } = useERP();

  const metrics = useMemo(() => {
    const matMap = new Map(state.materials.map((m) => [m.materialNumber, m]));
    let totalInvVal = 0;
    let lowStockCount = 0;
    let stockoutCount = 0;
    state.inventory.forEach((inv) => {
      const m = matMap.get(inv.materialNumber);
      if (!m) return;
      totalInvVal += (inv.unrestrictedStock + inv.qualityInspectionStock + inv.blockedStock) * m.standardPrice;
      if (inv.unrestrictedStock === 0) stockoutCount += 1;
      else if (inv.unrestrictedStock <= m.reorderLevel) lowStockCount += 1;
    });
    const openPOs = state.purchaseOrders.filter((p) => p.releaseStatus !== 'Fully Received' && p.releaseStatus !== 'Invoiced').length;
    const delayedShips = state.shipments.filter((s) => s.status === 'Delayed').length;
    const pendingApprovals = state.approvals.filter((a) => a.status === 'Pending Approval' || a.status === 'Submitted');
    const openSOs = state.salesOrders.filter((s) => s.orderStatus !== 'Delivered' && s.orderStatus !== 'Cancelled').length;
    return { totalInvVal, lowStockCount, stockoutCount, openPOs, delayedShips, pendingApprovals, openSOs };
  }, [state]);

  const quickLaunchApps = [
    { tcode: 'ME51N', title: 'Create Purchase Requisition', sub: 'Procurement · MM' },
    { tcode: 'ME49', title: 'Vendor Quotation Comparison', sub: 'Sourcing · MM' },
    { tcode: 'ME21N', title: 'Create Purchase Order', sub: 'Procurement · MM' },
    { tcode: 'MIGO', title: 'Post Goods Receipt / Issue', sub: 'Inventory · MM' },
    { tcode: 'MIRO', title: '3-Way Invoice Verification', sub: 'Finance · MM' },
    { tcode: 'MMBE', title: 'Stock Overview & Classifications', sub: 'Inventory · MM' },
    { tcode: 'VA01', title: 'Create Sales Order (ATP)', sub: 'Sales · SD' },
    { tcode: 'VL01N', title: 'Outbound Delivery & PGI', sub: 'Logistics · SD' },
    { tcode: 'MD01', title: 'Run Plant MRP Engine', sub: 'Planning · PP/MRP' },
    { tcode: 'CO01', title: 'Create Production Order', sub: 'Manufacturing · PP' },
  ];

  const processFlows = [
    { step: '01', name: 'Source to Pay', desc: 'PR (ME51N) → RFQ (ME41) → Compare (ME49) → PO (ME21N) → GR (MIGO) → Invoice (MIRO)', module: 'procurement' as const },
    { step: '02', name: 'Plan to Produce', desc: 'Demand Forecast → Plant MRP (MD01) → BOM Explosion → Production Order (CO01) → QM Release', module: 'production' as const },
    { step: '03', name: 'Order to Cash', desc: 'Sales Order (VA01) → Outbound Delivery (VL01N) → EWM Pick/Pack → TMS Shipment → Billing (VF01)', module: 'sales' as const },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs text-[#556B82] dark:text-slate-400">
            SAP Fiori Launchpad · {activeRole.name} · Plant {activeUser.plantId}
          </div>
          <h1 className="text-xl font-semibold text-[#1D2D3E] dark:text-slate-100 mt-0.5">
            Welcome back, {activeUser.fullName}
          </h1>
          <p className="text-sm text-[#556B82] dark:text-slate-400 mt-1">
            Global Industrial Manufacturing Ltd. (GIM001) — Live interconnected supply chain workspace
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigateToModule('analytics')}
            className="px-4 py-2 text-xs font-medium bg-[#0070F2] text-white rounded hover:bg-[#0058C4] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <span>Open Control Tower</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setAiDrawerOpen(true)}
            className="px-4 py-2 text-xs font-medium border border-[#D9E0E6] dark:border-slate-700 bg-[#F5F6F7] dark:bg-slate-800 text-[#1D2D3E] dark:text-slate-100 rounded hover:border-[#0070F2] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Bot className="w-3.5 h-3.5 text-[#0070F2]" />
            <span>Ask AI Supply Chain Analyst</span>
          </button>
        </div>
      </div>

      {/* Live KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        <KPITile
          label="Total Inventory Valuation"
          value={formatINR(metrics.totalInvVal)}
          subtext={`${state.materials.length} Active SKUs across 3 Plants`}
          tone="primary"
          onClick={() => navigateToModule('inventory')}
        />
        <KPITile
          label="Stockout & Low-Stock Alerts"
          value={`${metrics.stockoutCount} / ${metrics.lowStockCount}`}
          subtext="Stockout SKUs / Below Reorder Level"
          tone={metrics.stockoutCount > 0 ? 'danger' : 'warning'}
          onClick={() => navigateToModule('supply-planning')}
        />
        <KPITile
          label="Open Purchase Orders"
          value={formatNum(metrics.openPOs)}
          subtext={`${state.purchaseRequisitions.length} total PRs tracked`}
          onClick={() => navigateToModule('procurement', 'po')}
        />
        <KPITile
          label="Active Sales Orders"
          value={formatNum(metrics.openSOs)}
          subtext={`${state.outboundDeliveries.length} Outbound Deliveries`}
          onClick={() => navigateToModule('sales')}
        />
        <KPITile
          label="Delayed Shipments"
          value={formatNum(metrics.delayedShips)}
          subtext={`Out of ${state.shipments.length} TMS Shipments`}
          tone={metrics.delayedShips > 0 ? 'danger' : 'success'}
          onClick={() => navigateToModule('transportation')}
        />
      </div>

      {/* End-to-End Process Chains */}
      <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-[#1D2D3E] dark:text-slate-100">
            Interconnected End-to-End Business Processes
          </h2>
          <button
            type="button"
            onClick={() => navigateToModule('logistics-execution')}
            className="text-xs font-medium text-[#0070F2] hover:underline"
          >
            Inspect Live Document Flow →
          </button>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
          {processFlows.map((pf) => (
            <button
              key={pf.step}
              type="button"
              onClick={() => navigateToModule(pf.module)}
              className="text-left p-4 rounded border border-[#E5E9EE] dark:border-slate-800 hover:border-[#0070F2] bg-[#F5F6F7]/50 dark:bg-slate-950/40 transition-colors"
            >
              <div className="text-xs font-mono text-[#0070F2] dark:text-sky-400 font-semibold">
                {pf.step}. {pf.name}
              </div>
              <div className="text-xs text-[#556B82] dark:text-slate-400 mt-1.5 leading-relaxed">
                {pf.desc}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Quick Launch T-Codes + Pending Approval Inbox */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-5">
          <h2 className="text-sm font-semibold text-[#1D2D3E] dark:text-slate-100 mb-3">
            Frequently Used SAP Transactions
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {quickLaunchApps.map((app) => (
              <button
                key={app.tcode}
                type="button"
                onClick={() => navigateToTCode(app.tcode)}
                className="text-left p-3 rounded border border-[#E5E9EE] dark:border-slate-800 hover:border-[#0070F2] hover:bg-[#EBF5FF]/40 dark:hover:bg-slate-800/60 flex items-center justify-between gap-2 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-[#0070F2] dark:text-sky-400">
                      {app.tcode}
                    </span>
                    <span className="text-[11px] text-[#556B82] dark:text-slate-400 truncate">
                      · {app.sub}
                    </span>
                  </div>
                  <div className="text-xs font-medium text-[#1D2D3E] dark:text-slate-100 truncate mt-0.5">
                    {app.title}
                  </div>
                </div>
                <Play className="w-3.5 h-3.5 text-[#556B82] shrink-0" />
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-[#1D2D3E] dark:text-slate-100">
              My Approval Inbox ({metrics.pendingApprovals.length})
            </h2>
            <button
              type="button"
              onClick={() => navigateToModule('admin', 'workflows')}
              className="text-xs text-[#0070F2] hover:underline"
            >
              View All Workflows
            </button>
          </div>
          <div className="space-y-2.5 max-h-[340px] overflow-y-auto">
            {metrics.pendingApprovals.length === 0 ? (
              <div className="text-xs text-[#556B82] py-8 text-center">
                All workflow approvals are up to date.
              </div>
            ) : (
              metrics.pendingApprovals.slice(0, 6).map((wf) => (
                <div
                  key={wf.id}
                  className="p-3 rounded border border-[#E5E9EE] dark:border-slate-800 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-mono font-semibold text-[#1D2D3E] dark:text-slate-100">
                        {wf.documentNumber} · {wf.documentType}
                      </div>
                      <div className="text-[11px] text-[#556B82] dark:text-slate-400">
                        {wf.requester} · {formatINR(wf.amount)}
                      </div>
                    </div>
                    <StatusLabel status={wf.status} />
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => decideApproval(wf.id, 'Approved', 'Approved from Launchpad Inbox')}
                      className="px-2.5 py-1 text-xs font-medium bg-emerald-600 text-white rounded hover:bg-emerald-700 inline-flex items-center gap-1"
                    >
                      <Check className="w-3 h-3" />
                      <span>Approve</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => decideApproval(wf.id, 'Rejected', 'Rejected from Launchpad Inbox')}
                      className="px-2.5 py-1 text-xs font-medium border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 rounded hover:bg-red-50 dark:hover:bg-red-950/30 inline-flex items-center gap-1"
                    >
                      <X className="w-3 h-3" />
                      <span>Reject</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
