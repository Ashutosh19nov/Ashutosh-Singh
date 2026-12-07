import React, { useEffect, useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Globe, Link2, MapPin, Navigation, Plus, Truck, X } from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import { ShipmentStatus, TransporeonMilestoneStage, Vehicle } from '../../types/erp';
import { formatINR } from '../../utils/exportUtils';
import { DataTable, KPITile, StatusLabel, SubTabBar } from '../ui/ERPPrimitives';

type TransportationTab = 'shipments' | 'freight' | 'vehicles' | 'carriers' | 'routes' | 'tracking' | 'analytics';

const VALID_TMS_TABS: TransportationTab[] = [
  'shipments',
  'freight',
  'vehicles',
  'carriers',
  'routes',
  'tracking',
  'analytics',
];

const SHIPMENT_STATUSES: ShipmentStatus[] = [
  'Created',
  'Planned',
  'Vehicle Assigned',
  'Picked Up',
  'In Transit',
  'At Transit Hub',
  'Out for Delivery',
  'Delivered',
  'Delayed',
  'Cancelled',
];

const MILESTONE_STAGES: TransporeonMilestoneStage[] = [
  'Transport Created',
  'Transport Accepted',
  'Vehicle Assigned',
  'Vehicle Allocated',
  'Picked Up',
  'In Transit',
  'Near Destination',
  'Delivered',
];

const ROUTE_OPTIONS = [
  { name: 'NH-48 Express Corridor', carrier: 'BlueDart Surface Express', costPerKm: 31, transitHrs: 18, reliability: 96 },
  { name: 'NH-48 Golden Quad Consolidated', carrier: 'TCI Freight Logistics', costPerKm: 26, transitHrs: 24, reliability: 92 },
  { name: 'Dedicated Relay Fleet', carrier: 'Rivigo Relay Fleet', costPerKm: 34, transitHrs: 15, reliability: 98 },
  { name: 'Rail-Road Multimodal Hub', carrier: 'Gati-KWE Supply Chain', costPerKm: 22, transitHrs: 34, reliability: 87 },
];

export const TransportationModule: React.FC = () => {
  const {
    state,
    activeSubTab,
    transporeonConfig,
    navigateToModule,
    saveVehicle,
    createShipment,
    updateShipmentStatus,
    mapSapShipmentToTransporeon,
    notify,
  } = useERP();

  const [tab, setTab] = useState<TransportationTab>('shipments');
  const [shipFormOpen, setShipFormOpen] = useState(false);
  const [vehModal, setVehModal] = useState<Vehicle | null>(null);
  const [mappingShipmentId, setMappingShipmentId] = useState<string | null>(null);
  const [selectedTrackingId, setSelectedTrackingId] = useState<string>(state.shipments[0]?.shipmentId ?? '');

  useEffect(() => {
    if (VALID_TMS_TABS.includes(activeSubTab as TransportationTab)) {
      setTab(activeSubTab as TransportationTab);
    }
  }, [activeSubTab]);

  // New Shipment Form
  const [srcLoc, setSrcLoc] = useState('Pune Plant 1000');
  const [dstLoc, setDstLoc] = useState('Surat Hazira');
  const [distKm, setDistKm] = useState(410);
  const [transporter, setTransporter] = useState('TCI Freight Logistics');
  const [vehNum, setVehNum] = useState(state.vehicles[0]?.vehicleNumber ?? 'TRK-MH12-01');
  const [delRef, setDelRef] = useState('');
  const [dispDate] = useState('2026-11-30');
  const [expDate, setExpDate] = useState('2026-12-03');
  const [freight, setFreight] = useState(12800);

  // Route Optimizer state
  const [optDist, setOptDist] = useState(650);
  const [optUnits, setOptUnits] = useState(12);

  const analytics = useMemo(() => {
    const totalFreight = state.shipments.reduce((s, sh) => s + sh.freightCost, 0);
    const totalKm = state.shipments.reduce((s, sh) => s + sh.distanceKm, 0);
    const totalUnits = state.shipments.reduce((s, sh) => s + sh.totalUnits, 0);
    const delivered = state.shipments.filter((s) => s.status === 'Delivered').length;
    const delayed = state.shipments.filter((s) => s.status === 'Delayed').length;
    const avgUtil = Math.round(
      state.shipments.reduce((s, sh) => s + sh.loadUtilizationPct, 0) / Math.max(1, state.shipments.length)
    );
    const costPerUnit = Math.round(totalFreight / Math.max(1, totalUnits));
    const costPerKm = Number((totalFreight / Math.max(1, totalKm)).toFixed(2));
    const costPerShipment = Math.round(totalFreight / Math.max(1, state.shipments.length));
    const otdPct = Number((((state.shipments.length - delayed) / Math.max(1, state.shipments.length)) * 100).toFixed(1));
    const emptyRunningPct = 14.2;
    const avgTransitDays = 3.1;

    const assignedCount = state.shipments.filter((s) => Boolean(s.transporeonTransportId)).length;
    const acceptedTransports = state.transporeonTransports.filter((t) => t.acceptanceStatus === 'Accepted').length;
    const pendingTransports = state.transporeonTransports.filter((t) => t.acceptanceStatus === 'Pending Offer').length;

    const byCarrier: Record<
      string,
      {
        carrier: string;
        shipments: number;
        freight: number;
        distanceKm: number;
        delivered: number;
        delayed: number;
        transporeonLinked: number;
      }
    > = {};

    state.shipments.forEach((s) => {
      if (!byCarrier[s.transporter]) {
        byCarrier[s.transporter] = {
          carrier: s.transporter,
          shipments: 0,
          freight: 0,
          distanceKm: 0,
          delivered: 0,
          delayed: 0,
          transporeonLinked: 0,
        };
      }
      byCarrier[s.transporter].shipments += 1;
      byCarrier[s.transporter].freight += s.freightCost;
      byCarrier[s.transporter].distanceKm += s.distanceKm;
      if (s.status === 'Delivered') byCarrier[s.transporter].delivered += 1;
      if (s.status === 'Delayed') byCarrier[s.transporter].delayed += 1;
      if (s.transporeonTransportId) byCarrier[s.transporter].transporeonLinked += 1;
    });

    return {
      totalFreight,
      costPerUnit,
      costPerKm,
      costPerShipment,
      avgUtil,
      otdPct,
      delayed,
      delivered,
      emptyRunningPct,
      avgTransitDays,
      assignedCount,
      acceptedTransports,
      pendingTransports,
      carrierChart: Object.values(byCarrier),
    };
  }, [state.shipments, state.transporeonTransports]);

  const trackedShipment = useMemo(
    () => state.shipments.find((s) => s.shipmentId === selectedTrackingId) ?? state.shipments[0] ?? null,
    [selectedTrackingId, state.shipments]
  );

  const trackedTransporeon = useMemo(
    () =>
      trackedShipment?.transporeonTransportId
        ? state.transporeonTransports.find((t) => t.transportId === trackedShipment.transporeonTransportId) ?? null
        : null,
    [trackedShipment, state.transporeonTransports]
  );

  const handleMapToTransporeon = async (shipmentId: string) => {
    setMappingShipmentId(shipmentId);
    try {
      await mapSapShipmentToTransporeon(shipmentId);
    } finally {
      setMappingShipmentId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-[#1D2D3E] dark:text-slate-100">
            Transportation Management (TMS)
          </h1>
          <p className="text-xs text-[#556B82] dark:text-slate-400">
            Shipment Planning, Freight Billing, Fleet &amp; Carrier Master, 10-Stage Live Tracking, and Transporeon Sync
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusLabel status={transporeonConfig?.connectionStatus ?? 'Disconnected'} />
          <button
            type="button"
            onClick={() => navigateToModule('transporeon', 'dashboard')}
            className="px-3 py-1.5 text-xs font-medium bg-[#0070F2] text-white rounded hover:bg-[#0058C4] inline-flex items-center gap-1.5"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Transporeon Cockpit</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KPITile label="Total Freight Spend" value={formatINR(analytics.totalFreight)} subtext={`${state.shipments.length} shipments`} tone="primary" />
        <KPITile label="On-Time Delivery (OTD)" value={`${analytics.otdPct}%`} subtext={`${analytics.delayed} delayed`} tone={analytics.delayed > 0 ? 'warning' : 'success'} />
        <KPITile label="Freight Cost / Unit" value={formatINR(analytics.costPerUnit)} subtext={`Avg ${formatINR(analytics.costPerShipment)}/trip`} />
        <KPITile label="Freight Cost / KM" value={`₹${analytics.costPerKm}`} subtext={`Avg transit ${analytics.avgTransitDays}d`} />
        <KPITile label="Vehicle Utilization" value={`${analytics.avgUtil}%`} subtext={`Empty run ${analytics.emptyRunningPct}%`} tone="success" />
        <KPITile
          label="Transporeon Linked"
          value={`${analytics.assignedCount} / ${state.shipments.length}`}
          subtext={`${state.transporeonTransports.length} external orders`}
        />
      </div>

      <SubTabBar
        tabs={[
          { id: 'shipments', label: `Shipment Management (${state.shipments.length})` },
          { id: 'freight', label: 'Freight Management' },
          { id: 'vehicles', label: `Vehicle Management (${state.vehicles.length})` },
          { id: 'carriers', label: `Carrier Management (${analytics.carrierChart.length})` },
          { id: 'routes', label: 'Route Planning' },
          { id: 'tracking', label: 'Shipment Tracking' },
          { id: 'analytics', label: 'Transportation Analytics' },
        ]}
        active={tab}
        onChange={(id) => setTab(id as TransportationTab)}
      />

      {tab === 'shipments' && (
        <div className="space-y-4">
          {shipFormOpen && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const veh = state.vehicles.find((v) => v.vehicleNumber === vehNum);
                const del = state.outboundDeliveries.find((d) => d.deliveryNumber === delRef);
                createShipment({
                  deliveryNumber: del?.deliveryNumber,
                  salesOrderNumber: del?.salesOrderNumber,
                  sourceLocation: srcLoc,
                  destination: dstLoc,
                  distanceKm: distKm,
                  transporter,
                  vehicleNumber: vehNum,
                  driverName: veh?.driverName ?? 'Assigned Driver',
                  dispatchDate: dispDate,
                  expectedDeliveryDate: expDate,
                  freightCost: freight,
                  totalUnits: del?.deliveryQuantity ?? 10,
                  loadUtilizationPct: 85,
                  routeName: 'NH-48 Express Corridor',
                });
                setShipFormOpen(false);
              }}
              className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-4 space-y-3 text-xs"
            >
              <div className="flex items-center justify-between border-b pb-2">
                <h3 className="text-sm font-semibold">Create &amp; Schedule Shipment</h3>
                <button type="button" onClick={() => setShipFormOpen(false)}><X className="w-4 h-4" /></button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[#556B82] mb-1">Outbound Delivery Ref</label>
                  <select value={delRef} onChange={(e) => setDelRef(e.target.value)} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono">
                    <option value="">Standalone Shipment</option>
                    {state.outboundDeliveries.map((d) => <option key={d.deliveryNumber} value={d.deliveryNumber}>{d.deliveryNumber} · {d.customerName}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[#556B82] mb-1">Source Location</label>
                  <input value={srcLoc} onChange={(e) => setSrcLoc(e.target.value)} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950" />
                </div>
                <div>
                  <label className="block text-[#556B82] mb-1">Destination</label>
                  <input value={dstLoc} onChange={(e) => setDstLoc(e.target.value)} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950" />
                </div>
                <div>
                  <label className="block text-[#556B82] mb-1">Distance (KM)</label>
                  <input type="number" min={1} value={distKm} onChange={(e) => setDistKm(Number(e.target.value))} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono" />
                </div>
                <div>
                  <label className="block text-[#556B82] mb-1">Transporter</label>
                  <select value={transporter} onChange={(e) => setTransporter(e.target.value)} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950">
                    <option>BlueDart Surface Express</option>
                    <option>TCI Freight Logistics</option>
                    <option>Gati-KWE Supply Chain</option>
                    <option>Rivigo Relay Fleet</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[#556B82] mb-1">Assign Vehicle</label>
                  <select value={vehNum} onChange={(e) => setVehNum(e.target.value)} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono">
                    {state.vehicles.map((v) => <option key={v.vehicleNumber} value={v.vehicleNumber}>{v.vehicleNumber} ({v.driverName})</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[#556B82] mb-1">Expected Delivery</label>
                  <input type="date" value={expDate} onChange={(e) => setExpDate(e.target.value)} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono" />
                </div>
                <div>
                  <label className="block text-[#556B82] mb-1">Freight Cost (INR)</label>
                  <input type="number" min={0} value={freight} onChange={(e) => setFreight(Number(e.target.value))} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono" />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShipFormOpen(false)} className="px-3 py-1.5 border rounded">Cancel</button>
                <button type="submit" className="px-4 py-1.5 bg-[#0070F2] text-white rounded">Dispatch Shipment</button>
              </div>
            </form>
          )}

          <DataTable
            data={state.shipments}
            searchPlaceholder="Search Shipment ID, SO, Delivery, Transporeon ID, Destination..."
            searchFilter={(s, q) =>
              s.shipmentId.toLowerCase().includes(q) ||
              s.destination.toLowerCase().includes(q) ||
              s.status.toLowerCase().includes(q) ||
              (s.deliveryNumber ?? '').toLowerCase().includes(q) ||
              (s.transporeonTransportId ?? '').toLowerCase().includes(q)
            }
            toolbarExtra={
              <button
                type="button"
                onClick={() => setShipFormOpen(true)}
                className="px-3.5 py-1.5 bg-[#0070F2] text-white text-xs font-medium rounded hover:bg-[#0058C4] inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Shipment</span>
              </button>
            }
            columns={[
              {
                key: 'id',
                header: 'Shipment / Delivery',
                sortValue: (s) => s.shipmentId,
                render: (s) => (
                  <div className="font-mono text-xs">
                    <div className="font-semibold text-[#0070F2]">{s.shipmentId}</div>
                    <div className="text-[11px] text-[#556B82]">
                      {s.deliveryNumber ?? '—'} · {s.salesOrderNumber ?? '—'}
                    </div>
                  </div>
                ),
              },
              {
                key: 'route',
                header: 'Lane & Checkpoint',
                render: (s) => (
                  <div>
                    <div className="text-xs font-medium">
                      {s.sourceLocation} → {s.destination} ({s.distanceKm} km)
                    </div>
                    <div className="text-[11px] text-[#556B82]">{s.currentCheckpoint}</div>
                  </div>
                ),
              },
              {
                key: 'veh',
                header: 'Carrier & Fleet',
                render: (s) => (
                  <div>
                    <div className="text-xs">{s.transporter}</div>
                    <div className="text-[11px] font-mono text-[#556B82]">
                      {s.vehicleNumber} · {s.driverName}
                    </div>
                  </div>
                ),
              },
              {
                key: 'tp',
                header: 'Transporeon Link',
                render: (s) =>
                  s.transporeonTransportId ? (
                    <div className="space-y-0.5">
                      <div className="font-mono text-[11px] font-semibold text-[#0070F2]">{s.transporeonTransportId}</div>
                      <StatusLabel status={s.transporeonAssignmentStatus ?? 'Assigned'} />
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={mappingShipmentId === s.shipmentId}
                      onClick={() => handleMapToTransporeon(s.shipmentId)}
                      className="px-2 py-1 text-[11px] border border-[#0070F2] text-[#0070F2] rounded hover:bg-[#EBF5FF] dark:hover:bg-sky-950/40 inline-flex items-center gap-1 disabled:opacity-50"
                    >
                      <Link2 className="w-3 h-3" />
                      <span>{mappingShipmentId === s.shipmentId ? 'Mapping...' : 'Map to Transporeon'}</span>
                    </button>
                  ),
              },
              {
                key: 'cost',
                header: 'Freight',
                align: 'right',
                sortValue: (s) => s.freightCost,
                render: (s) => <span className="font-mono text-xs tabular-nums">{formatINR(s.freightCost)}</span>,
              },
              { key: 'status', header: 'Tracking Status', render: (s) => <StatusLabel status={s.status} /> },
              {
                key: 'act',
                header: 'Update Milestone',
                align: 'right',
                render: (s) => (
                  <select
                    value={s.status}
                    onChange={(e) => updateShipmentStatus(s.shipmentId, e.target.value as ShipmentStatus)}
                    className="px-2 py-1 text-xs border rounded bg-[#F5F6F7] dark:bg-slate-950"
                  >
                    {SHIPMENT_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                ),
              },
            ]}
          />
        </div>
      )}

      {tab === 'freight' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <KPITile label="Total Freight Ledger" value={formatINR(analytics.totalFreight)} subtext="Active SAP TMS shipments" tone="primary" />
            <KPITile label="Average Rate / KM" value={`₹${analytics.costPerKm}`} subtext="Weighted corridor rate" />
            <KPITile label="Average Cost / Unit" value={formatINR(analytics.costPerUnit)} subtext="Across dispatched loads" tone="success" />
          </div>
          <DataTable
            data={state.shipments}
            searchPlaceholder="Search Shipment ID, Carrier, Route, or Transporeon ID..."
            searchFilter={(s, q) =>
              s.shipmentId.toLowerCase().includes(q) ||
              s.transporter.toLowerCase().includes(q) ||
              s.routeName.toLowerCase().includes(q) ||
              (s.transporeonTransportId ?? '').toLowerCase().includes(q)
            }
            columns={[
              { key: 'sid', header: 'Shipment ID', render: (s) => <span className="font-mono text-xs font-semibold text-[#0070F2]">{s.shipmentId}</span> },
              { key: 'car', header: 'Carrier & Route', render: (s) => <div><div className="text-xs font-medium">{s.transporter}</div><div className="text-[11px] text-[#556B82]">{s.routeName}</div></div> },
              { key: 'dist', header: 'Distance', align: 'right', render: (s) => <span className="font-mono text-xs tabular-nums">{s.distanceKm} km</span> },
              { key: 'units', header: 'Load & Util.', align: 'right', render: (s) => <span className="font-mono text-xs tabular-nums">{s.totalUnits} u · {s.loadUtilizationPct}%</span> },
              { key: 'rate', header: 'Rate / KM', align: 'right', render: (s) => <span className="font-mono text-xs tabular-nums">₹{(s.freightCost / Math.max(1, s.distanceKm)).toFixed(2)}</span> },
              { key: 'tp', header: 'Transporeon Ref', render: (s) => <span className="font-mono text-xs text-[#556B82]">{s.transporeonTransportId ?? 'Unlinked'}</span> },
              { key: 'cost', header: 'Total Freight', align: 'right', render: (s) => <span className="font-mono text-xs font-semibold tabular-nums">{formatINR(s.freightCost)}</span> },
            ]}
          />
        </div>
      )}

      {tab === 'vehicles' && (
        <DataTable
          data={state.vehicles}
          searchFilter={(v, q) =>
            v.vehicleNumber.toLowerCase().includes(q) ||
            v.driverName.toLowerCase().includes(q) ||
            v.registrationNumber.toLowerCase().includes(q) ||
            (v.allocatedTransporeonId ?? '').toLowerCase().includes(q)
          }
          toolbarExtra={
            <button
              type="button"
              onClick={() =>
                setVehModal({
                  vehicleNumber: `TRK-MH12-${11 + state.vehicles.length}`,
                  vehicleType: '20ft Container',
                  capacityTons: 10,
                  registrationNumber: 'MH-12-XY-9901',
                  driverName: 'Sandeep Gaikwad',
                  driverPhone: '+91-9822099988',
                  fuelType: 'Diesel',
                  status: 'Available',
                  maintenanceStatus: 'Optimal',
                })
              }
              className="px-3.5 py-1.5 bg-[#0070F2] text-white text-xs font-medium rounded inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Vehicle</span>
            </button>
          }
          columns={[
            {
              key: 'num',
              header: 'Vehicle No.',
              render: (v) => (
                <div className="flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5 text-[#0070F2]" />
                  <span className="font-mono text-xs font-semibold text-[#0070F2]">{v.vehicleNumber}</span>
                </div>
              ),
            },
            { key: 'type', header: 'Type & Reg', render: (v) => <div><div className="text-xs font-medium">{v.vehicleType} ({v.capacityTons}T)</div><div className="text-[11px] font-mono text-[#556B82]">{v.registrationNumber} · {v.fuelType}</div></div> },
            { key: 'drv', header: 'Assigned Driver', render: (v) => <div className="text-xs">{v.driverName} <span className="font-mono text-[11px] text-[#556B82]">{v.driverPhone}</span></div> },
            {
              key: 'tp',
              header: 'Transporeon Allocation',
              render: (v) =>
                v.allocatedTransporeonId ? (
                  <button
                    type="button"
                    onClick={() => navigateToModule('transporeon', 'allocation')}
                    className="font-mono text-xs text-[#0070F2] hover:underline"
                  >
                    {v.allocatedTransporeonId}
                  </button>
                ) : (
                  <span className="text-xs text-[#556B82]">Not allocated</span>
                ),
            },
            { key: 'st', header: 'Status', render: (v) => <StatusLabel status={v.status} /> },
            { key: 'mnt', header: 'Maintenance', render: (v) => <StatusLabel status={v.maintenanceStatus} /> },
          ]}
        />
      )}

      {tab === 'carriers' && (
        <DataTable
          data={analytics.carrierChart}
          searchPlaceholder="Search Carrier Name..."
          searchFilter={(c, q) => c.carrier.toLowerCase().includes(q)}
          columns={[
            { key: 'carrier', header: 'Carrier / Transporter', render: (c) => <span className="text-xs font-semibold">{c.carrier}</span> },
            { key: 'ship', header: 'Shipments', align: 'right', render: (c) => <span className="font-mono text-xs tabular-nums">{c.shipments}</span> },
            { key: 'del', header: 'Delivered', align: 'right', render: (c) => <span className="font-mono text-xs tabular-nums text-emerald-700 dark:text-emerald-400">{c.delivered}</span> },
            { key: 'dly', header: 'Delayed', align: 'right', render: (c) => <span className={`font-mono text-xs tabular-nums ${c.delayed > 0 ? 'text-red-600 font-semibold' : ''}`}>{c.delayed}</span> },
            {
              key: 'otd',
              header: 'OTD %',
              align: 'right',
              render: (c) => (
                <span className="font-mono text-xs tabular-nums">
                  {Math.round(((c.shipments - c.delayed) / Math.max(1, c.shipments)) * 100)}%
                </span>
              ),
            },
            { key: 'km', header: 'Total Distance', align: 'right', render: (c) => <span className="font-mono text-xs tabular-nums">{c.distanceKm} km</span> },
            { key: 'tp', header: 'Transporeon Mapped', align: 'right', render: (c) => <span className="font-mono text-xs tabular-nums">{c.transporeonLinked}</span> },
            { key: 'fr', header: 'Total Freight Spend', align: 'right', render: (c) => <span className="font-mono text-xs font-semibold tabular-nums">{formatINR(c.freight)}</span> },
          ]}
        />
      )}

      {tab === 'routes' && (
        <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold">Route Comparison &amp; Freight Cost Optimizer</h3>
              <p className="text-xs text-[#556B82]">Simulate distance and unit volume to compare total landed freight cost and transit reliability across corridors.</p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <label className="flex items-center gap-1.5">
                <span>Distance (KM):</span>
                <input type="number" min={50} value={optDist} onChange={(e) => setOptDist(Number(e.target.value))} className="w-20 px-2 py-1 border rounded font-mono bg-[#F5F6F7] dark:bg-slate-950" />
              </label>
              <label className="flex items-center gap-1.5">
                <span>Load Units:</span>
                <input type="number" min={1} value={optUnits} onChange={(e) => setOptUnits(Number(e.target.value))} className="w-20 px-2 py-1 border rounded font-mono bg-[#F5F6F7] dark:bg-slate-950" />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {ROUTE_OPTIONS.map((r) => {
              const total = r.costPerKm * optDist;
              const perUnit = Math.round(total / Math.max(1, optUnits));
              const lowest = r.costPerKm === 22;
              return (
                <div key={r.name} className={`p-4 rounded border ${lowest ? 'border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/20' : 'border-[#E5E9EE] dark:border-slate-800'} space-y-2`}>
                  <div className="flex items-center justify-between">
                    <Navigation className="w-4 h-4 text-[#0070F2]" />
                    <span className="text-[11px] font-mono font-semibold text-[#556B82]">{r.reliability}% OTD</span>
                  </div>
                  <div className="text-xs font-semibold">{r.name}</div>
                  <div className="text-[11px] text-[#556B82]">{r.carrier}</div>
                  <div className="pt-2 border-t border-[#E5E9EE] dark:border-slate-800 space-y-1 font-mono text-xs">
                    <div>Est. Freight: <strong>{formatINR(total)}</strong></div>
                    <div>Cost / Unit: <strong>{formatINR(perUnit)}</strong></div>
                    <div>Transit: <strong>{r.transitHrs} hrs</strong></div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setTransporter(r.carrier);
                      setDistKm(optDist);
                      setFreight(total);
                      setTab('shipments');
                      setShipFormOpen(true);
                      notify('info', `Selected ${r.name}`, `Loaded ${formatINR(total)} estimate into Shipment planner.`);
                    }}
                    className="w-full py-1.5 text-xs bg-[#0070F2] text-white rounded hover:bg-[#0058C4]"
                  >
                    Use Route for Shipment
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'tracking' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E9EE] dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-semibold">Shipment Tracking &amp; Transporeon Visibility</h3>
                <p className="text-xs text-[#556B82]">
                  Inspect SAP shipment milestones, Transporeon telemetry checkpoints, and live GPS coordinates when supplied.
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <select
                  value={trackedShipment?.shipmentId ?? ''}
                  onChange={(e) => setSelectedTrackingId(e.target.value)}
                  className="px-2.5 py-1.5 border rounded font-mono bg-[#F5F6F7] dark:bg-slate-950"
                >
                  {state.shipments.map((s) => (
                    <option key={s.shipmentId} value={s.shipmentId}>
                      {s.shipmentId} · {s.sourceLocation} → {s.destination}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => navigateToModule('transporeon', 'visibility')}
                  className="px-3 py-1.5 bg-[#0070F2] text-white rounded hover:bg-[#0058C4]"
                >
                  Open RTV Console
                </button>
              </div>
            </div>

            {trackedShipment ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 rounded border border-[#E5E9EE] dark:border-slate-800 bg-[#F5F6F7] dark:bg-slate-950">
                    <div className="text-[#556B82]">SAP Shipment / Vehicle</div>
                    <div className="font-mono font-semibold mt-0.5">{trackedShipment.shipmentId}</div>
                    <div className="font-mono text-[11px] text-[#556B82]">{trackedShipment.vehicleNumber} · {trackedShipment.driverName}</div>
                  </div>
                  <div className="p-3 rounded border border-[#E5E9EE] dark:border-slate-800 bg-[#F5F6F7] dark:bg-slate-950">
                    <div className="text-[#556B82]">Lane</div>
                    <div className="font-medium mt-0.5">{trackedShipment.sourceLocation} → {trackedShipment.destination}</div>
                    <div className="text-[11px] text-[#556B82]">Expected: {trackedShipment.expectedDeliveryDate}</div>
                  </div>
                  <div className="p-3 rounded border border-[#E5E9EE] dark:border-slate-800 bg-[#F5F6F7] dark:bg-slate-950">
                    <div className="text-[#556B82]">Transporeon Transport</div>
                    <div className="font-mono font-semibold mt-0.5">{trackedShipment.transporeonTransportId ?? 'Unlinked'}</div>
                    <div className="text-[11px] text-[#556B82]">ETA: {trackedShipment.transporeonEta ?? trackedTransporeon?.eta ?? 'Pending'}</div>
                  </div>
                  <div className="p-3 rounded border border-[#E5E9EE] dark:border-slate-800 bg-[#F5F6F7] dark:bg-slate-950">
                    <div className="text-[#556B82]">Current Status</div>
                    <div className="mt-1"><StatusLabel status={trackedShipment.status} /></div>
                    <div className="text-[11px] text-[#556B82] mt-1">{trackedShipment.currentCheckpoint}</div>
                  </div>
                </div>

                {/* Live GPS / Telemetry or explicit unavailable banner */}
                {trackedShipment.transporeonLastTrackingUpdate || trackedTransporeon?.lastTrackingUpdate ? (
                  <div className="p-3 rounded border border-emerald-200 dark:border-emerald-900 bg-emerald-50/40 dark:bg-emerald-950/20 text-xs flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>
                        <strong>Live Telemetry:</strong>{' '}
                        {trackedTransporeon?.currentLocation ?? trackedShipment.currentCheckpoint} · Lat{' '}
                        <span className="font-mono">{trackedShipment.transporeonLatitude ?? trackedTransporeon?.latitude ?? '—'}</span>, Lng{' '}
                        <span className="font-mono">{trackedShipment.transporeonLongitude ?? trackedTransporeon?.longitude ?? '—'}</span>
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-[#556B82]">
                      Updated: {trackedShipment.transporeonLastTrackingUpdate ?? trackedTransporeon?.lastTrackingUpdate}
                    </span>
                  </div>
                ) : (
                  <div className="p-3 rounded border border-amber-300 dark:border-amber-800 bg-amber-50/60 dark:bg-amber-950/20 text-xs text-amber-800 dark:text-amber-300">
                    Live tracking data unavailable – awaiting Transporeon update.
                  </div>
                )}

                {/* 8-Stage Visual Progress Tracker */}
                <div>
                  <div className="text-xs font-semibold text-[#556B82] mb-2">Transporeon Shipment Progress Tracker</div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
                    {MILESTONE_STAGES.map((stage, idx) => {
                      const activeMilestone =
                        trackedTransporeon?.milestoneStage ??
                        (trackedShipment.status === 'Delivered'
                          ? 'Delivered'
                          : trackedShipment.status === 'Out for Delivery'
                            ? 'Near Destination'
                            : trackedShipment.status === 'In Transit' || trackedShipment.status === 'At Transit Hub'
                              ? 'In Transit'
                              : trackedShipment.status === 'Picked Up'
                                ? 'Picked Up'
                                : trackedShipment.status === 'Vehicle Assigned'
                                  ? 'Vehicle Assigned'
                                  : 'Transport Created');
                      const activeIdx = MILESTONE_STAGES.indexOf(activeMilestone);
                      const completed = idx <= activeIdx;
                      return (
                        <div
                          key={stage}
                          className={`p-2 rounded border text-[11px] text-center ${
                            completed
                              ? 'border-[#0070F2] bg-[#EBF5FF] dark:bg-sky-950/40 text-[#0070F2] dark:text-sky-300 font-semibold'
                              : 'border-[#E5E9EE] dark:border-slate-800 text-[#556B82]'
                          }`}
                        >
                          <div className="font-mono text-[10px] mb-0.5">Step {idx + 1}</div>
                          <div>{stage}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-xs text-[#556B82]">No shipments available to track.</div>
            )}
          </div>
        </div>
      )}

      {tab === 'analytics' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <KPITile label="Total Shipments" value={String(state.shipments.length)} subtext="SAP TMS active" />
            <KPITile label="Assigned Shipments" value={String(analytics.assignedCount)} subtext="Mapped to Transporeon" tone="primary" />
            <KPITile label="Accepted Transports" value={String(analytics.acceptedTransports)} subtext={`${analytics.pendingTransports} pending NTO`} tone="success" />
            <KPITile label="Delivered / Delayed" value={`${analytics.delivered} / ${analytics.delayed}`} subtext={`OTD ${analytics.otdPct}%`} tone={analytics.delayed > 0 ? 'warning' : 'success'} />
            <KPITile label="Avg Transit Time" value={`${analytics.avgTransitDays} Days`} subtext={formatINR(analytics.totalFreight)} />
          </div>

          <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-5 space-y-4">
            <h3 className="text-sm font-semibold">Freight Spend &amp; Shipment Volume by Transporter</h3>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.carrierChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E9EE" />
                  <XAxis dataKey="carrier" tick={{ fontSize: 11 }} />
                  <YAxis yAxisId="left" tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
                  <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Tooltip formatter={(v, name) => (name === 'Total Freight' ? formatINR(Number(v ?? 0)) : (v ?? 0))} />
                  <Bar yAxisId="left" dataKey="freight" name="Total Freight" fill="#0070F2" radius={[3, 3, 0, 0]} />
                  <Bar yAxisId="right" dataKey="shipments" name="Shipments" fill="#0F766E" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {vehModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveVehicle(vehModal, true);
              setVehModal(null);
            }}
            className="w-full max-w-md bg-white dark:bg-slate-900 border rounded-md p-5 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="text-sm font-semibold">Add Fleet Vehicle</h3>
              <button type="button" onClick={() => setVehModal(null)}><X className="w-4 h-4" /></button>
            </div>
            <div><label className="block text-[#556B82] mb-1">Vehicle Number</label><input value={vehModal.vehicleNumber} onChange={(e) => setVehModal({ ...vehModal, vehicleNumber: e.target.value })} className="w-full px-2.5 py-1.5 border rounded font-mono bg-[#F5F6F7] dark:bg-slate-950" /></div>
            <div><label className="block text-[#556B82] mb-1">Registration Number</label><input value={vehModal.registrationNumber} onChange={(e) => setVehModal({ ...vehModal, registrationNumber: e.target.value })} className="w-full px-2.5 py-1.5 border rounded font-mono bg-[#F5F6F7] dark:bg-slate-950" /></div>
            <div><label className="block text-[#556B82] mb-1">Driver Name</label><input value={vehModal.driverName} onChange={(e) => setVehModal({ ...vehModal, driverName: e.target.value })} className="w-full px-2.5 py-1.5 border rounded bg-[#F5F6F7] dark:bg-slate-950" /></div>
            <div><label className="block text-[#556B82] mb-1">Capacity (Tons)</label><input type="number" value={vehModal.capacityTons} onChange={(e) => setVehModal({ ...vehModal, capacityTons: Number(e.target.value) })} className="w-full px-2.5 py-1.5 border rounded font-mono bg-[#F5F6F7] dark:bg-slate-950" /></div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setVehModal(null)} className="px-3 py-1.5 border rounded">Cancel</button>
              <button type="submit" className="px-3 py-1.5 bg-[#0070F2] text-white rounded">Save Vehicle</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
