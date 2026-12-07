import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  AlertTriangle,
  Check,
  CheckCircle2,
  Eye,
  FlaskConical,
  Link2,
  Loader2,
  MapPin,
  RefreshCw,
  RotateCw,
  Send,
  Settings,
  ShieldCheck,
  Truck,
  Unlink,
  X,
} from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import {
  TransporeonApiLog,
  TransporeonAuthMethod,
  TransporeonEnvironment,
  TransporeonMilestoneStage,
  TransporeonTransportOrder,
} from '../../types/erp';
import { formatINR } from '../../utils/exportUtils';
import { ColumnDef, DataTable, KPITile, StatusLabel, SubTabBar } from '../ui/ERPPrimitives';

const MILESTONE_STEPS: TransporeonMilestoneStage[] = [
  'Transport Created',
  'Transport Accepted',
  'Vehicle Assigned',
  'Vehicle Allocated',
  'Picked Up',
  'In Transit',
  'Near Destination',
  'Delivered',
];

const DECLINE_QUALIFIERS = [
  { code: 'transport.declined.notruckcapacity', label: 'No truck capacity available' },
  { code: 'transport.declined.assignment.toolate', label: 'Transport assignment too late (lead time exceeded)' },
  { code: 'transport.declined.nomegatrailer', label: 'No mega trailer available' },
  { code: 'transport.declined.notfirstcarrier', label: 'Not highest prioritized carrier for lane' },
  { code: 'transport.declined.noforkliftlicense', label: 'No driver with forklift license available' },
  { code: 'transport.declined.notimeslot.atloadingstation', label: 'No time slot at loading station available' },
];

const PIE_COLORS = ['#0070F2', '#0E7C66', '#D97706', '#DC2626', '#6366F1', '#475569'];

type TransporeonTab =
  | 'dashboard'
  | 'orders'
  | 'acceptance'
  | 'assignment'
  | 'allocation'
  | 'visibility'
  | 'sync-history'
  | 'logs'
  | 'settings'
  | 'tests';

const VALID_TABS: TransporeonTab[] = [
  'dashboard',
  'orders',
  'acceptance',
  'assignment',
  'allocation',
  'visibility',
  'sync-history',
  'logs',
  'settings',
  'tests',
];

export const TransporeonModule: React.FC = () => {
  const {
    state,
    activeSubTab,
    transporeonConfig,
    saveTransporeonConfig,
    testTransporeonConnection,
    fetchTransporeonTransports,
    acceptTransporeonTransport,
    declineTransporeonTransport,
    assignSapShipmentToTransporeon,
    allocateVehicleToTransporeon,
    sendTransporeonStatusUpdate,
    syncTransporeon,
    retryTransporeonRequest,
    runTransporeonTests,
    simulateWebhookPush,
  } = useERP();

  const [tab, setTab] = useState<TransporeonTab>('dashboard');
  const [busy, setBusy] = useState(false);

  // Sync activeSubTab from sidebar navigation
  useEffect(() => {
    if (VALID_TABS.includes(activeSubTab as TransporeonTab)) {
      setTab(activeSubTab as TransporeonTab);
    }
  }, [activeSubTab]);

  // Dashboard filters
  const [dashStatusFilter, setDashStatusFilter] = useState('ALL');
  const [dashDateFrom, setDashDateFrom] = useState('');
  const [dashDateTo, setDashDateTo] = useState('');

  // Transport Orders filters & detail modal
  const [searchId, setSearchId] = useState('');
  const [pickupFilter, setPickupFilter] = useState('');
  const [deliveryFilter, setDeliveryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [pickupDateFilter, setPickupDateFilter] = useState('');
  const [deliveryDateFilter, setDeliveryDateFilter] = useState('');
  const [detailTransport, setDetailTransport] = useState<TransporeonTransportOrder | null>(null);

  // NTO Acceptance / Decline form state
  const [schedulerEmail, setSchedulerEmail] = useState('devendra.patel@gim-erp.in');
  const [declineTarget, setDeclineTarget] = useState<TransporeonTransportOrder | null>(null);
  const [declineQualifier, setDeclineQualifier] = useState<string>(DECLINE_QUALIFIERS[0].code);
  const [declineComment, setDeclineComment] = useState('');

  // Assignment form state
  const [assignTransportId, setAssignTransportId] = useState('');
  const [assignSapShipmentId, setAssignSapShipmentId] = useState(state.shipments[0]?.shipmentId || '');
  const [assignLogisticsRef, setAssignLogisticsRef] = useState('');

  // Vehicle Allocation form state
  const [allocTransportId, setAllocTransportId] = useState('');
  const [allocIdType, setAllocIdType] = useState('transport_id');
  const [allocIdValue, setAllocIdValue] = useState('');
  const [allocVehicleNum, setAllocVehicleNum] = useState(state.vehicles[0]?.vehicleNumber || '');
  const [allocRegNum, setAllocRegNum] = useState(state.vehicles[0]?.registrationNumber || '');
  const [allocDriverName, setAllocDriverName] = useState(state.vehicles[0]?.driverName || '');
  const [deallocReason, setDeallocReason] = useState('Vehicle reassigned in SAP TMS');

  // Visibility Tracking form state
  const [visTransportId, setVisTransportId] = useState('');
  const [visLocation, setVisLocation] = useState('');
  const [visLat, setVisLat] = useState('');
  const [visLng, setVisLng] = useState('');
  const [visEta, setVisEta] = useState('2026-12-04T16:30:00Z');
  const [visMilestone, setVisMilestone] = useState<TransporeonMilestoneStage>('In Transit');
  const [visStatus, setVisStatus] = useState('IN_TRANSIT');

  // Sync Engine selected transport
  const [syncTransportId, setSyncTransportId] = useState('');

  // Configuration form state (secrets are write-only, never prefilled from backend!)
  const [cfgEnv, setCfgEnv] = useState<TransporeonEnvironment>('test');
  const [cfgCarrierAuth, setCfgCarrierAuth] = useState<TransporeonAuthMethod>('oauth2_client_credentials');
  const [cfgRtvAuth, setCfgRtvAuth] = useState<TransporeonAuthMethod>('oauth2_client_credentials');
  const [cfgOAuthUrl, setCfgOAuthUrl] = useState('https://login.test.transporeon.com/oauth2/token');
  const [cfgCarrierClientId, setCfgCarrierClientId] = useState('');
  const [cfgCarrierClientSecret, setCfgCarrierClientSecret] = useState('');
  const [cfgCarrierUsername, setCfgCarrierUsername] = useState('');
  const [cfgCarrierPassword, setCfgCarrierPassword] = useState('');
  const [cfgRtvClientId, setCfgRtvClientId] = useState('');
  const [cfgRtvClientSecret, setCfgRtvClientSecret] = useState('');
  const [cfgWebhookSecret, setCfgWebhookSecret] = useState('');
  const [cfgAutoSyncSec, setCfgAutoSyncSec] = useState(0);
  const [cfgDemoMode, setCfgDemoMode] = useState(false);

  useEffect(() => {
    if (transporeonConfig) {
      setCfgEnv(transporeonConfig.environment);
      setCfgCarrierAuth(transporeonConfig.carrierAuthMethod);
      setCfgRtvAuth(transporeonConfig.visibilityAuthMethod);
      setCfgOAuthUrl(transporeonConfig.oauthTokenUrl);
      setCfgAutoSyncSec(transporeonConfig.autoSyncIntervalSec);
      setCfgDemoMode(transporeonConfig.demoMode);
    }
  }, [transporeonConfig]);

  // Keep selected transport defaults synced
  useEffect(() => {
    const first = state.transporeonTransports[0];
    if (!first) return;
    if (!assignTransportId) setAssignTransportId(first.transportId);
    if (!allocTransportId) {
      setAllocTransportId(first.transportId);
      setAllocIdValue(first.transportId);
    }
    if (!visTransportId) setVisTransportId(first.transportId);
    if (!syncTransportId) setSyncTransportId(first.transportId);
  }, [allocTransportId, assignTransportId, state.transporeonTransports, syncTransportId, visTransportId]);

  const filteredTransports = useMemo(() => {
    return state.transporeonTransports.filter((t) => {
      if (searchId && !t.transportId.toLowerCase().includes(searchId.toLowerCase()) && !t.transportReference.toLowerCase().includes(searchId.toLowerCase())) {
        return false;
      }
      if (pickupFilter && !t.pickupLocation.toLowerCase().includes(pickupFilter.toLowerCase())) return false;
      if (deliveryFilter && !t.deliveryLocation.toLowerCase().includes(deliveryFilter.toLowerCase())) return false;
      if (statusFilter !== 'ALL' && t.acceptanceStatus !== statusFilter && t.transportStatus !== statusFilter) return false;
      if (pickupDateFilter && t.pickupDate !== pickupDateFilter) return false;
      if (deliveryDateFilter && t.deliveryDate !== deliveryDateFilter) return false;
      return true;
    });
  }, [deliveryDateFilter, deliveryFilter, pickupDateFilter, pickupFilter, searchId, state.transporeonTransports, statusFilter]);

  const dashTransports = useMemo(() => {
    return state.transporeonTransports.filter((t) => {
      if (dashStatusFilter !== 'ALL' && t.acceptanceStatus !== dashStatusFilter && t.milestoneStage !== dashStatusFilter) {
        return false;
      }
      if (dashDateFrom && t.pickupDate < dashDateFrom) return false;
      if (dashDateTo && t.pickupDate > dashDateTo) return false;
      return true;
    });
  }, [dashDateFrom, dashDateTo, dashStatusFilter, state.transporeonTransports]);

  const kpis = useMemo(() => {
    const list = dashTransports;
    const total = list.length;
    const pending = list.filter((t) => t.acceptanceStatus === 'Pending Offer').length;
    const accepted = list.filter((t) => t.acceptanceStatus === 'Accepted').length;
    const assigned = list.filter((t) => Boolean(t.linkedSapShipmentId) || t.assignmentStatus !== 'Unassigned').length;
    const allocated = list.filter((t) => t.allocationStatus === 'Allocated').length;
    const inTransit = list.filter((t) =>
      ['Picked Up', 'In Transit', 'Near Destination'].includes(t.milestoneStage)
    ).length;
    const delivered = list.filter((t) => t.milestoneStage === 'Delivered').length;
    return { total, pending, accepted, assigned, allocated, inTransit, delivered };
  }, [dashTransports]);

  const charts = useMemo(() => {
    // 1. Transport Status Distribution
    const statusMap = new Map<string, number>();
    dashTransports.forEach((t) => {
      const k = t.milestoneStage;
      statusMap.set(k, (statusMap.get(k) ?? 0) + 1);
    });
    const statusDist = Array.from(statusMap.entries()).map(([name, value]) => ({ name, value }));

    // 2. Daily Movement
    const dayMap = new Map<string, { date: string; pickups: number; deliveries: number }>();
    dashTransports.forEach((t) => {
      const p = dayMap.get(t.pickupDate) ?? { date: t.pickupDate, pickups: 0, deliveries: 0 };
      p.pickups += 1;
      dayMap.set(t.pickupDate, p);
      const d = dayMap.get(t.deliveryDate) ?? { date: t.deliveryDate, pickups: 0, deliveries: 0 };
      d.deliveries += 1;
      dayMap.set(t.deliveryDate, d);
    });
    const dailyMovement = Array.from(dayMap.values()).sort((a, b) => a.date.localeCompare(b.date));

    // 3. On-Time vs Delayed (combining Transporeon + linked SAP shipments)
    const delayedCount =
      dashTransports.filter((t) => t.transportStatus.toLowerCase().includes('delay')).length +
      state.shipments.filter((s) => s.status === 'Delayed' && !s.transporeonTransportId).length;
    const onTimeCount = Math.max(
      0,
      dashTransports.length + state.shipments.filter((s) => !s.transporeonTransportId).length - delayedCount
    );
    const otdData = [
      { category: 'On-Time', count: onTimeCount },
      { category: 'Delayed', count: delayedCount },
    ];

    // 4. Vehicle Allocation Performance
    const allocPerf = [
      { state: 'Allocated', count: dashTransports.filter((t) => t.allocationStatus === 'Allocated').length },
      { state: 'Not Allocated', count: dashTransports.filter((t) => t.allocationStatus === 'Not Allocated').length },
      { state: 'Deallocated', count: dashTransports.filter((t) => t.allocationStatus === 'Deallocated').length },
    ];

    // 5. Volume by Destination
    const destMap = new Map<string, { destination: string; units: number; transports: number }>();
    dashTransports.forEach((t) => {
      const city = t.deliveryLocation.split(',')[0].trim();
      const cur = destMap.get(city) ?? { destination: city, units: 0, transports: 0 };
      cur.units += t.cargoQuantity;
      cur.transports += 1;
      destMap.set(city, cur);
    });
    const destVol = Array.from(destMap.values()).slice(0, 6);

    // 6. Performance Trend (Freight Cost & Sync Success)
    const trendData = dailyMovement.map((dm, idx) => ({
      date: dm.date,
      transports: dm.pickups + dm.deliveries,
      otdPct: delayedCount > 0 && idx === dailyMovement.length - 1 ? 86 : 96,
    }));

    return { statusDist, dailyMovement, otdData, allocPerf, destVol, trendData };
  }, [dashTransports, state.shipments]);

  const selectedVisTransport = useMemo(
    () => state.transporeonTransports.find((t) => t.transportId === visTransportId) || null,
    [state.transporeonTransports, visTransportId]
  );

  const runAction = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };

  const orderColumns: ColumnDef<TransporeonTransportOrder>[] = [
    {
      key: 'transportId',
      header: 'Transport ID',
      sortValue: (r) => r.transportId,
      render: (r) => (
        <button
          type="button"
          onClick={() => setDetailTransport(r)}
          className="text-left font-mono text-xs font-semibold text-[#0070F2] hover:underline"
        >
          <div>{r.transportId}</div>
          <div className="text-[11px] text-[#556B82] font-normal">{r.transportReference}</div>
        </button>
      ),
    },
    {
      key: 'parties',
      header: 'Shipper / Carrier',
      render: (r) => (
        <div className="text-xs">
          <div className="font-medium truncate max-w-[180px]">{r.carrier}</div>
          <div className="text-[11px] text-[#556B82] truncate max-w-[180px]">{r.shipper}</div>
        </div>
      ),
    },
    {
      key: 'route',
      header: 'Pickup → Delivery',
      render: (r) => (
        <div className="text-xs">
          <div className="font-medium">{r.pickupLocation}</div>
          <div className="text-[#556B82]">→ {r.deliveryLocation}</div>
        </div>
      ),
    },
    {
      key: 'dates',
      header: 'Schedule',
      render: (r) => (
        <div className="font-mono text-xs">
          <div>PU: {r.pickupDate}</div>
          <div className="text-[#556B82]">DL: {r.deliveryDate}</div>
        </div>
      ),
    },
    {
      key: 'cargo',
      header: 'Cargo / Weight / Vol',
      render: (r) => (
        <div className="text-xs">
          <div className="truncate max-w-[180px]">{r.materialDescription}</div>
          <div className="font-mono text-[11px] text-[#556B82]">
            {r.cargoQuantity} {r.cargoUnit} · {r.weightKg} kg · {r.volumeCbm} m³
          </div>
        </div>
      ),
    },
    {
      key: 'acceptance',
      header: 'NTO Status',
      render: (r) => <StatusLabel status={r.acceptanceStatus} />,
    },
    {
      key: 'sapLink',
      header: 'SAP Shipment',
      render: (r) =>
        r.linkedSapShipmentId ? (
          <span className="font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            {r.linkedSapShipmentId}
          </span>
        ) : (
          <span className="text-xs text-[#556B82]">Unlinked</span>
        ),
    },
    {
      key: 'actions',
      header: 'Inspect',
      align: 'right',
      render: (r) => (
        <button
          type="button"
          onClick={() => setDetailTransport(r)}
          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-[#D9E0E6] dark:border-slate-700 rounded hover:border-[#0070F2]"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Details</span>
        </button>
      ),
    },
  ];

  const apiLogColumns: ColumnDef<TransporeonApiLog>[] = [
    {
      key: 'requestId',
      header: 'Request ID',
      render: (l) => (
        <div className="font-mono text-xs">
          <div className="font-semibold text-[#0070F2]">{l.requestId}</div>
          <div className="text-[11px] text-[#556B82]">{l.sourceMode.toUpperCase()}</div>
        </div>
      ),
    },
    {
      key: 'endpoint',
      header: 'Endpoint & Method',
      render: (l) => (
        <div className="text-xs">
          <span className="font-mono font-semibold mr-1.5">{l.method}</span>
          <span className="font-mono">{l.endpoint}</span>
        </div>
      ),
    },
    {
      key: 'times',
      header: 'Request / Response Time',
      render: (l) => (
        <div className="font-mono text-[11px] text-[#556B82]">
          <div>Req: {l.requestTime.slice(11, 19)}Z</div>
          <div>Res: {l.responseTime.slice(11, 19)}Z</div>
        </div>
      ),
    },
    {
      key: 'http',
      header: 'HTTP Status',
      sortValue: (l) => l.httpStatusCode,
      render: (l) => (
        <span
          className={`font-mono text-xs font-semibold ${
            l.success ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'
          }`}
        >
          {l.httpStatusCode}
        </span>
      ),
    },
    {
      key: 'msg',
      header: 'Response Message',
      render: (l) => <span className="text-xs text-[#1D2D3E] dark:text-slate-200">{l.responseMessage}</span>,
    },
    {
      key: 'ref',
      header: 'Tx Ref',
      render: (l) => <span className="font-mono text-xs">{l.transactionRef || '—'}</span>,
    },
    {
      key: 'status',
      header: 'Result',
      render: (l) => <StatusLabel status={l.success ? 'Confirmed' : 'Rejected'} />,
    },
    {
      key: 'retry',
      header: 'Action',
      align: 'right',
      render: (l) =>
        !l.success && l.retryAction ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => runAction(() => retryTransporeonRequest(l.requestId))}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs bg-[#0070F2] text-white rounded hover:bg-[#0058C4] disabled:opacity-50"
          >
            <RotateCw className="w-3 h-3" />
            <span>Retry ({l.retriedCount})</span>
          </button>
        ) : (
          <span className="text-xs text-[#556B82]">—</span>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-semibold text-[#1D2D3E] dark:text-slate-100">
              Transporeon Platform Integration (Carrier &amp; Visibility RTV)
            </h1>
            <StatusLabel
              status={
                transporeonConfig?.demoMode
                  ? 'Demo Mode Active'
                  : transporeonConfig?.connectionStatus || 'Disconnected'
              }
            />
          </div>
          <p className="text-xs text-[#556B82] dark:text-slate-400 mt-0.5">
            Environment:{' '}
            <span className="font-mono font-semibold">
              {transporeonConfig?.environment === 'production' ? 'PRODUCTION' : 'TEST / ACCEPTANCE'}
            </span>{' '}
            · Carrier API: <span className="font-mono">{transporeonConfig?.carrierBaseUrl}</span> · Visibility API:{' '}
            <span className="font-mono">{transporeonConfig?.visibilityBaseUrl}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => runAction(() => syncTransporeon('ALL_TRANSPORTS'))}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#0070F2] text-white rounded hover:bg-[#0058C4] disabled:opacity-50"
          >
            {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            <span>Sync Transporeon Now</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('settings')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#D9E0E6] dark:border-slate-700 bg-white dark:bg-slate-900 rounded hover:border-[#0070F2]"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>API Settings</span>
          </button>
        </div>
      </div>

      {/* Explicit Demo Mode / Missing Credentials Notice Banner */}
      {transporeonConfig?.demoMode ? (
        <div className="p-3 rounded border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900 dark:text-amber-200">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>DEMO TESTING MODE ACTIVE:</strong> Pre-loaded Transporeon sandbox transports &amp; workflows are active so you can test every feature without credentials. Mock results are never reported as Live API responses.
            </span>
          </div>
          <button
            type="button"
            onClick={() => runAction(() => saveTransporeonConfig({ demoMode: false }))}
            className="px-2.5 py-1 bg-white dark:bg-slate-900 border border-amber-400 rounded text-xs font-medium"
          >
            Switch to Live API Mode
          </button>
        </div>
      ) : transporeonConfig && transporeonConfig.connectionStatus !== 'Connected' ? (
        <div className="p-3 rounded border border-sky-300 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/30 flex flex-wrap items-center justify-between gap-2 text-xs text-sky-900 dark:text-sky-200">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#0070F2] shrink-0" />
            <span>
              <strong>
                {transporeonConfig.carrierCredentialsConfigured
                  ? 'LIVE API MODE (NOT CONNECTED):'
                  : 'LIVE API MODE (NO CREDENTIALS CONFIGURED):'}
              </strong>{' '}
              {transporeonConfig.lastErrorDetail
                ? `Last error: ${transporeonConfig.lastErrorDetail}`
                : 'Click Test Connection in Integration Settings to verify live Transporeon credentials, or switch to Demo Sandbox Mode to test with sample transports.'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => runAction(() => saveTransporeonConfig({ demoMode: true }))}
            className="px-2.5 py-1 bg-[#0070F2] text-white rounded text-xs font-medium hover:bg-[#0058C4]"
          >
            Enable Demo Sandbox Mode
          </button>
        </div>
      ) : null}

      {/* Sub-navigation across all 11 Transporeon pages */}
      <SubTabBar
        tabs={[
          { id: 'dashboard', label: 'API Dashboard' },
          { id: 'orders', label: `Transport Orders (${state.transporeonTransports.length})` },
          { id: 'acceptance', label: `NTO Acceptance (${state.transporeonTransports.filter((t) => t.acceptanceStatus === 'Pending Offer').length})` },
          { id: 'assignment', label: 'Transport Assignment' },
          { id: 'allocation', label: 'Vehicle Allocation' },
          { id: 'visibility', label: 'Real-Time Visibility' },
          { id: 'sync-history', label: 'Sync Engine' },
          { id: 'logs', label: `API Logs (${state.transporeonApiLogs.length})` },
          { id: 'settings', label: 'Integration Settings' },
          { id: 'tests', label: 'Integration Tests' },
        ]}
        active={tab}
        onChange={(id) => setTab(id as TransporeonTab)}
      />

      {/* 1. API DASHBOARD */}
      {tab === 'dashboard' && (
        <div className="space-y-5">
          {/* Filters Bar */}
          <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-[#556B82]">Date Range:</span>
              <input
                type="date"
                value={dashDateFrom}
                onChange={(e) => setDashDateFrom(e.target.value)}
                className="px-2 py-1 border border-[#D9E0E6] dark:border-slate-700 rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
              />
              <span>to</span>
              <input
                type="date"
                value={dashDateTo}
                onChange={(e) => setDashDateTo(e.target.value)}
                className="px-2 py-1 border border-[#D9E0E6] dark:border-slate-700 rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
              />
              <select
                value={dashStatusFilter}
                onChange={(e) => setDashStatusFilter(e.target.value)}
                className="px-2.5 py-1 border border-[#D9E0E6] dark:border-slate-700 rounded bg-[#F5F6F7] dark:bg-slate-950"
              >
                <option value="ALL">All Transport Statuses</option>
                <option value="Pending Offer">Pending Acceptance</option>
                <option value="Accepted">Accepted</option>
                <option value="In Transit">In Transit</option>
                <option value="Delivered">Delivered</option>
              </select>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => runAction(() => fetchTransporeonTransports({ mode: 'ALL_TRANSPORTS' }))}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded hover:border-[#0070F2]"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh from Transporeon</span>
            </button>
          </div>

          {/* 8 TOP KPI CARDS */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <KPITile
              label="API Connection Status"
              value={transporeonConfig?.demoMode ? 'Demo Mode' : transporeonConfig?.connectionStatus || 'Disconnected'}
              subtext={transporeonConfig?.environment === 'production' ? 'Production Env' : 'Test / Acceptance Env'}
              tone={transporeonConfig?.connectionStatus === 'Connected' ? 'success' : 'warning'}
              onClick={() => setTab('settings')}
            />
            <KPITile
              label="Total Transports Retrieved"
              value={kpis.total}
              subtext={`Last sync: ${transporeonConfig?.lastSuccessfulSync ? transporeonConfig.lastSuccessfulSync.slice(0, 16).replace('T', ' ') : 'Never'}`}
              tone="primary"
              onClick={() => setTab('orders')}
            />
            <KPITile
              label="Pending Transport Acceptance"
              value={kpis.pending}
              subtext="Awaiting NTO Accept / Decline"
              tone={kpis.pending > 0 ? 'warning' : 'default'}
              onClick={() => setTab('acceptance')}
            />
            <KPITile
              label="Accepted Transports"
              value={kpis.accepted}
              subtext="Confirmed via POST /v1/nto/accept"
              tone="success"
            />
            <KPITile
              label="Assigned Transports"
              value={kpis.assigned}
              subtext="Mapped to SAP Shipments"
              tone="primary"
              onClick={() => setTab('assignment')}
            />
            <KPITile
              label="Vehicles Allocated"
              value={kpis.allocated}
              subtext="Linked via RTV Allocation API"
              onClick={() => setTab('allocation')}
            />
            <KPITile
              label="Shipments In Transit"
              value={kpis.inTransit}
              subtext="Active RTV GPS monitoring"
              tone="primary"
              onClick={() => setTab('visibility')}
            />
            <KPITile
              label="Delivered Shipments"
              value={kpis.delivered}
              subtext="Completed POD & closed"
              tone="success"
            />
          </div>

          {/* 6 ANALYTICS CHARTS */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-4">
              <h3 className="text-sm font-semibold mb-3">1. Transport Status Distribution</h3>
              <div className="h-60">
                {charts.statusDist.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-[#556B82]">
                    No Transporeon transport records retrieved yet. Fetch transports or enable Demo Mode in Settings.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={charts.statusDist} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={48} outerRadius={82} label>
                        {charts.statusDist.map((_, i) => (
                          <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-4">
              <h3 className="text-sm font-semibold mb-3">2. Daily Shipment Movement (Pickups vs. Deliveries)</h3>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.dailyMovement}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E9EE" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="pickups" name="Scheduled Pickups" fill="#0070F2" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="deliveries" name="Expected Deliveries" fill="#0E7C66" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-4">
              <h3 className="text-sm font-semibold mb-3">3. On-Time vs. Delayed Deliveries</h3>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.otdData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E9EE" />
                    <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" name="Shipments" fill="#0070F2" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-4">
              <h3 className="text-sm font-semibold mb-3">4. Vehicle Allocation Performance</h3>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.allocPerf}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E9EE" />
                    <XAxis dataKey="state" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" name="Transports" fill="#0E7C66" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-4">
              <h3 className="text-sm font-semibold mb-3">5. Transport Volume by Destination</h3>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.destVol}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E9EE" />
                    <XAxis dataKey="destination" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="units" name="Cargo Units" fill="#6366F1" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-4">
              <h3 className="text-sm font-semibold mb-3">6. Transportation Performance Trends (OTD %)</h3>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={charts.trendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E9EE" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis domain={[70, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Line type="monotone" dataKey="otdPct" name="On-Time Delivery %" stroke="#0070F2" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2 & 3. TRANSPORT ORDERS & TRANSPORT DETAILS */}
      {tab === 'orders' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-4 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold">Carrier Interface · GET /v1/transport</h2>
                <p className="text-[#556B82]">
                  Retrieve available and assigned transport orders from {transporeonConfig?.carrierBaseUrl}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    runAction(() =>
                      fetchTransporeonTransports({
                        mode: 'ALL_TRANSPORTS',
                        status: statusFilter === 'ALL' ? undefined : statusFilter,
                        pickup_date: pickupDateFilter || undefined,
                        delivery_date: deliveryDateFilter || undefined,
                        transport_id: searchId || undefined,
                      })
                    )
                  }
                  className="px-3 py-1.5 bg-[#0070F2] text-white rounded hover:bg-[#0058C4] font-medium disabled:opacity-50"
                >
                  Retrieve Available Transports
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runAction(() => fetchTransporeonTransports({ mode: 'ASSIGNED_TRANSPORTS' }))}
                  className="px-3 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded hover:border-[#0070F2] font-medium disabled:opacity-50"
                >
                  Retrieve Assigned Transports
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-2 border-t border-[#E5E9EE] dark:border-slate-800">
              <input
                value={searchId}
                onChange={(e) => setSearchId(e.target.value)}
                placeholder="Transport ID / Ref..."
                className="px-2.5 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
              />
              <input
                value={pickupFilter}
                onChange={(e) => setPickupFilter(e.target.value)}
                placeholder="Pickup Location..."
                className="px-2.5 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded bg-[#F5F6F7] dark:bg-slate-950"
              />
              <input
                value={deliveryFilter}
                onChange={(e) => setDeliveryFilter(e.target.value)}
                placeholder="Delivery Location..."
                className="px-2.5 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded bg-[#F5F6F7] dark:bg-slate-950"
              />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-2.5 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded bg-[#F5F6F7] dark:bg-slate-950"
              >
                <option value="ALL">All Statuses</option>
                <option value="Pending Offer">Pending Offer</option>
                <option value="Accepted">Accepted</option>
                <option value="Declined">Declined</option>
              </select>
              <input
                type="date"
                value={pickupDateFilter}
                onChange={(e) => setPickupDateFilter(e.target.value)}
                title="Pickup Date"
                className="px-2.5 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
              />
              <input
                type="date"
                value={deliveryDateFilter}
                onChange={(e) => setDeliveryDateFilter(e.target.value)}
                title="Delivery Date"
                className="px-2.5 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
              />
            </div>
          </div>

          <DataTable
            data={filteredTransports}
            columns={orderColumns}
            searchPlaceholder="Search synchronized Transporeon transports..."
            searchFilter={(r, q) =>
              r.transportId.toLowerCase().includes(q) ||
              r.pickupLocation.toLowerCase().includes(q) ||
              r.deliveryLocation.toLowerCase().includes(q) ||
              r.materialDescription.toLowerCase().includes(q)
            }
            emptyTitle="No Transporeon transport records synchronized yet. Configure credentials or enable Demo Testing Mode in Integration Settings."
          />
        </div>
      )}

      {/* 4. TRANSPORT ACCEPTANCE & REJECTION (NTO) */}
      {tab === 'acceptance' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <h2 className="text-sm font-semibold">No-Touch Order (NTO) Acceptance Workflow</h2>
              <p className="text-[#556B82]">
                Endpoints: <span className="font-mono">POST /v1/nto/accept</span> &amp;{' '}
                <span className="font-mono">POST /v1/nto/decline</span> · Duplicate submissions are blocked automatically.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-[#556B82]">Scheduler Email:</label>
              <input
                type="email"
                value={schedulerEmail}
                onChange={(e) => setSchedulerEmail(e.target.value)}
                className="px-2.5 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded bg-[#F5F6F7] dark:bg-slate-950 w-56"
              />
            </div>
          </div>

          {state.transporeonTransports.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-8 text-center text-sm text-[#556B82]">
              No transport offers loaded. Retrieve orders from the Transport Orders tab first.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {state.transporeonTransports.map((t) => (
                <div
                  key={t.transportId}
                  className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-mono text-xs font-semibold text-[#0070F2]">
                        {t.transportId} · {t.transportReference}
                      </div>
                      <div className="text-sm font-semibold mt-0.5">{t.materialDescription}</div>
                      <div className="text-xs text-[#556B82]">{t.shipper}</div>
                    </div>
                    <StatusLabel status={t.acceptanceStatus} />
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs bg-[#F5F6F7] dark:bg-slate-950 p-3 rounded border border-[#E5E9EE] dark:border-slate-800">
                    <div>
                      <div className="text-[#556B82]">Pickup</div>
                      <div className="font-medium">{t.pickupLocation}</div>
                      <div className="font-mono text-[11px]">{t.pickupDate}</div>
                    </div>
                    <div>
                      <div className="text-[#556B82]">Delivery</div>
                      <div className="font-medium">{t.deliveryLocation}</div>
                      <div className="font-mono text-[11px]">{t.deliveryDate}</div>
                    </div>
                    <div>
                      <div className="text-[#556B82]">Requirements</div>
                      <div>{t.vehicleRequirements}</div>
                    </div>
                    <div>
                      <div className="text-[#556B82]">Cargo / Freight</div>
                      <div className="font-mono">
                        {t.cargoQuantity} {t.cargoUnit} ({t.weightKg} kg) · {t.freightCost ? formatINR(t.freightCost) : t.freightInformation}
                      </div>
                    </div>
                  </div>

                  {t.apiResponseReference && (
                    <div className="text-[11px] text-[#556B82] font-mono">
                      API Ref: {t.apiResponseReference} · Recorded: {t.transactionTimestamp?.slice(0, 19).replace('T', ' ')}
                    </div>
                  )}
                  {t.rejectionReasonQualifier && (
                    <div className="text-xs text-red-700 dark:text-red-400">
                      Declined ({t.rejectionReasonQualifier}): {t.rejectionReasonComment}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setDetailTransport(t)}
                      className="px-2.5 py-1 text-xs border border-[#D9E0E6] dark:border-slate-700 rounded hover:border-[#0070F2]"
                    >
                      Open Details
                    </button>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busy || t.acceptanceStatus === 'Accepted'}
                        onClick={() => runAction(() => acceptTransporeonTransport(t.transportId, schedulerEmail))}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-emerald-600 text-white rounded hover:bg-emerald-700 disabled:opacity-40"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{t.acceptanceStatus === 'Accepted' ? 'Accepted' : 'Accept NTO'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy || t.acceptanceStatus === 'Declined'}
                        onClick={() => {
                          setDeclineTarget(t);
                          setDeclineComment('');
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-40"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>{t.acceptanceStatus === 'Declined' ? 'Declined' : 'Decline NTO'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 5. TRANSPORT ASSIGNMENT */}
      {tab === 'assignment' && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!assignTransportId || !assignSapShipmentId) return;
              runAction(() => assignSapShipmentToTransporeon(assignTransportId, assignSapShipmentId, assignLogisticsRef));
            }}
            className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-4 space-y-3 text-xs"
          >
            <h2 className="text-sm font-semibold">Link Transporeon Transport ID with Internal SAP Shipment ID</h2>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[#556B82] mb-1">Transporeon Transport</label>
                <select
                  value={assignTransportId}
                  onChange={(e) => setAssignTransportId(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
                >
                  <option value="">Select transport...</option>
                  {state.transporeonTransports.map((t) => (
                    <option key={t.transportId} value={t.transportId}>
                      {t.transportId} · {t.deliveryLocation}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">SAP Shipment ID</label>
                <select
                  value={assignSapShipmentId}
                  onChange={(e) => setAssignSapShipmentId(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
                >
                  {state.shipments.map((s) => (
                    <option key={s.shipmentId} value={s.shipmentId}>
                      {s.shipmentId} · {s.sourceLocation} → {s.destination}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">Internal Logistics Reference</label>
                <input
                  value={assignLogisticsRef}
                  onChange={(e) => setAssignLogisticsRef(e.target.value)}
                  placeholder="e.g. LOG-GIM-2026-01"
                  className="w-full px-2.5 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={!assignTransportId || !assignSapShipmentId}
                  className="w-full py-1.5 bg-[#0070F2] text-white font-medium rounded hover:bg-[#0058C4] disabled:opacity-40 inline-flex items-center justify-center gap-1.5"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span>Assign &amp; Link Shipment</span>
                </button>
              </div>
            </div>
          </form>

          <DataTable
            data={state.transporeonTransports}
            searchPlaceholder="Search Transporeon ID or SAP Shipment ID..."
            searchFilter={(r, q) =>
              r.transportId.toLowerCase().includes(q) ||
              (r.linkedSapShipmentId || '').toLowerCase().includes(q) ||
              r.carrier.toLowerCase().includes(q)
            }
            columns={[
              { key: 'tp', header: 'Transporeon ID', render: (r) => <span className="font-mono text-xs font-semibold text-[#0070F2]">{r.transportId}</span> },
              { key: 'sap', header: 'SAP Shipment ID', render: (r) => <span className="font-mono text-xs font-semibold">{r.linkedSapShipmentId || 'Unlinked'}</span> },
              { key: 'ref', header: 'Logistics Ref', render: (r) => <span className="font-mono text-xs">{r.internalLogisticsRef || '—'}</span> },
              { key: 'carrier', header: 'Transporter', render: (r) => <span className="text-xs">{r.carrier}</span> },
              { key: 'veh', header: 'Assigned Vehicle / Driver', render: (r) => <span className="text-xs font-mono">{r.allocatedVehicleNumber ? `${r.allocatedVehicleNumber} (${r.allocatedDriverName})` : 'Pending'}</span> },
              { key: 'lane', header: 'Pickup → Delivery', render: (r) => <span className="text-xs">{r.pickupLocation} → {r.deliveryLocation}</span> },
              { key: 'dates', header: 'Pickup / Exp Delivery', render: (r) => <span className="font-mono text-xs">{r.pickupDate} / {r.deliveryDate}</span> },
              { key: 'status', header: 'Assignment Status', render: (r) => <StatusLabel status={r.assignmentStatus} /> },
            ]}
          />
        </div>
      )}

      {/* 6. VEHICLE ALLOCATION (RTV) */}
      {tab === 'allocation' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-4 space-y-3 text-xs">
            <div>
              <h2 className="text-sm font-semibold">
                Visibility API · Vehicle Allocation &amp; Deallocation
              </h2>
              <p className="text-[#556B82]">
                Endpoints: <span className="font-mono">POST /v1/transports/{'{identifier_type}'}/{'{identifier_value}'}/allocation</span>,{' '}
                <span className="font-mono">POST .../deallocation</span>, and{' '}
                <span className="font-mono">DELETE .../allocation</span>
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <div>
                <label className="block text-[#556B82] mb-1">Transport</label>
                <select
                  value={allocTransportId}
                  onChange={(e) => {
                    setAllocTransportId(e.target.value);
                    setAllocIdValue(e.target.value);
                  }}
                  className="w-full px-2.5 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
                >
                  <option value="">Select transport...</option>
                  {state.transporeonTransports.map((t) => (
                    <option key={t.transportId} value={t.transportId}>
                      {t.transportId} ({t.allocationStatus})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">Identifier Type</label>
                <select
                  value={allocIdType}
                  onChange={(e) => setAllocIdType(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
                >
                  <option value="transport_id">transport_id</option>
                  <option value="transport_number">transport_number</option>
                  <option value="shipper_transport_number">shipper_transport_number</option>
                </select>
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">Identifier Value</label>
                <input
                  value={allocIdValue}
                  onChange={(e) => setAllocIdValue(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
                />
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">SAP Fleet Vehicle</label>
                <select
                  value={allocVehicleNum}
                  onChange={(e) => {
                    const v = state.vehicles.find((vh) => vh.vehicleNumber === e.target.value);
                    setAllocVehicleNum(e.target.value);
                    if (v) {
                      setAllocRegNum(v.registrationNumber);
                      setAllocDriverName(v.driverName);
                    }
                  }}
                  className="w-full px-2.5 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
                >
                  {state.vehicles.map((v) => (
                    <option key={v.vehicleNumber} value={v.vehicleNumber}>
                      {v.vehicleNumber} ({v.registrationNumber})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">Vehicle Reg No. (License Plate)</label>
                <input
                  value={allocRegNum}
                  onChange={(e) => setAllocRegNum(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
                />
              </div>
              <div>
                <label className="block text-[#556B82] mb-1">Deallocation Reason</label>
                <input
                  value={deallocReason}
                  onChange={(e) => setDeallocReason(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded bg-[#F5F6F7] dark:bg-slate-950"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                disabled={busy || !allocTransportId || !allocIdValue}
                onClick={() =>
                  runAction(() =>
                    allocateVehicleToTransporeon('allocate', {
                      identifier_type: allocIdType,
                      identifier_value: allocIdValue,
                      transport_id: allocTransportId,
                      vehicle_number: allocVehicleNum,
                      registration_number: allocRegNum,
                      driver_name: allocDriverName,
                    })
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#0070F2] text-white font-medium rounded hover:bg-[#0058C4] disabled:opacity-40"
              >
                <Truck className="w-3.5 h-3.5" />
                <span>Allocate Vehicle (POST)</span>
              </button>
              <button
                type="button"
                disabled={busy || !allocTransportId || !allocIdValue}
                onClick={() =>
                  runAction(() =>
                    allocateVehicleToTransporeon('deallocate', {
                      identifier_type: allocIdType,
                      identifier_value: allocIdValue,
                      transport_id: allocTransportId,
                      vehicle_number: allocVehicleNum,
                      registration_number: allocRegNum,
                      reason: deallocReason,
                    })
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 border border-amber-400 text-amber-700 dark:text-amber-300 rounded hover:bg-amber-50 dark:hover:bg-amber-950/30 disabled:opacity-40"
              >
                <Unlink className="w-3.5 h-3.5" />
                <span>Deallocate (POST)</span>
              </button>
              <button
                type="button"
                disabled={busy || !allocTransportId || !allocIdValue}
                onClick={() =>
                  runAction(() =>
                    allocateVehicleToTransporeon('clear', {
                      identifier_type: allocIdType,
                      identifier_value: allocIdValue,
                      transport_id: allocTransportId,
                      vehicle_number: allocVehicleNum,
                      registration_number: allocRegNum,
                    })
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 border border-red-300 text-red-700 dark:text-red-400 rounded hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-40"
              >
                <X className="w-3.5 h-3.5" />
                <span>Clear Allocation (DELETE)</span>
              </button>
            </div>
          </div>

          <DataTable
            data={state.transporeonAllocations}
            searchPlaceholder="Search vehicle allocation history..."
            searchFilter={(a, q) =>
              a.transportId.toLowerCase().includes(q) ||
              a.registrationNumber.toLowerCase().includes(q) ||
              a.vehicleNumber.toLowerCase().includes(q)
            }
            emptyTitle="No vehicle allocation operations executed yet."
            columns={[
              { key: 'ts', header: 'Timestamp', render: (a) => <span className="font-mono text-xs">{a.timestamp.slice(0, 19).replace('T', ' ')}</span> },
              { key: 'tp', header: 'Transport ID', render: (a) => <span className="font-mono text-xs font-semibold text-[#0070F2]">{a.transportId}</span> },
              { key: 'idv', header: 'API Identifier', render: (a) => <span className="font-mono text-xs">{a.identifierType}: {a.identifierValue}</span> },
              { key: 'veh', header: 'Vehicle / Reg No.', render: (a) => <span className="font-mono text-xs">{a.vehicleNumber} · {a.registrationNumber || '—'}</span> },
              { key: 'act', header: 'Operation', render: (a) => <StatusLabel status={a.action} /> },
              { key: 'st', header: 'API Status', render: (a) => <StatusLabel status={a.status === 'Success' ? 'Confirmed' : 'Rejected'} /> },
              { key: 'ref', header: 'API Ref / Notes', render: (a) => <span className="text-xs text-[#556B82]">{a.notes || a.apiResponseRef}</span> },
            ]}
          />
        </div>
      )}

      {/* 7. REAL-TIME SHIPMENT VISIBILITY */}
      {tab === 'visibility' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold">Live Shipment Visibility · POST /v1/transports/status</h2>
                <p className="text-xs text-[#556B82]">
                  Track 8-stage transport progression and publish verified vehicle GPS / milestone updates to Transporeon RTV.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={visTransportId}
                  onChange={(e) => setVisTransportId(e.target.value)}
                  className="px-3 py-1.5 text-xs border border-[#D9E0E6] dark:border-slate-700 rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
                >
                  <option value="">Select Transport...</option>
                  {state.transporeonTransports.map((t) => (
                    <option key={t.transportId} value={t.transportId}>
                      {t.transportId} · {t.deliveryLocation}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runAction(() => syncTransporeon('SHIPMENT_VISIBILITY'))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs border border-[#D9E0E6] dark:border-slate-700 rounded hover:border-[#0070F2]"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Sync Visibility</span>
                </button>
              </div>
            </div>

            {selectedVisTransport ? (
              <div className="space-y-4">
                {/* 8-Stage Visual Shipment Progress Tracker */}
                <div className="p-4 rounded bg-[#F5F6F7] dark:bg-slate-950 border border-[#E5E9EE] dark:border-slate-800">
                  <div className="text-xs font-semibold text-[#556B82] mb-3">
                    Visual Shipment Progress Tracker ({selectedVisTransport.milestoneStage})
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
                    {MILESTONE_STEPS.map((step, idx) => {
                      const currentIdx = MILESTONE_STEPS.indexOf(selectedVisTransport.milestoneStage);
                      const reached = idx <= currentIdx;
                      const current = idx === currentIdx;
                      return (
                        <div
                          key={step}
                          className={`p-2 rounded border text-center text-[11px] ${
                            current
                              ? 'border-[#0070F2] bg-[#EBF5FF] dark:bg-sky-950/60 text-[#0070F2] dark:text-sky-300 font-semibold'
                              : reached
                                ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400'
                                : 'border-[#D9E0E6] dark:border-slate-800 bg-white dark:bg-slate-900 text-[#556B82]'
                          }`}
                        >
                          <div className="font-mono text-[10px] opacity-75">0{idx + 1}</div>
                          <div className="mt-0.5 leading-tight">{step}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Live Tracking Telemetry Cards */}
                {!selectedVisTransport.lastTrackingUpdate && !selectedVisTransport.currentLocation ? (
                  <div className="p-4 rounded border border-amber-200 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/30 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2">
                    <MapPin className="w-4 h-4 shrink-0" />
                    <span>Live tracking data unavailable – awaiting Transporeon update.</span>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="p-3 rounded border border-[#E5E9EE] dark:border-slate-800">
                      <div className="text-[#556B82]">Shipment / Transport ID</div>
                      <div className="font-mono font-semibold mt-0.5">
                        {selectedVisTransport.linkedSapShipmentId || 'Unlinked'} / {selectedVisTransport.transportId}
                      </div>
                    </div>
                    <div className="p-3 rounded border border-[#E5E9EE] dark:border-slate-800">
                      <div className="text-[#556B82]">Vehicle Number</div>
                      <div className="font-mono font-semibold mt-0.5">
                        {selectedVisTransport.allocatedVehicleNumber || 'Unassigned'} ({selectedVisTransport.allocatedRegistrationNumber || '—'})
                      </div>
                    </div>
                    <div className="p-3 rounded border border-[#E5E9EE] dark:border-slate-800">
                      <div className="text-[#556B82]">Current Location &amp; GPS</div>
                      <div className="font-medium mt-0.5">{selectedVisTransport.currentLocation || 'Awaiting update'}</div>
                      <div className="font-mono text-[11px] text-[#556B82]">
                        {selectedVisTransport.latitude !== undefined && selectedVisTransport.longitude !== undefined
                          ? `${selectedVisTransport.latitude}, ${selectedVisTransport.longitude}`
                          : 'No GPS coordinates'}
                      </div>
                    </div>
                    <div className="p-3 rounded border border-[#E5E9EE] dark:border-slate-800">
                      <div className="text-[#556B82]">ETA &amp; Last Update</div>
                      <div className="font-mono font-semibold mt-0.5">{selectedVisTransport.eta || selectedVisTransport.deliveryDate}</div>
                      <div className="font-mono text-[11px] text-[#556B82]">
                        {selectedVisTransport.lastTrackingUpdate?.slice(0, 19).replace('T', ' ') || '—'}
                      </div>
                    </div>
                  </div>
                )}

                {/* Send Status Update Form */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    runAction(() =>
                      sendTransporeonStatusUpdate({
                        identifier_type: 'transport_id',
                        identifier_value: selectedVisTransport.transportId,
                        transport_id: selectedVisTransport.transportId,
                        vehicle_number: selectedVisTransport.allocatedVehicleNumber || 'TRK-MH12-01',
                        license_plate: selectedVisTransport.allocatedRegistrationNumber || 'MH-12-PQ-4410',
                        latitude: visLat ? Number(visLat) : undefined,
                        longitude: visLng ? Number(visLng) : undefined,
                        current_location: visLocation,
                        eta: visEta,
                        milestone: visMilestone,
                        delivery_status: visStatus,
                      })
                    );
                  }}
                  className="p-4 rounded border border-[#D9E0E6] dark:border-slate-800 space-y-3 text-xs"
                >
                  <div className="font-semibold text-sm">Publish Tracking Update (POST /v1/transports/status)</div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                    <div className="sm:col-span-2">
                      <label className="block text-[#556B82] mb-1">Current Location *</label>
                      <input
                        required
                        value={visLocation}
                        onChange={(e) => setVisLocation(e.target.value)}
                        placeholder="e.g. Bharuch NH-48 Toll Plaza, GJ"
                        className="w-full px-2.5 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded bg-[#F5F6F7] dark:bg-slate-950"
                      />
                    </div>
                    <div>
                      <label className="block text-[#556B82] mb-1">Latitude (Optional)</label>
                      <input
                        type="number"
                        step="any"
                        value={visLat}
                        onChange={(e) => setVisLat(e.target.value)}
                        placeholder="21.7051"
                        className="w-full px-2.5 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[#556B82] mb-1">Longitude (Optional)</label>
                      <input
                        type="number"
                        step="any"
                        value={visLng}
                        onChange={(e) => setVisLng(e.target.value)}
                        placeholder="72.9959"
                        className="w-full px-2.5 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[#556B82] mb-1">Transport Milestone</label>
                      <select
                        value={visMilestone}
                        onChange={(e) => setVisMilestone(e.target.value as TransporeonMilestoneStage)}
                        className="w-full px-2.5 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded bg-[#F5F6F7] dark:bg-slate-950"
                      >
                        {MILESTONE_STEPS.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[#556B82] mb-1">Delivery Status</label>
                      <input
                        value={visStatus}
                        onChange={(e) => setVisStatus(e.target.value)}
                        className="w-full px-2.5 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[#556B82]">ETA:</span>
                      <input
                        value={visEta}
                        onChange={(e) => setVisEta(e.target.value)}
                        className="px-2.5 py-1 border border-[#D9E0E6] dark:border-slate-700 rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          runAction(() =>
                            simulateWebhookPush({
                              transport_id: selectedVisTransport.transportId,
                              current_location: visLocation || 'Webhook Hub Checkpoint',
                              milestone: visMilestone,
                              transport_status: visStatus,
                              ...(visLat && visLng ? { latitude: Number(visLat), longitude: Number(visLng) } : {}),
                            })
                          )
                        }
                        className="px-3 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded hover:border-[#0070F2]"
                      >
                        Test Webhook Push
                      </button>
                      <button
                        type="submit"
                        disabled={busy || !visLocation}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#0070F2] text-white font-medium rounded hover:bg-[#0058C4] disabled:opacity-40"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Send RTV Status</span>
                      </button>
                    </div>
                  </div>
                </form>

                {/* Tracking History Table */}
                {selectedVisTransport.trackingHistory.length > 0 && (
                  <div className="border border-[#E5E9EE] dark:border-slate-800 rounded overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#F5F6F7] dark:bg-slate-950 border-b border-[#E5E9EE] dark:border-slate-800">
                        <tr>
                          <th className="px-3 py-2">Timestamp</th>
                          <th className="px-3 py-2">Location</th>
                          <th className="px-3 py-2">Milestone</th>
                          <th className="px-3 py-2">Status</th>
                          <th className="px-3 py-2">Source</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5E9EE] dark:divide-slate-800">
                        {selectedVisTransport.trackingHistory.map((h, i) => (
                          <tr key={i}>
                            <td className="px-3 py-2 font-mono">{h.timestamp.slice(0, 19).replace('T', ' ')}</td>
                            <td className="px-3 py-2">{h.location}</td>
                            <td className="px-3 py-2">{h.milestone || '—'}</td>
                            <td className="px-3 py-2"><StatusLabel status={h.status} /></td>
                            <td className="px-3 py-2 font-mono">{h.source}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-6 text-center text-xs text-[#556B82]">
                Live tracking data unavailable – awaiting Transporeon update.
              </div>
            )}
          </div>
        </div>
      )}

      {/* 8. SYNCHRONIZATION ENGINE & HISTORY */}
      {tab === 'sync-history' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-4 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold">API Synchronization Engine &amp; Push Webhook</h2>
                <p className="text-[#556B82]">
                  Webhook Push URL: <span className="font-mono text-[#0070F2]">{transporeonConfig?.webhookEndpointUrl}</span>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[#556B82]">Auto-Sync Schedule:</span>
                <select
                  value={cfgAutoSyncSec}
                  onChange={(e) => {
                    const sec = Number(e.target.value);
                    setCfgAutoSyncSec(sec);
                    saveTransporeonConfig({ autoSyncIntervalSec: sec });
                  }}
                  className="px-2.5 py-1 border border-[#D9E0E6] dark:border-slate-700 rounded bg-[#F5F6F7] dark:bg-slate-950"
                >
                  <option value={0}>Manual Only</option>
                  <option value={30}>Every 30 seconds</option>
                  <option value={60}>Every 60 seconds</option>
                  <option value={300}>Every 5 minutes</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E5E9EE] dark:border-slate-800">
              <button
                type="button"
                disabled={busy}
                onClick={() => runAction(() => syncTransporeon('ALL_TRANSPORTS'))}
                className="px-3 py-1.5 bg-[#0070F2] text-white rounded hover:bg-[#0058C4] font-medium disabled:opacity-40"
              >
                1. Synchronize All Transports
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => runAction(() => syncTransporeon('ASSIGNED_TRANSPORTS'))}
                className="px-3 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded hover:border-[#0070F2]"
              >
                2. Synchronize Assigned Transports
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => runAction(() => syncTransporeon('SHIPMENT_VISIBILITY'))}
                className="px-3 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded hover:border-[#0070F2]"
              >
                3. Synchronize Shipment Visibility
              </button>
              <div className="flex items-center gap-1.5">
                <select
                  value={syncTransportId}
                  onChange={(e) => setSyncTransportId(e.target.value)}
                  className="px-2 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
                >
                  <option value="">Select Transport...</option>
                  {state.transporeonTransports.map((t) => (
                    <option key={t.transportId} value={t.transportId}>{t.transportId}</option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={busy || !syncTransportId}
                  onClick={() => runAction(() => syncTransporeon('SELECTED_TRANSPORT', syncTransportId))}
                  className="px-3 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded hover:border-[#0070F2] disabled:opacity-40"
                >
                  4. Sync Selected
                </button>
              </div>
            </div>
          </div>

          <DataTable
            data={state.transporeonSyncHistory}
            searchPlaceholder="Search sync ID or endpoint..."
            searchFilter={(s, q) =>
              s.syncId.toLowerCase().includes(q) || s.endpoint.toLowerCase().includes(q) || s.mode.toLowerCase().includes(q)
            }
            emptyTitle="No synchronization runs recorded yet."
            columns={[
              { key: 'id', header: 'Sync ID', render: (s) => <span className="font-mono text-xs font-semibold text-[#0070F2]">{s.syncId}</span> },
              { key: 'mode', header: 'Sync Mode', render: (s) => <span className="font-mono text-xs">{s.mode}</span> },
              { key: 'ep', header: 'Endpoint', render: (s) => <span className="font-mono text-xs">{s.endpoint}</span> },
              { key: 'ts', header: 'Req / Res Timestamp', render: (s) => <span className="font-mono text-[11px]">{s.requestTimestamp.slice(11, 19)}Z → {s.responseTimestamp.slice(11, 19)}Z</span> },
              { key: 'http', header: 'HTTP', render: (s) => <span className="font-mono text-xs">{s.httpStatusCode}</span> },
              { key: 'counts', header: 'Recd / Upd / Fail', align: 'right', render: (s) => <span className="font-mono text-xs">{s.recordsReceived} / {s.recordsUpdated} / {s.recordsFailed}</span> },
              { key: 'st', header: 'Status', render: (s) => <StatusLabel status={s.status === 'Success' ? 'Confirmed' : s.status === 'Partial' ? 'Partial' : 'Rejected'} /> },
              { key: 'err', header: 'Error Description', render: (s) => <span className="text-xs text-red-600 dark:text-red-400">{s.errorDescription || '—'}</span> },
            ]}
          />
        </div>
      )}

      {/* 9. API LOGS & ERROR MANAGEMENT */}
      {tab === 'logs' && (
        <DataTable
          data={state.transporeonApiLogs}
          columns={apiLogColumns}
          searchPlaceholder="Search API Request ID, endpoint, HTTP code, or error..."
          searchFilter={(l, q) =>
            l.requestId.toLowerCase().includes(q) ||
            l.endpoint.toLowerCase().includes(q) ||
            String(l.httpStatusCode).includes(q) ||
            l.responseMessage.toLowerCase().includes(q)
          }
          emptyTitle="No Transporeon API requests executed yet."
        />
      )}

      {/* 10. INTEGRATION SETTINGS / API CONFIGURATION */}
      {tab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runAction(async () => {
                const ok = await saveTransporeonConfig({
                  environment: cfgEnv,
                  carrierAuthMethod: cfgCarrierAuth,
                  visibilityAuthMethod: cfgRtvAuth,
                  oauthTokenUrl: cfgOAuthUrl,
                  carrierClientId: cfgCarrierClientId,
                  carrierClientSecret: cfgCarrierClientSecret,
                  carrierUsername: cfgCarrierUsername,
                  carrierPassword: cfgCarrierPassword,
                  rtvClientId: cfgRtvClientId,
                  rtvClientSecret: cfgRtvClientSecret,
                  webhookSecret: cfgWebhookSecret,
                  autoSyncIntervalSec: cfgAutoSyncSec,
                  demoMode: cfgDemoMode,
                });
                if (ok) {
                  setCfgCarrierClientSecret('');
                  setCfgCarrierPassword('');
                  setCfgRtvClientSecret('');
                  setCfgWebhookSecret('');
                }
              });
            }}
            className="lg:col-span-8 bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#E5E9EE] dark:border-slate-800 pb-3">
              <div>
                <h2 className="text-sm font-semibold">Transporeon API Configuration (Server-Side Credential Vault)</h2>
                <p className="text-[#556B82]">
                  Secrets and OAuth 2.0 Bearer tokens stay strictly on the Express backend and are never saved in browser storage.
                </p>
              </div>
              <ShieldCheck className="w-5 h-5 text-[#0070F2]" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[#556B82] mb-1">API Environment</label>
                <select
                  value={cfgEnv}
                  onChange={(e) => {
                    const next = e.target.value as TransporeonEnvironment;
                    setCfgEnv(next);
                    setCfgOAuthUrl(
                      next === 'production'
                        ? 'https://login.transporeon.com/oauth2/token'
                        : 'https://login.test.transporeon.com/oauth2/token'
                    );
                  }}
                  className="w-full px-2.5 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded bg-[#F5F6F7] dark:bg-slate-950 font-medium"
                >
                  <option value="test">A. Test / Acceptance Environment</option>
                  <option value="production">B. Production Environment</option>
                </select>
              </div>

              <div>
                <label className="block text-[#556B82] mb-1">OAuth 2.0 Token URL</label>
                <input
                  value={cfgOAuthUrl}
                  onChange={(e) => setCfgOAuthUrl(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
                />
              </div>

              <div>
                <label className="block text-[#556B82] mb-1">Carrier Interface Base URL</label>
                <input
                  readOnly
                  value={
                    cfgEnv === 'production'
                      ? 'https://xch.transporeon.com/carrier_interface/openapi'
                      : 'https://xch.test.transporeon.com/carrier_interface/openapi'
                  }
                  className="w-full px-2.5 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded bg-slate-100 dark:bg-slate-950/60 font-mono text-[#556B82]"
                />
              </div>

              <div>
                <label className="block text-[#556B82] mb-1">Visibility (RTV) Base URL</label>
                <input
                  readOnly
                  value={
                    cfgEnv === 'production'
                      ? 'https://api.transporeon.com/rtv'
                      : 'https://api.test.transporeon.com/rtv'
                  }
                  className="w-full px-2.5 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded bg-slate-100 dark:bg-slate-950/60 font-mono text-[#556B82]"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-[#E5E9EE] dark:border-slate-800 space-y-3">
              <div className="font-semibold">Carrier Interface Authentication</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[#556B82] mb-1">Authentication Method</label>
                  <select
                    value={cfgCarrierAuth}
                    onChange={(e) => setCfgCarrierAuth(e.target.value as TransporeonAuthMethod)}
                    className="w-full px-2.5 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded bg-[#F5F6F7] dark:bg-slate-950"
                  >
                    <option value="oauth2_client_credentials">OAuth 2.0 Client Credentials</option>
                    <option value="http_basic">HTTP Basic Authentication</option>
                  </select>
                </div>

                {cfgCarrierAuth === 'oauth2_client_credentials' ? (
                  <>
                    <div>
                      <label className="block text-[#556B82] mb-1">
                        Client ID {transporeonConfig?.carrierClientIdMasked ? `(${transporeonConfig.carrierClientIdMasked})` : ''}
                      </label>
                      <input
                        value={cfgCarrierClientId}
                        onChange={(e) => setCfgCarrierClientId(e.target.value)}
                        placeholder={transporeonConfig?.carrierCredentialsConfigured ? 'Configured on backend (leave blank to keep)' : 'Enter Client ID'}
                        className="w-full px-2.5 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[#556B82] mb-1">Client Secret (Write-Only)</label>
                      <input
                        type="password"
                        value={cfgCarrierClientSecret}
                        onChange={(e) => setCfgCarrierClientSecret(e.target.value)}
                        placeholder={transporeonConfig?.carrierCredentialsConfigured ? '•••••••• (Saved securely)' : 'Enter Client Secret'}
                        className="w-full px-2.5 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label className="block text-[#556B82] mb-1">Carrier API Username</label>
                      <input
                        value={cfgCarrierUsername}
                        onChange={(e) => setCfgCarrierUsername(e.target.value)}
                        placeholder={transporeonConfig?.carrierCredentialsConfigured ? 'Configured on backend' : 'Interface username'}
                        className="w-full px-2.5 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[#556B82] mb-1">Carrier API Password (Write-Only)</label>
                      <input
                        type="password"
                        value={cfgCarrierPassword}
                        onChange={(e) => setCfgCarrierPassword(e.target.value)}
                        placeholder={transporeonConfig?.carrierCredentialsConfigured ? '•••••••• (Saved securely)' : 'Enter password'}
                        className="w-full px-2.5 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
                      />
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="pt-2 border-t border-[#E5E9EE] dark:border-slate-800 space-y-3">
              <div className="font-semibold">Visibility API (RTV) Authentication (OAuth 2.0 Client Credentials)</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[#556B82] mb-1">RTV Auth Method</label>
                  <select
                    value={cfgRtvAuth}
                    onChange={(e) => setCfgRtvAuth(e.target.value as TransporeonAuthMethod)}
                    className="w-full px-2.5 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded bg-[#F5F6F7] dark:bg-slate-950"
                  >
                    <option value="oauth2_client_credentials">OAuth 2.0 Client Credentials</option>
                    <option value="http_basic">HTTP Basic Authentication</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[#556B82] mb-1">
                    RTV Client ID {transporeonConfig?.rtvClientIdMasked ? `(${transporeonConfig.rtvClientIdMasked})` : ''}
                  </label>
                  <input
                    value={cfgRtvClientId}
                    onChange={(e) => setCfgRtvClientId(e.target.value)}
                    placeholder="Optional if same as Carrier"
                    className="w-full px-2.5 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[#556B82] mb-1">RTV Client Secret (Write-Only)</label>
                  <input
                    type="password"
                    value={cfgRtvClientSecret}
                    onChange={(e) => setCfgRtvClientSecret(e.target.value)}
                    placeholder="Optional if same as Carrier"
                    className="w-full px-2.5 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-[#E5E9EE] dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfgDemoMode}
                  onChange={(e) => setCfgDemoMode(e.target.checked)}
                />
                <span className="font-medium">
                  Enable Separate Demo Testing Mode (simulated Transporeon sandbox data when credentials are unavailable)
                </span>
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runAction(() => testTransporeonConnection())}
                  className="px-3.5 py-1.5 border border-[#0070F2] text-[#0070F2] font-medium rounded hover:bg-[#EBF5FF] dark:hover:bg-sky-950/40 disabled:opacity-40"
                >
                  Test Connection
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-1.5 bg-[#0070F2] text-white font-medium rounded hover:bg-[#0058C4] disabled:opacity-40"
                >
                  Save Configuration
                </button>
              </div>
            </div>
          </form>

          {/* Right Side: Live Token & Connection Diagnostics */}
          <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-5 space-y-3 text-xs">
            <h3 className="text-sm font-semibold border-b border-[#E5E9EE] dark:border-slate-800 pb-2">
              Token &amp; Connection Diagnostics
            </h3>
            <div className="space-y-2.5">
              <div className="flex justify-between items-center">
                <span className="text-[#556B82]">API Connection Status</span>
                <StatusLabel status={transporeonConfig?.connectionStatus || 'Disconnected'} />
              </div>
              <div className="flex justify-between">
                <span className="text-[#556B82]">Carrier Credentials</span>
                <span className="font-medium">{transporeonConfig?.carrierCredentialsConfigured ? 'Configured (Backend)' : 'Missing'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#556B82]">RTV Credentials</span>
                <span className="font-medium">{transporeonConfig?.rtvCredentialsConfigured ? 'Configured (Backend)' : 'Missing'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#556B82]">Access Token Status</span>
                <span className="font-mono font-semibold">{transporeonConfig?.accessTokenStatus || 'Not Acquired'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#556B82]">Access Token (Masked)</span>
                <span className="font-mono">{transporeonConfig?.tokenMaskedPreview || 'Not acquired'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#556B82]">Token Expiry</span>
                <span className="font-mono">{transporeonConfig?.tokenExpiry ? transporeonConfig.tokenExpiry.slice(0, 19).replace('T', ' ') : '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#556B82]">Last Successful Sync</span>
                <span className="font-mono">{transporeonConfig?.lastSuccessfulSync ? transporeonConfig.lastSuccessfulSync.slice(0, 19).replace('T', ' ') : '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#556B82]">Last Failed Request</span>
                <span className="font-mono text-red-600">{transporeonConfig?.lastFailedRequest ? transporeonConfig.lastFailedRequest.slice(0, 19).replace('T', ' ') : 'None'}</span>
              </div>
            </div>

            {transporeonConfig?.lastErrorDetail && (
              <div className="p-2.5 rounded border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300">
                <div className="font-semibold mb-0.5">Last Authentication / API Error</div>
                <div>{transporeonConfig.lastErrorDetail}</div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 11. INTEGRATION TEST SUITE (SECTION 15) */}
      {tab === 'tests' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <h2 className="text-sm font-semibold">Transporeon 5-Case Integration Test Suite</h2>
              <p className="text-[#556B82]">
                Live API Tests execute directly against Transporeon endpoints. Demo Mock Tests are strictly labeled and never reported as Live API passes.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => runAction(() => runTransporeonTests('live'))}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#0070F2] text-white font-medium rounded hover:bg-[#0058C4] disabled:opacity-40"
              >
                <FlaskConical className="w-3.5 h-3.5" />
                <span>Run Live API Tests (1–5)</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => runAction(() => runTransporeonTests('demo'))}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 border border-amber-400 text-amber-700 dark:text-amber-300 font-medium rounded hover:bg-amber-50 dark:hover:bg-amber-950/30 disabled:opacity-40"
              >
                <Activity className="w-3.5 h-3.5" />
                <span>Run Separate Demo Mock Tests</span>
              </button>
            </div>
          </div>

          <DataTable
            data={state.transporeonTestResults}
            searchPlaceholder="Filter test cases..."
            searchFilter={(r, q) => r.testId.toLowerCase().includes(q) || r.name.toLowerCase().includes(q)}
            emptyTitle="Click 'Run Live API Tests' or 'Run Separate Demo Mock Tests' to execute TEST-1 through TEST-5."
            columns={[
              { key: 'id', header: 'Test ID', render: (r) => <span className="font-mono text-xs font-semibold text-[#0070F2]">{r.testId}</span> },
              { key: 'name', header: 'Test Case', render: (r) => <span className="text-xs font-medium">{r.name}</span> },
              { key: 'mode', header: 'Execution Mode', render: (r) => <StatusLabel status={r.mode} /> },
              { key: 'ep', header: 'API Endpoint', render: (r) => <span className="font-mono text-xs">{r.endpoint}</span> },
              { key: 'inp', header: 'Input Parameters', render: (r) => <span className="font-mono text-[11px] text-[#556B82]">{r.inputParameters}</span> },
              { key: 'exp', header: 'Expected Result', render: (r) => <span className="text-xs">{r.expectedResult}</span> },
              { key: 'act', header: 'Actual Result', render: (r) => <span className="text-xs">{r.actualResult}</span> },
              { key: 'http', header: 'HTTP', render: (r) => <span className="font-mono text-xs">{r.httpStatusCode}</span> },
              { key: 'status', header: 'Pass / Fail', render: (r) => <StatusLabel status={r.status === 'Pass' ? 'Confirmed' : 'Rejected'} /> },
            ]}
          />
        </div>
      )}

      {/* TRANSPORT DETAILS MODAL */}
      {detailTransport && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-5 space-y-4 max-h-[90vh] overflow-y-auto text-xs">
            <div className="flex items-center justify-between border-b border-[#E5E9EE] dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-semibold">
                  Transport Details · {detailTransport.transportId}
                </h3>
                <p className="text-[#556B82]">
                  Ref: {detailTransport.transportReference} · Mode: {detailTransport.sourceMode.toUpperCase()}
                </p>
              </div>
              <button type="button" onClick={() => setDetailTransport(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 bg-[#F5F6F7] dark:bg-slate-950 p-3 rounded border border-[#E5E9EE] dark:border-slate-800">
              <div><span className="text-[#556B82]">Shipper:</span> <div className="font-medium">{detailTransport.shipper}</div></div>
              <div><span className="text-[#556B82]">Carrier:</span> <div className="font-medium">{detailTransport.carrier}</div></div>
              <div><span className="text-[#556B82]">Pickup Location:</span> <div className="font-medium">{detailTransport.pickupLocation} ({detailTransport.pickupDate})</div></div>
              <div><span className="text-[#556B82]">Delivery Location:</span> <div className="font-medium">{detailTransport.deliveryLocation} ({detailTransport.deliveryDate})</div></div>
              <div><span className="text-[#556B82]">Material / Cargo:</span> <div className="font-medium">{detailTransport.materialDescription}</div></div>
              <div><span className="text-[#556B82]">Qty / Weight / Vol:</span> <div className="font-mono">{detailTransport.cargoQuantity} {detailTransport.cargoUnit} · {detailTransport.weightKg} kg · {detailTransport.volumeCbm} m³</div></div>
              <div><span className="text-[#556B82]">Transport Mode:</span> <div>{detailTransport.transportMode}</div></div>
              <div><span className="text-[#556B82]">Vehicle Requirements:</span> <div>{detailTransport.vehicleRequirements}</div></div>
              <div><span className="text-[#556B82]">Freight Information:</span> <div>{detailTransport.freightInformation}</div></div>
              <div><span className="text-[#556B82]">SAP Shipment Link:</span> <div className="font-mono font-semibold">{detailTransport.linkedSapShipmentId || 'Unlinked'}</div></div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[#E5E9EE] dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setVisTransportId(detailTransport.transportId);
                  setTab('visibility');
                  setDetailTransport(null);
                }}
                className="px-3 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded hover:border-[#0070F2]"
              >
                View Live Visibility
              </button>
              <button
                type="button"
                onClick={() => {
                  setAllocTransportId(detailTransport.transportId);
                  setAllocIdValue(detailTransport.transportId);
                  setTab('allocation');
                  setDetailTransport(null);
                }}
                className="px-3 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded hover:border-[#0070F2]"
              >
                Allocate Vehicle
              </button>
              {detailTransport.acceptanceStatus === 'Pending Offer' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    runAction(() => acceptTransporeonTransport(detailTransport.transportId, schedulerEmail));
                    setDetailTransport(null);
                  }}
                  className="px-3 py-1.5 bg-emerald-600 text-white rounded hover:bg-emerald-700 inline-flex items-center gap-1"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Accept Transport</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* DECLINE NTO MODAL */}
      {declineTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runAction(async () => {
                const ok = await declineTransporeonTransport(
                  declineTarget.transportId,
                  declineQualifier,
                  declineComment,
                  schedulerEmail
                );
                if (ok) setDeclineTarget(null);
              });
            }}
            className="w-full max-w-md bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-5 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#E5E9EE] dark:border-slate-800 pb-2">
              <h3 className="text-sm font-semibold">Decline Transport {declineTarget.transportId}</h3>
              <button type="button" onClick={() => setDeclineTarget(null)}><X className="w-4 h-4" /></button>
            </div>
            <div>
              <label className="block text-[#556B82] mb-1">Official Transporeon Reason Qualifier</label>
              <select
                value={declineQualifier}
                onChange={(e) => setDeclineQualifier(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded bg-[#F5F6F7] dark:bg-slate-950 font-mono"
              >
                {DECLINE_QUALIFIERS.map((q) => (
                  <option key={q.code} value={q.code}>
                    {q.code} — {q.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[#556B82] mb-1">Rejection Comment</label>
              <textarea
                rows={3}
                required
                value={declineComment}
                onChange={(e) => setDeclineComment(e.target.value)}
                placeholder="Provide operational reason for declining this NTO..."
                className="w-full px-2.5 py-1.5 border border-[#D9E0E6] dark:border-slate-700 rounded bg-[#F5F6F7] dark:bg-slate-950"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setDeclineTarget(null)} className="px-3 py-1.5 border rounded">Cancel</button>
              <button type="submit" disabled={busy} className="px-3.5 py-1.5 bg-red-600 text-white rounded hover:bg-red-700">
                Confirm Decline (POST /v1/nto/decline)
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
