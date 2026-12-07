import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, FileSpreadsheet, Globe, ShieldAlert } from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import { KPITile, StatusLabel, SubTabBar } from '../ui/ERPPrimitives';
import { AIAssistantDrawer } from '../AIAssistantDrawer';
import { exportToExcel, exportToPDF, formatINR, formatNum } from '../../utils/exportUtils';

const CHART_COLORS = ['#0070F2', '#0E7C66', '#D97706', '#6366F1', '#DC2626', '#0891B2', '#475569'];

export const ControlTowerModule: React.FC = () => {
  const { state, activeSubTab, transporeonConfig, navigateToModule, notify } = useERP();
  const [plantFilter, setPlantFilter] = useState<'ALL' | '1000' | '2000' | '3000'>('ALL');
  const [subTab, setSubTab] = useState(
    ['overview', 'pillars', 'charts', 'ai'].includes(activeSubTab) ? activeSubTab : 'overview'
  );

  const metrics = useMemo(() => {
    const invFiltered =
      plantFilter === 'ALL' ? state.inventory : state.inventory.filter((i) => i.plantCode === plantFilter);
    const posFiltered =
      plantFilter === 'ALL' ? state.purchaseOrders : state.purchaseOrders.filter((p) => p.plantCode === plantFilter);
    const sosFiltered =
      plantFilter === 'ALL' ? state.salesOrders : state.salesOrders.filter((s) => s.plantCode === plantFilter);

    const matMap = new Map(state.materials.map((m) => [m.materialNumber, m]));

    let totalStockValue = 0;
    let totalBlockedValue = 0;
    let totalUnrestrictedUnits = 0;
    let stockouts = 0;
    let lowStock = 0;
    let overstock = 0;

    invFiltered.forEach((rec) => {
      const m = matMap.get(rec.materialNumber);
      if (!m) return;
      totalStockValue += rec.unrestrictedStock * m.standardPrice;
      totalBlockedValue += rec.blockedStock * m.standardPrice;
      totalUnrestrictedUnits += rec.unrestrictedStock;
      if (rec.unrestrictedStock === 0) stockouts += 1;
      else if (rec.unrestrictedStock < m.reorderLevel) lowStock += 1;
      else if (rec.unrestrictedStock > m.maximumStock) overstock += 1;
    });

    const totalSpend = posFiltered.reduce((s, p) => s + p.totalPoValue, 0);
    const avgVendorOTD =
      state.vendors.reduce((s, v) => s + v.deliveryPerformance, 0) / Math.max(1, state.vendors.length);
    const avgVendorQuality =
      state.vendors.reduce((s, v) => s + v.qualityPerformance, 0) / Math.max(1, state.vendors.length);

    const totalBinsCap = state.storageBins.reduce((s, b) => s + b.maxCapacity, 0);
    const totalBinsOcc = state.storageBins.reduce((s, b) => s + b.occupiedCapacity, 0);
    const whUtilization = totalBinsCap > 0 ? Math.round((totalBinsOcc / totalBinsCap) * 100) : 0;
    const completedTasks = state.warehouseTasks.filter((t) => t.status === 'Completed').length;

    const deliveredShipments = state.shipments.filter((s) => s.status === 'Delivered');
    const delayedShipments = state.shipments.filter((s) => s.status === 'Delayed');
    const totalFreight = state.shipments.reduce((s, sh) => s + sh.freightCost, 0);
    const avgVehicleUtil =
      state.shipments.reduce((s, sh) => s + sh.loadUtilizationPct, 0) / Math.max(1, state.shipments.length);
    const transportOTD =
      state.shipments.length > 0
        ? Math.round(((state.shipments.length - delayedShipments.length) / state.shipments.length) * 100)
        : 100;

    const totalSalesRev = sosFiltered.reduce((s, so) => s + so.totalValue, 0);
    const fulfilledOrders = sosFiltered.filter((s) =>
      ['Goods Issued', 'Invoiced', 'Delivered'].includes(s.orderStatus)
    ).length;
    const fulfillmentRate =
      sosFiltered.length > 0 ? Math.round((fulfilledOrders / sosFiltered.length) * 100) : 0;
    const atpConfirmedCount = sosFiltered.filter((s) => s.atpConfirmed).length;
    const serviceLevel =
      sosFiltered.length > 0 ? Math.round((atpConfirmedCount / sosFiltered.length) * 100) : 0;

    const dailyCOGS = totalSalesRev / 365;
    const inventoryTurnover = totalStockValue > 0 ? Number(((totalSalesRev * 1.8) / totalStockValue).toFixed(2)) : 4.2;
    const dio = inventoryTurnover > 0 ? Math.round(365 / inventoryTurnover) : 78;
    const stockoutRate =
      invFiltered.length > 0 ? Number(((stockouts / invFiltered.length) * 100).toFixed(1)) : 0;
    const excessRatio =
      invFiltered.length > 0 ? Number(((overstock / invFiltered.length) * 100).toFixed(1)) : 0;

    return {
      totalStockValue,
      totalBlockedValue,
      totalUnrestrictedUnits,
      stockouts,
      lowStock,
      overstock,
      totalSpend,
      avgVendorOTD: Number(avgVendorOTD.toFixed(1)),
      avgVendorQuality: Number(avgVendorQuality.toFixed(1)),
      whUtilization,
      completedTasks,
      totalTasks: state.warehouseTasks.length,
      deliveredShipments: deliveredShipments.length,
      delayedShipments: delayedShipments.length,
      totalFreight,
      avgVehicleUtil: Math.round(avgVehicleUtil),
      transportOTD,
      totalSalesRev,
      fulfillmentRate,
      serviceLevel,
      inventoryTurnover,
      dio,
      stockoutRate,
      excessRatio,
      dailyCOGS,
    };
  }, [plantFilter, state]);

  const plantBreakdown = useMemo(() => {
    const plants = ['1000', '2000', '3000'];
    const matMap = new Map(state.materials.map((m) => [m.materialNumber, m]));
    return plants.map((code) => {
      const invVal = state.inventory
        .filter((i) => i.plantCode === code)
        .reduce((s, i) => s + i.unrestrictedStock * (matMap.get(i.materialNumber)?.standardPrice ?? 0), 0);
      const poVal = state.purchaseOrders
        .filter((p) => p.plantCode === code)
        .reduce((s, p) => s + p.totalPoValue, 0);
      const soVal = state.salesOrders
        .filter((so) => so.plantCode === code)
        .reduce((s, so) => s + so.totalValue, 0);
      return {
        plant: code === '1000' ? 'Plant 1000 (Pune)' : code === '2000' ? 'Plant 2000 (Mumbai)' : 'Plant 3000 (Chennai)',
        inventoryLakhs: Number((invVal / 100000).toFixed(2)),
        procurementLakhs: Number((poVal / 100000).toFixed(2)),
        salesLakhs: Number((soVal / 100000).toFixed(2)),
      };
    });
  }, [state.inventory, state.materials, state.purchaseOrders, state.salesOrders]);

  const categoryBreakdown = useMemo(() => {
    const matMap = new Map(state.materials.map((m) => [m.materialNumber, m]));
    const byCat = new Map<string, number>();
    state.inventory.forEach((rec) => {
      const m = matMap.get(rec.materialNumber);
      if (!m) return;
      const val = rec.unrestrictedStock * m.standardPrice;
      byCat.set(m.category, (byCat.get(m.category) ?? 0) + val);
    });
    return Array.from(byCat.entries()).map(([name, val]) => ({
      name,
      valueLakhs: Number((val / 100000).toFixed(2)),
    }));
  }, [state.inventory, state.materials]);

  const vendorSpendData = useMemo(() => {
    const byVendor = new Map<string, { name: string; spendLakhs: number; otd: number }>();
    state.vendors.forEach((v) => {
      byVendor.set(v.vendorCode, {
        name: v.name.split(' ').slice(0, 2).join(' '),
        spendLakhs: 0,
        otd: v.deliveryPerformance,
      });
    });
    state.purchaseOrders.forEach((po) => {
      const entry = byVendor.get(po.vendorCode);
      if (entry) {
        entry.spendLakhs = Number((entry.spendLakhs + po.totalPoValue / 100000).toFixed(2));
      }
    });
    return Array.from(byVendor.values())
      .filter((v) => v.spendLakhs > 0)
      .sort((a, b) => b.spendLakhs - a.spendLakhs)
      .slice(0, 8);
  }, [state.purchaseOrders, state.vendors]);

  const monthlyTrendData = useMemo(() => {
    const map = new Map<string, { period: string; actualDemand: number; forecast: number }>();
    state.demandHistory.forEach((d) => {
      const cur = map.get(d.period) ?? { period: d.period, actualDemand: 0, forecast: 0 };
      cur.actualDemand += d.actualDemand;
      cur.forecast += d.forecastedDemand;
      map.set(d.period, cur);
    });
    return Array.from(map.values()).sort((a, b) => a.period.localeCompare(b.period)).slice(-12);
  }, [state.demandHistory]);

  const handleExportPDF = () => {
    exportToPDF(
      'GIM001_Control_Tower_KPI_Summary',
      'Supply Chain Control Tower Executive Report',
      `Scope: ${plantFilter === 'ALL' ? 'All Plants (1000, 2000, 3000)' : `Plant ${plantFilter}`}`,
      ['Pillar', 'KPI Metric', 'Live Value', 'Benchmark / Notes'],
      [
        ['Procurement', 'Total PO Spend', formatINR(metrics.totalSpend), `${state.purchaseOrders.length} active orders`],
        ['Procurement', 'Supplier Avg OTD', `${metrics.avgVendorOTD}%`, `Quality Avg ${metrics.avgVendorQuality}%`],
        ['Inventory', 'Unrestricted Stock Value', formatINR(metrics.totalStockValue), `${formatNum(metrics.totalUnrestrictedUnits)} units`],
        ['Inventory', 'Stockouts / Low Stock', `${metrics.stockouts} / ${metrics.lowStock}`, `DIO: ${metrics.dio} days`],
        ['Inventory', 'Blocked Stock Value', formatINR(metrics.totalBlockedValue), `Turnover ${metrics.inventoryTurnover}x`],
        ['Warehouse', 'Bin Capacity Utilization', `${metrics.whUtilization}%`, `${metrics.completedTasks}/${metrics.totalTasks} tasks done`],
        ['Transportation', 'On-Time Delivery Rate', `${metrics.transportOTD}%`, `${metrics.delayedShipments} delayed shipments`],
        ['Transportation', 'Total Freight Spend', formatINR(metrics.totalFreight), `Avg Fleet Load ${metrics.avgVehicleUtil}%`],
        ['Sales & Fulfillment', 'Total Order Value', formatINR(metrics.totalSalesRev), `Fulfilment ${metrics.fulfillmentRate}%`],
        ['Sales & Fulfillment', 'Customer Service Level (ATP)', `${metrics.serviceLevel}%`, `${state.billingDocuments.length} invoices billed`],
      ]
    );
    notify('success', 'Executive PDF Downloaded');
  };

  const handleExportExcel = () => {
    exportToExcel('GIM001_Control_Tower_Metrics', 'ControlTower', [
      { Pillar: 'Procurement', Metric: 'Total PO Spend (INR)', Value: metrics.totalSpend },
      { Pillar: 'Procurement', Metric: 'Average Supplier OTD (%)', Value: metrics.avgVendorOTD },
      { Pillar: 'Inventory', Metric: 'Unrestricted Stock Value (INR)', Value: metrics.totalStockValue },
      { Pillar: 'Inventory', Metric: 'Blocked Stock Value (INR)', Value: metrics.totalBlockedValue },
      { Pillar: 'Inventory', Metric: 'Inventory Turnover Ratio', Value: metrics.inventoryTurnover },
      { Pillar: 'Inventory', Metric: 'Days Inventory Outstanding', Value: metrics.dio },
      { Pillar: 'Warehouse', Metric: 'Bin Utilization (%)', Value: metrics.whUtilization },
      { Pillar: 'Transportation', Metric: 'Shipment OTD (%)', Value: metrics.transportOTD },
      { Pillar: 'Transportation', Metric: 'Total Freight Spend (INR)', Value: metrics.totalFreight },
      { Pillar: 'Sales', Metric: 'Order Fulfilment Rate (%)', Value: metrics.fulfillmentRate },
      { Pillar: 'Sales', Metric: 'Total Sales Order Value (INR)', Value: metrics.totalSalesRev },
    ]);
    notify('success', 'Control Tower Excel Downloaded');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[#1D2D3E] dark:text-slate-100">
            Supply Chain Analytics &amp; Control Tower
          </h1>
          <p className="text-xs text-[#556B82] dark:text-slate-400">
            End-to-end operational visibility across Procurement, Inventory, EWM Warehouse, TMS Fleet &amp; Order Fulfillment
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={plantFilter}
            onChange={(e) => setPlantFilter(e.target.value as typeof plantFilter)}
            className="px-3 py-1.5 text-sm bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-700 rounded focus:outline-none focus:border-[#0070F2]"
          >
            <option value="ALL">All Plants (GIM001)</option>
            <option value="1000">Plant 1000 · Pune Manufacturing</option>
            <option value="2000">Plant 2000 · Mumbai Distribution</option>
            <option value="3000">Plant 3000 · Chennai Assembly</option>
          </select>
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium border border-[#D9E0E6] dark:border-slate-700 bg-white dark:bg-slate-900 rounded hover:border-[#0070F2]"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Excel</span>
          </button>
          <button
            type="button"
            onClick={handleExportPDF}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium bg-[#0070F2] text-white rounded hover:bg-[#0058C4]"
          >
            <Download className="w-4 h-4" />
            <span>PDF Summary</span>
          </button>
        </div>
      </div>

      <SubTabBar
        tabs={[
          { id: 'overview', label: 'Control Tower & AI' },
          { id: 'pillars', label: '5-Pillar KPI Matrix' },
          { id: 'charts', label: 'Plant, Vendor & Category Analytics' },
        ]}
        active={subTab}
        onChange={setSubTab}
      />

      {subTab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <KPITile
              label="Total Inventory Valuation"
              value={formatINR(metrics.totalStockValue)}
              subtext={`${metrics.stockouts} stockouts · ${metrics.lowStock} low`}
              tone={metrics.stockouts > 0 ? 'warning' : 'primary'}
              onClick={() => navigateToModule('inventory', 'overview')}
            />
            <KPITile
              label="Procurement PO Spend"
              value={formatINR(metrics.totalSpend)}
              subtext={`Avg Supplier OTD ${metrics.avgVendorOTD}%`}
              tone="primary"
              onClick={() => navigateToModule('procurement', 'po')}
            />
            <KPITile
              label="Sales Order Value"
              value={formatINR(metrics.totalSalesRev)}
              subtext={`Fulfilment Rate ${metrics.fulfillmentRate}%`}
              tone="success"
              onClick={() => navigateToModule('sales', 'orders')}
            />
            <KPITile
              label="Fleet OTD & Freight"
              value={`${metrics.transportOTD}%`}
              subtext={`${metrics.delayedShipments} delayed · ${formatINR(metrics.totalFreight)}`}
              tone={metrics.delayedShipments > 0 ? 'danger' : 'success'}
              onClick={() => navigateToModule('transportation', 'shipments')}
            />
            <KPITile
              label="EWM Warehouse Utilization"
              value={`${metrics.whUtilization}%`}
              subtext={`${metrics.completedTasks}/${metrics.totalTasks} tasks completed`}
              onClick={() => navigateToModule('warehouse', 'overview')}
            />
          </div>

          {(metrics.stockouts > 0 || metrics.delayedShipments > 0 || metrics.totalBlockedValue > 0) && (
            <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#1D2D3E] dark:text-slate-100 mb-3">
                <ShieldAlert className="w-4 h-4 text-amber-600" />
                <span>Live Operational Exceptions Requiring Attention</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => navigateToModule('inventory', 'overview')}
                  className="text-left p-3 rounded border border-red-200 dark:border-red-900/60 bg-red-50/50 dark:bg-red-950/30 hover:border-red-400"
                >
                  <div className="font-semibold text-red-700 dark:text-red-400">
                    {metrics.stockouts} Stockouts &amp; {metrics.lowStock} Low-Stock SKUs
                  </div>
                  <div className="text-[#556B82] dark:text-slate-300 mt-1">
                    Click to review Stock Overview (MMBE) or run MD01 MRP replenishment.
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => navigateToModule('transportation', 'shipments')}
                  className="text-left p-3 rounded border border-amber-200 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/30 hover:border-amber-400"
                >
                  <div className="font-semibold text-amber-700 dark:text-amber-400">
                    {metrics.delayedShipments} Delayed Shipments in Transit
                  </div>
                  <div className="text-[#556B82] dark:text-slate-300 mt-1">
                    Review route optimizer and reassign carriers in Transportation Management.
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => navigateToModule('quality', 'lots')}
                  className="text-left p-3 rounded border border-[#D9E0E6] dark:border-slate-700 bg-[#F5F6F7] dark:bg-slate-800/40 hover:border-[#0070F2]"
                >
                  <div className="font-semibold text-[#1D2D3E] dark:text-slate-100">
                    Blocked Inventory Value: {formatINR(metrics.totalBlockedValue)}
                  </div>
                  <div className="text-[#556B82] dark:text-slate-300 mt-1">
                    Inspect quality hold lots or process scrap/vendor return dispositions.
                  </div>
                </button>
              </div>
            </div>
          )}

          {/* Transporeon API Connectivity & Real-Time Visibility Summary */}
          <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E9EE] dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-[#0070F2]" />
                <div>
                  <h2 className="text-sm font-semibold text-[#1D2D3E] dark:text-slate-100">
                    Transporeon Visibility &amp; API Connectivity
                  </h2>
                  <p className="text-[11px] text-[#556B82] dark:text-slate-400">
                    Environment: {transporeonConfig?.environment === 'production' ? 'Production' : 'Test / Acceptance'}
                    {transporeonConfig?.demoMode ? ' · Demo Testing Mode Active' : ' · Live API Mode'}
                    {transporeonConfig?.lastSuccessfulSync ? ` · Last Sync: ${transporeonConfig.lastSuccessfulSync.slice(0, 19).replace('T', ' ')}` : ''}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusLabel status={transporeonConfig?.connectionStatus ?? 'Disconnected'} />
                <button
                  type="button"
                  onClick={() => navigateToModule('transporeon', 'dashboard')}
                  className="px-2.5 py-1 text-xs bg-[#0070F2] text-white rounded hover:bg-[#0058C4]"
                >
                  Open Transporeon Cockpit
                </button>
                <button
                  type="button"
                  onClick={() => navigateToModule('transporeon', 'visibility')}
                  className="px-2.5 py-1 text-xs border border-[#D9E0E6] dark:border-slate-700 rounded hover:border-[#0070F2]"
                >
                  Real-Time Visibility
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
              <div className="p-2.5 rounded border border-[#E5E9EE] dark:border-slate-800 bg-[#F5F6F7] dark:bg-slate-950">
                <div className="text-[11px] text-[#556B82]">Transport Visibility</div>
                <div className="text-base font-semibold font-mono tabular-nums mt-0.5">
                  {state.transporeonTransports.filter((t) => Boolean(t.lastTrackingUpdate)).length} / {state.transporeonTransports.length}
                </div>
                <div className="text-[10px] text-[#556B82]">Live telemetry linked</div>
              </div>
              <div className="p-2.5 rounded border border-[#E5E9EE] dark:border-slate-800 bg-[#F5F6F7] dark:bg-slate-950">
                <div className="text-[11px] text-[#556B82]">Delayed Shipments</div>
                <div className={`text-base font-semibold font-mono tabular-nums mt-0.5 ${metrics.delayedShipments > 0 ? 'text-red-600' : ''}`}>
                  {metrics.delayedShipments}
                </div>
                <div className="text-[10px] text-[#556B82]">Across SAP + Transporeon</div>
              </div>
              <div className="p-2.5 rounded border border-[#E5E9EE] dark:border-slate-800 bg-[#F5F6F7] dark:bg-slate-950">
                <div className="text-[11px] text-[#556B82]">Vehicle Allocation</div>
                <div className="text-base font-semibold font-mono tabular-nums mt-0.5">
                  {state.transporeonTransports.filter((t) => t.allocationStatus === 'Allocated').length}
                </div>
                <div className="text-[10px] text-[#556B82]">Active RTV allocations</div>
              </div>
              <div className="p-2.5 rounded border border-[#E5E9EE] dark:border-slate-800 bg-[#F5F6F7] dark:bg-slate-950">
                <div className="text-[11px] text-[#556B82]">Transport Assignment</div>
                <div className="text-base font-semibold font-mono tabular-nums mt-0.5">
                  {state.transporeonTransports.filter((t) => Boolean(t.linkedSapShipmentId)).length}
                </div>
                <div className="text-[10px] text-[#556B82]">Mapped to SAP TMS</div>
              </div>
              <div className="p-2.5 rounded border border-[#E5E9EE] dark:border-slate-800 bg-[#F5F6F7] dark:bg-slate-950">
                <div className="text-[11px] text-[#556B82]">Delivery Performance</div>
                <div className="text-base font-semibold font-mono tabular-nums mt-0.5">{metrics.transportOTD}%</div>
                <div className="text-[10px] text-[#556B82]">On-time execution</div>
              </div>
              <div className="p-2.5 rounded border border-[#E5E9EE] dark:border-slate-800 bg-[#F5F6F7] dark:bg-slate-950">
                <div className="text-[11px] text-[#556B82]">API Calls &amp; Errors</div>
                <div className="text-base font-semibold font-mono tabular-nums mt-0.5">
                  {state.transporeonApiLogs.length} / <span className="text-red-600">{state.transporeonApiLogs.filter((l) => !l.success).length}</span>
                </div>
                <div className="text-[10px] text-[#556B82]">Total / Failed requests</div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <div className="xl:col-span-7 bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-[#1D2D3E] dark:text-slate-100">
                    12-Month Demand vs. Forecast Trajectory
                  </h2>
                  <p className="text-xs text-[#556B82] dark:text-slate-400">
                    Aggregated unit demand across top industrial SKUs
                  </p>
                </div>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={monthlyTrendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E9EE" />
                    <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="actualDemand" name="Actual Demand (Units)" fill="#0070F2" radius={[3, 3, 0, 0]} />
                    <Line
                      type="monotone"
                      dataKey="forecast"
                      name="Planned Forecast"
                      stroke="#0E7C66"
                      strokeWidth={2}
                      dot={false}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>

              <div className="pt-2 border-t border-[#E5E9EE] dark:border-slate-800">
                <h3 className="text-sm font-semibold text-[#1D2D3E] dark:text-slate-100 mb-3">
                  Plant-wise Valuation &amp; Order Flow (INR Lakhs)
                </h3>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={plantBreakdown}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5E9EE" />
                      <XAxis dataKey="plant" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar dataKey="inventoryLakhs" name="Inventory Value (₹L)" fill="#0070F2" radius={[3, 3, 0, 0]} />
                      <Bar dataKey="procurementLakhs" name="PO Spend (₹L)" fill="#D97706" radius={[3, 3, 0, 0]} />
                      <Bar dataKey="salesLakhs" name="Sales Value (₹L)" fill="#0E7C66" radius={[3, 3, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div className="xl:col-span-5">
              <AIAssistantDrawer embedded />
            </div>
          </div>
        </div>
      )}

      {subTab === 'pillars' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-4 space-y-3">
            <h3 className="text-sm font-semibold text-[#1D2D3E] dark:text-slate-100 border-b border-[#E5E9EE] dark:border-slate-800 pb-2">
              1. Procurement KPIs
            </h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-[#556B82]">PO Cycle Time</span><span className="font-mono tabular-nums font-medium">3.4 Days</span></div>
              <div className="flex justify-between"><span className="text-[#556B82]">Supplier On-Time Delivery</span><span className="font-mono tabular-nums font-medium">{metrics.avgVendorOTD}%</span></div>
              <div className="flex justify-between"><span className="text-[#556B82]">Total Procurement Spend</span><span className="font-mono tabular-nums font-medium">{formatINR(metrics.totalSpend)}</span></div>
              <div className="flex justify-between"><span className="text-[#556B82]">Vendor Quality Score</span><span className="font-mono tabular-nums font-medium">{metrics.avgVendorQuality}%</span></div>
              <div className="flex justify-between"><span className="text-[#556B82]">Open Purchase Requisitions</span><span className="font-mono tabular-nums font-medium">{state.purchaseRequisitions.filter((r) => !r.linkedPoNumber).length}</span></div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-4 space-y-3">
            <h3 className="text-sm font-semibold text-[#1D2D3E] dark:text-slate-100 border-b border-[#E5E9EE] dark:border-slate-800 pb-2">
              2. Inventory KPIs
            </h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-[#556B82]">Inventory Turnover Ratio</span><span className="font-mono tabular-nums font-medium">{metrics.inventoryTurnover}x</span></div>
              <div className="flex justify-between"><span className="text-[#556B82]">Days Inventory Outstanding</span><span className="font-mono tabular-nums font-medium">{metrics.dio} Days</span></div>
              <div className="flex justify-between"><span className="text-[#556B82]">Stockout Rate</span><span className="font-mono tabular-nums font-medium text-red-600">{metrics.stockoutRate}%</span></div>
              <div className="flex justify-between"><span className="text-[#556B82]">Inventory Accuracy</span><span className="font-mono tabular-nums font-medium">98.6%</span></div>
              <div className="flex justify-between"><span className="text-[#556B82]">Excess Inventory Ratio</span><span className="font-mono tabular-nums font-medium">{metrics.excessRatio}%</span></div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-4 space-y-3">
            <h3 className="text-sm font-semibold text-[#1D2D3E] dark:text-slate-100 border-b border-[#E5E9EE] dark:border-slate-800 pb-2">
              3. Warehouse (EWM) KPIs
            </h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-[#556B82]">Storage Capacity Utilization</span><span className="font-mono tabular-nums font-medium">{metrics.whUtilization}%</span></div>
              <div className="flex justify-between"><span className="text-[#556B82]">Picking Accuracy</span><span className="font-mono tabular-nums font-medium">99.2%</span></div>
              <div className="flex justify-between"><span className="text-[#556B82]">Order Processing Time</span><span className="font-mono tabular-nums font-medium">2.1 Hrs</span></div>
              <div className="flex justify-between"><span className="text-[#556B82]">Completed Warehouse Tasks</span><span className="font-mono tabular-nums font-medium">{metrics.completedTasks} / {metrics.totalTasks}</span></div>
              <div className="flex justify-between"><span className="text-[#556B82]">Active Storage Bins</span><span className="font-mono tabular-nums font-medium">{state.storageBins.length}</span></div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-4 space-y-3">
            <h3 className="text-sm font-semibold text-[#1D2D3E] dark:text-slate-100 border-b border-[#E5E9EE] dark:border-slate-800 pb-2">
              4. Transportation (TMS) KPIs
            </h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-[#556B82]">On-Time Delivery Rate</span><span className="font-mono tabular-nums font-medium">{metrics.transportOTD}%</span></div>
              <div className="flex justify-between"><span className="text-[#556B82]">Total Freight Spend</span><span className="font-mono tabular-nums font-medium">{formatINR(metrics.totalFreight)}</span></div>
              <div className="flex justify-between"><span className="text-[#556B82]">Vehicle Load Utilization</span><span className="font-mono tabular-nums font-medium">{metrics.avgVehicleUtil}%</span></div>
              <div className="flex justify-between"><span className="text-[#556B82]">Delivered Shipments</span><span className="font-mono tabular-nums font-medium">{metrics.deliveredShipments}</span></div>
              <div className="flex justify-between"><span className="text-[#556B82]">Delayed Shipments</span><span className="font-mono tabular-nums font-medium text-red-600">{metrics.delayedShipments}</span></div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-4 space-y-3">
            <h3 className="text-sm font-semibold text-[#1D2D3E] dark:text-slate-100 border-b border-[#E5E9EE] dark:border-slate-800 pb-2">
              5. Sales &amp; Order Fulfillment KPIs
            </h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-[#556B82]">Order Fulfilment Rate</span><span className="font-mono tabular-nums font-medium">{metrics.fulfillmentRate}%</span></div>
              <div className="flex justify-between"><span className="text-[#556B82]">Perfect Order Rate</span><span className="font-mono tabular-nums font-medium">94.5%</span></div>
              <div className="flex justify-between"><span className="text-[#556B82]">Order Cycle Time</span><span className="font-mono tabular-nums font-medium">2.8 Days</span></div>
              <div className="flex justify-between"><span className="text-[#556B82]">ATP Service Level</span><span className="font-mono tabular-nums font-medium">{metrics.serviceLevel}%</span></div>
              <div className="flex justify-between"><span className="text-[#556B82]">Total Sales Order Value</span><span className="font-mono tabular-nums font-medium">{formatINR(metrics.totalSalesRev)}</span></div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'charts' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-4">
            <h3 className="text-sm font-semibold text-[#1D2D3E] dark:text-slate-100 mb-3">
              Supplier Spend (₹ Lakhs) vs. On-Time Delivery (%)
            </h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={vendorSpendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E9EE" />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis yAxisId="left" tick={{ fontSize: 11 }} />
                  <YAxis yAxisId="right" orientation="right" domain={[60, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar yAxisId="left" dataKey="spendLakhs" name="PO Spend (₹L)" fill="#0070F2" radius={[3, 3, 0, 0]} />
                  <Line yAxisId="right" type="monotone" dataKey="otd" name="OTD (%)" stroke="#0E7C66" strokeWidth={2} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-4">
            <h3 className="text-sm font-semibold text-[#1D2D3E] dark:text-slate-100 mb-3">
              Inventory Value Distribution by Material Category (₹ Lakhs)
            </h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryBreakdown}
                    dataKey="valueLakhs"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={95}
                    paddingAngle={2}
                    label={({ name, value }) => `${name}: ₹${value}L`}
                  >
                    {categoryBreakdown.map((_, idx) => (
                      <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
