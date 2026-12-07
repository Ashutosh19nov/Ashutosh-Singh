import React, { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  Bot,
  Box,
  Building2,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Database,
  Factory,
  FileSpreadsheet,
  Globe,
  HelpCircle,
  Home,
  Landmark,
  Layers,
  Lock,
  LogOut,
  Menu,
  Moon,
  Package,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Sun,
  TrendingUp,
  Truck,
  UserCheck,
  Users,
  Warehouse,
  X,
} from 'lucide-react';
import { useERP } from '../context/ERPContext';
import { ALL_MODULES, ROLE_DEFINITIONS, TCODE_REGISTRY } from '../data/tcodeRegistry';
import { ModuleId } from '../types/erp';
import { AIAssistantDrawer } from './AIAssistantDrawer';

const MODULE_ICONS: Record<ModuleId, React.ComponentType<{ className?: string }>> = {
  home: Home,
  'master-data': Database,
  procurement: ShoppingCart,
  inventory: Package,
  warehouse: Warehouse,
  transportation: Truck,
  transporeon: Globe,
  sales: Box,
  production: Factory,
  'demand-planning': TrendingUp,
  'supply-planning': Layers,
  'supplier-management': Users,
  quality: ClipboardCheck,
  returns: RotateCcw,
  'logistics-execution': Activity,
  analytics: BarChart3,
  finance: Landmark,
  reports: FileSpreadsheet,
  admin: ShieldCheck,
};

const TMS_SUB_ITEMS: { subTab: string; label: string }[] = [
  { subTab: 'shipments', label: 'Shipment Management' },
  { subTab: 'freight', label: 'Freight Management' },
  { subTab: 'vehicles', label: 'Vehicle Management' },
  { subTab: 'carriers', label: 'Carrier Management' },
  { subTab: 'routes', label: 'Route Planning' },
  { subTab: 'tracking', label: 'Shipment Tracking' },
  { subTab: 'analytics', label: 'Transportation Analytics' },
];

const TRANSPOREON_SUB_ITEMS: { subTab: string; label: string }[] = [
  { subTab: 'dashboard', label: 'API Dashboard' },
  { subTab: 'orders', label: 'Transport Orders' },
  { subTab: 'acceptance', label: 'Transport Acceptance' },
  { subTab: 'assignment', label: 'Transport Assignment' },
  { subTab: 'allocation', label: 'Vehicle Allocation' },
  { subTab: 'visibility', label: 'Real-Time Visibility' },
  { subTab: 'logs', label: 'API Logs' },
  { subTab: 'settings', label: 'Integration Settings' },
];

const NAV_GROUPS = [
  'Workspace',
  'Core Data',
  'Source to Pay',
  'Inventory & Warehouse',
  'Plan to Produce',
  'Order to Cash',
  'Intelligence & Finance',
  'Governance',
];

export const ShellLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    state,
    activeUser,
    activeRole,
    isLoggedIn,
    activeModule,
    activeSubTab,
    activeTCode,
    darkMode,
    toasts,
    setDarkMode,
    setAiDrawerOpen,
    dismissToast,
    loginAsUser,
    logout,
    switchUser,
    navigateToModule,
    navigateToTCode,
    markNotificationRead,
    markAllNotificationsRead,
    resetDemoData,
  } = useERP();

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(NAV_GROUPS.map((g) => [g, true]))
  );
  const [tmsExpanded, setTmsExpanded] = useState(true);
  const [transporeonExpanded, setTransporeonExpanded] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [loginUserId, setLoginUserId] = useState(activeUser.id);
  const [loginClient, setLoginClient] = useState('100');

  const unreadCount = useMemo(
    () => state.notifications.filter((n) => !n.read).length,
    [state.notifications]
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { tcodes: TCODE_REGISTRY.slice(0, 8), records: [] as { id: string; label: string; module: ModuleId; subTab: string }[] };
    const tcodes = TCODE_REGISTRY.filter(
      (t) =>
        t.code.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
    ).slice(0, 8);

    const records: { id: string; label: string; module: ModuleId; subTab: string }[] = [];
    state.materials.forEach((m) => {
      if (m.materialNumber.toLowerCase().includes(q) || m.description.toLowerCase().includes(q)) {
        records.push({ id: m.materialNumber, label: `Material · ${m.description}`, module: 'master-data', subTab: 'materials' });
      }
    });
    state.purchaseOrders.forEach((p) => {
      if (p.poNumber.toLowerCase().includes(q) || p.vendorName.toLowerCase().includes(q)) {
        records.push({ id: p.poNumber, label: `PO · ${p.vendorName} (${p.materialNumber})`, module: 'procurement', subTab: 'po' });
      }
    });
    state.salesOrders.forEach((s) => {
      if (s.salesOrderNumber.toLowerCase().includes(q) || s.customerName.toLowerCase().includes(q)) {
        records.push({ id: s.salesOrderNumber, label: `SO · ${s.customerName}`, module: 'sales', subTab: 'orders' });
      }
    });
    state.shipments.forEach((sh) => {
      if (sh.shipmentId.toLowerCase().includes(q) || sh.destination.toLowerCase().includes(q)) {
        records.push({ id: sh.shipmentId, label: `Shipment · ${sh.sourceLocation} → ${sh.destination}`, module: 'transportation', subTab: 'shipments' });
      }
    });
    state.transporeonTransports.forEach((tp) => {
      if (
        tp.transportId.toLowerCase().includes(q) ||
        tp.transportReference.toLowerCase().includes(q) ||
        tp.pickupLocation.toLowerCase().includes(q) ||
        tp.deliveryLocation.toLowerCase().includes(q)
      ) {
        records.push({
          id: tp.transportId,
          label: `Transporeon · ${tp.transportReference} (${tp.pickupLocation} → ${tp.deliveryLocation})`,
          module: 'transporeon',
          subTab: 'orders',
        });
      }
    });
    return { tcodes, records: records.slice(0, 6) };
  }, [searchQuery, state.materials, state.purchaseOrders, state.salesOrders, state.shipments, state.transporeonTransports]);

  const currentModuleDef = ALL_MODULES.find((m) => m.id === activeModule) ?? ALL_MODULES[0];

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-[#F5F6F7] dark:bg-slate-950 flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-8">
          <div className="flex items-center gap-3 pb-6 border-b border-[#E5E9EE] dark:border-slate-800">
            <div className="w-10 h-10 rounded bg-[#0070F2] text-white font-display font-bold flex items-center justify-center text-base">
              S/4
            </div>
            <div>
              <h1 className="text-lg font-semibold text-[#1D2D3E] dark:text-slate-100">
                SAP S/4HANA Logistics Prototype
              </h1>
              <p className="text-xs text-[#556B82] dark:text-slate-400">
                Global Industrial Manufacturing Ltd. · GIM001
              </p>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              loginAsUser(loginUserId);
            }}
            className="mt-6 space-y-4"
          >
            <div>
              <label className="block text-xs font-medium text-[#556B82] dark:text-slate-400 mb-1">
                SAP Client
              </label>
              <input
                type="text"
                value={loginClient}
                onChange={(e) => setLoginClient(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#F5F6F7] dark:bg-slate-950 border border-[#D9E0E6] dark:border-slate-700 rounded font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#556B82] dark:text-slate-400 mb-1">
                User / Role Profile (12 Roles Available)
              </label>
              <select
                value={loginUserId}
                onChange={(e) => setLoginUserId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#F5F6F7] dark:bg-slate-950 border border-[#D9E0E6] dark:border-slate-700 rounded"
              >
                {state.users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.fullName} — {ROLE_DEFINITIONS[u.roleId].name} (Plant {u.plantId})
                  </option>
                ))}
              </select>
            </div>

            <div className="p-3 rounded bg-[#F5F6F7] dark:bg-slate-950 border border-[#E5E9EE] dark:border-slate-800 text-xs text-[#556B82] dark:text-slate-400">
              Educational prototype inspired by SAP S/4HANA business processes. Not connected to live SAP infrastructure.
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-[#0070F2] hover:bg-[#0058C4] text-white text-sm font-medium rounded transition-colors"
            >
              Sign In to S/4HANA Launchpad
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F6F7] dark:bg-slate-950 text-[#1D2D3E] dark:text-slate-100">
      {/* Top Shell Bar */}
      <header className="sticky top-0 z-40 h-14 bg-[#1D2D3E] dark:bg-slate-900 text-white border-b border-slate-700/70 px-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (window.innerWidth < 1024) setMobileNavOpen((o) => !o);
              else setSidebarOpen((o) => !o);
            }}
            className="p-1.5 rounded hover:bg-white/10 text-slate-200"
            aria-label="Toggle navigation"
          >
            <Menu className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => navigateToModule('home')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0"
          >
            <span className="px-2 py-0.5 rounded bg-[#0070F2] text-white font-display font-bold text-xs tracking-wide">
              S/4HANA
            </span>
            <span className="font-display font-semibold text-sm tracking-tight hidden sm:inline">
              GIM001 Logistics ERP
            </span>
          </button>
        </div>

        {/* Global & Transaction Code Search */}
        <div className="relative flex-1 max-w-xl">
          <div className="flex items-center bg-slate-800/90 border border-slate-600/80 rounded focus-within:border-[#0070F2]">
            <Search className="w-4 h-4 text-slate-400 ml-3 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && searchQuery.trim()) {
                  const exactTCode = TCODE_REGISTRY.find(
                    (t) => t.code.toLowerCase() === searchQuery.trim().toLowerCase()
                  );
                  if (exactTCode) {
                    navigateToTCode(exactTCode.code);
                    setSearchQuery('');
                    setSearchFocused(false);
                  } else if (searchResults.tcodes[0]) {
                    navigateToTCode(searchResults.tcodes[0].code);
                    setSearchQuery('');
                    setSearchFocused(false);
                  } else if (searchResults.records[0]) {
                    const rec = searchResults.records[0];
                    navigateToModule(rec.module, rec.subTab, 'display', rec.id);
                    setSearchQuery('');
                    setSearchFocused(false);
                  }
                }
              }}
              placeholder="Enter T-Code (ME51N, MIGO, VA01, MD01...) or search SKU / PO / SO..."
              className="w-full bg-transparent px-2.5 py-1.5 text-xs sm:text-sm text-white placeholder:text-slate-400 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="p-1 mr-1 text-slate-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {searchFocused && (
            <div className="absolute left-0 right-0 mt-1.5 bg-white dark:bg-slate-900 text-[#1D2D3E] dark:text-slate-100 border border-[#D9E0E6] dark:border-slate-700 rounded-md shadow-xl overflow-hidden z-50 max-h-96 overflow-y-auto">
              {searchResults.tcodes.length > 0 && (
                <div className="p-2">
                  <div className="px-2 py-1 text-[11px] font-semibold text-[#556B82] dark:text-slate-400">
                    SAP Transaction Codes
                  </div>
                  {searchResults.tcodes.map((t) => (
                    <button
                      key={t.code}
                      type="button"
                      onMouseDown={() => {
                        navigateToTCode(t.code);
                        setSearchQuery('');
                      }}
                      className="w-full text-left px-2.5 py-2 rounded hover:bg-[#EBF5FF] dark:hover:bg-slate-800 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono font-semibold text-[#0070F2] dark:text-sky-400 w-14 shrink-0">
                          {t.code}
                        </span>
                        <span className="truncate font-medium">{t.title}</span>
                      </div>
                      <span className="text-[11px] text-[#556B82] shrink-0">{t.category}</span>
                    </button>
                  ))}
                </div>
              )}
              {searchResults.records.length > 0 && (
                <div className="p-2 border-t border-[#E5E9EE] dark:border-slate-800">
                  <div className="px-2 py-1 text-[11px] font-semibold text-[#556B82] dark:text-slate-400">
                    Matching Documents &amp; Master Data
                  </div>
                  {searchResults.records.map((r) => (
                    <button
                      key={`${r.module}-${r.id}`}
                      type="button"
                      onMouseDown={() => {
                        navigateToModule(r.module, r.subTab, 'display', r.id);
                        setSearchQuery('');
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded hover:bg-[#EBF5FF] dark:hover:bg-slate-800 flex items-center gap-2 text-xs"
                    >
                      <span className="font-mono font-semibold text-[#1D2D3E] dark:text-slate-200">{r.id}</span>
                      <span className="text-[#556B82] dark:text-slate-400 truncate">{r.label}</span>
                    </button>
                  ))}
                </div>
              )}
              {searchResults.tcodes.length === 0 && searchResults.records.length === 0 && (
                <div className="p-4 text-xs text-center text-[#556B82]">
                  No transaction code or document matched &ldquo;{searchQuery}&rdquo;
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Utilities */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setAiDrawerOpen(true)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#0070F2] hover:bg-[#0058C4] text-white text-xs font-medium whitespace-nowrap shrink-0"
          >
            <Bot className="w-3.5 h-3.5" />
            <span className="hidden md:inline">AI Analyst</span>
          </button>

          {/* Notifications */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((o) => !o);
                setUserMenuOpen(false);
              }}
              className="relative p-2 rounded hover:bg-white/10 text-slate-200"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded bg-red-600 text-white text-[10px] font-mono font-semibold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>
            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-slate-900 text-[#1D2D3E] dark:text-slate-100 border border-[#D9E0E6] dark:border-slate-700 rounded-md shadow-xl z-50">
                <div className="px-3.5 py-2.5 border-b border-[#E5E9EE] dark:border-slate-800 flex items-center justify-between">
                  <span className="text-xs font-semibold">Alerts &amp; Exceptions ({unreadCount} unread)</span>
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="text-xs text-[#0070F2] hover:underline inline-flex items-center gap-1"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>Mark all read</span>
                  </button>
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-[#E5E9EE] dark:divide-slate-800">
                  {state.notifications.map((n) => (
                    <div
                      key={n.id}
                      onClick={() => {
                        markNotificationRead(n.id);
                        navigateToModule(n.targetModule);
                        setNotifOpen(false);
                      }}
                      className={`p-3 cursor-pointer hover:bg-[#F5F6F7] dark:hover:bg-slate-800/60 ${
                        n.read ? 'opacity-65' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span
                          className={`font-semibold ${
                            n.severity === 'High'
                              ? 'text-red-600 dark:text-red-400'
                              : n.severity === 'Medium'
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-[#0070F2]'
                          }`}
                        >
                          {n.category}
                        </span>
                        <span className="text-[#556B82] font-mono">{n.createdAt}</span>
                      </div>
                      <div className="text-xs font-semibold mt-0.5">{n.title}</div>
                      <div className="text-xs text-[#556B82] dark:text-slate-400 mt-0.5">{n.message}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="p-2 rounded hover:bg-white/10 text-slate-200"
            aria-label="Settings"
          >
            <Settings className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            className="p-2 rounded hover:bg-white/10 text-slate-200"
            aria-label="Help & T-Code Reference"
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          {/* User Profile & Role Switcher */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setUserMenuOpen((o) => !o);
                setNotifOpen(false);
              }}
              className="flex items-center gap-2 pl-2 pr-2.5 py-1 rounded hover:bg-white/10 text-left"
            >
              <div className="w-7 h-7 rounded bg-[#0070F2]/30 border border-[#0070F2]/60 text-xs font-semibold flex items-center justify-center">
                {activeUser.fullName
                  .split(' ')
                  .map((w) => w[0])
                  .join('')}
              </div>
              <div className="hidden lg:block leading-tight">
                <div className="text-xs font-medium whitespace-nowrap">{activeUser.fullName}</div>
                <div className="text-[10px] text-slate-300 whitespace-nowrap">{activeRole.name}</div>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-300" />
            </button>

            {userMenuOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-slate-900 text-[#1D2D3E] dark:text-slate-100 border border-[#D9E0E6] dark:border-slate-700 rounded-md shadow-xl z-50 overflow-hidden">
                <div className="p-3 border-b border-[#E5E9EE] dark:border-slate-800 bg-[#F5F6F7] dark:bg-slate-950">
                  <div className="text-xs font-semibold">{activeUser.fullName}</div>
                  <div className="text-[11px] text-[#556B82] dark:text-slate-400">
                    {activeRole.name} · Plant {activeUser.plantId}
                  </div>
                </div>
                <div className="p-2 max-h-72 overflow-y-auto">
                  <div className="px-2 py-1 text-[11px] font-semibold text-[#556B82]">
                    Switch Simulated User Role
                  </div>
                  {state.users.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => {
                        switchUser(u.id);
                        setUserMenuOpen(false);
                      }}
                      className={`w-full text-left px-2.5 py-1.5 rounded text-xs flex items-center justify-between gap-2 ${
                        u.id === activeUser.id
                          ? 'bg-[#EBF5FF] dark:bg-sky-950/60 text-[#0070F2] dark:text-sky-400 font-semibold'
                          : 'hover:bg-[#F5F6F7] dark:hover:bg-slate-800'
                      }`}
                    >
                      <span className="truncate">{u.fullName}</span>
                      <span className="text-[11px] text-[#556B82] dark:text-slate-400 shrink-0">
                        {ROLE_DEFINITIONS[u.roleId].name}
                      </span>
                    </button>
                  ))}
                </div>
                <div className="p-2 border-t border-[#E5E9EE] dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      logout();
                    }}
                    className="w-full px-2.5 py-1.5 rounded text-xs text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 flex items-center gap-2"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out / Lock Session</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        {/* Left Navigation Panel */}
        <aside
          className={`${
            sidebarOpen ? 'lg:w-64' : 'lg:w-0 lg:overflow-hidden lg:border-r-0'
          } ${
            mobileNavOpen ? 'fixed inset-y-14 left-0 z-30 w-64 block' : 'hidden lg:block'
          } bg-white dark:bg-slate-900 border-r border-[#D9E0E6] dark:border-slate-800 shrink-0 transition-all duration-200 overflow-y-auto`}
        >
          <div className="p-3 border-b border-[#E5E9EE] dark:border-slate-800 flex items-center justify-between text-xs text-[#556B82] dark:text-slate-400">
            <span className="font-medium truncate">Global Industrial Mfg.</span>
            <span className="font-mono font-semibold text-[#1D2D3E] dark:text-slate-200">GIM001</span>
          </div>

          <nav className="p-2 space-y-1.5">
            {NAV_GROUPS.map((group) => {
              const mods = ALL_MODULES.filter((m) => m.group === group);
              const isExp = expandedGroups[group];
              return (
                <div key={group}>
                  <button
                    type="button"
                    onClick={() => setExpandedGroups((p) => ({ ...p, [group]: !p[group] }))}
                    className="w-full px-2 py-1.5 flex items-center justify-between text-[11px] font-semibold text-[#556B82] dark:text-slate-400 hover:text-[#1D2D3E] dark:hover:text-slate-200"
                  >
                    <span>{group}</span>
                    {isExp ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                  </button>
                  {isExp && (
                    <div className="space-y-0.5 mt-0.5">
                      {mods
                        .filter((mod) => mod.id !== 'transporeon')
                        .map((mod) => {
                          const Icon = MODULE_ICONS[mod.id];
                          const authorized = activeRole.allowedModules.includes(mod.id);
                          const isAct = activeModule === mod.id;
                          if (mod.id === 'transportation') {
                            const tpAuthorized = activeRole.allowedModules.includes('transporeon');
                            return (
                              <div key={mod.id} className="space-y-0.5">
                                <div className="flex items-center">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      navigateToModule('transportation', 'shipments');
                                      setTmsExpanded(true);
                                      setMobileNavOpen(false);
                                    }}
                                    className={`flex-1 text-left px-2.5 py-2 rounded text-xs flex items-center justify-between gap-2 transition-colors ${
                                      isAct
                                        ? 'bg-[#EBF5FF] dark:bg-sky-950/60 text-[#0070F2] dark:text-sky-400 font-semibold'
                                        : authorized
                                          ? 'text-[#1D2D3E] dark:text-slate-200 hover:bg-[#F5F6F7] dark:hover:bg-slate-800'
                                          : 'text-slate-400 dark:text-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                                    }`}
                                  >
                                    <span className="flex items-center gap-2.5 min-w-0">
                                      <Icon className="w-4 h-4 shrink-0" />
                                      <span className="truncate font-semibold uppercase tracking-wide text-[11px]">
                                        Transportation Mgmt
                                      </span>
                                    </span>
                                    {!authorized && <Lock className="w-3 h-3 shrink-0 opacity-60" />}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setTmsExpanded((v) => !v)}
                                    className="p-1.5 text-[#556B82] hover:text-[#1D2D3E] dark:hover:text-slate-200 rounded"
                                    aria-label="Toggle Transportation submenu"
                                  >
                                    {tmsExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                                  </button>
                                </div>

                                {tmsExpanded && (
                                  <div className="ml-3 pl-2.5 border-l border-[#D9E0E6] dark:border-slate-700 space-y-0.5">
                                    {TMS_SUB_ITEMS.map((sub) => {
                                      const subAct = activeModule === 'transportation' && (activeSubTab === sub.subTab || (!activeSubTab && sub.subTab === 'shipments'));
                                      return (
                                        <button
                                          key={sub.subTab}
                                          type="button"
                                          onClick={() => {
                                            navigateToModule('transportation', sub.subTab);
                                            setMobileNavOpen(false);
                                          }}
                                          className={`w-full text-left px-2 py-1.5 rounded text-[11px] flex items-center justify-between transition-colors ${
                                            subAct
                                              ? 'bg-[#EBF5FF] dark:bg-sky-950/60 text-[#0070F2] dark:text-sky-400 font-semibold'
                                              : 'text-[#556B82] dark:text-slate-300 hover:bg-[#F5F6F7] dark:hover:bg-slate-800'
                                          }`}
                                        >
                                          <span className="truncate">{sub.label}</span>
                                        </button>
                                      );
                                    })}

                                    {/* Nested Transporeon Integration Branch */}
                                    <div className="pt-1">
                                      <div className="flex items-center">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            navigateToModule('transporeon', 'dashboard');
                                            setTransporeonExpanded(true);
                                            setMobileNavOpen(false);
                                          }}
                                          className={`flex-1 text-left px-2 py-1.5 rounded text-[11px] flex items-center justify-between gap-1.5 transition-colors ${
                                            activeModule === 'transporeon'
                                              ? 'bg-[#EBF5FF] dark:bg-sky-950/60 text-[#0070F2] dark:text-sky-400 font-semibold'
                                              : tpAuthorized
                                                ? 'text-[#1D2D3E] dark:text-slate-200 font-semibold hover:bg-[#F5F6F7] dark:hover:bg-slate-800'
                                                : 'text-slate-400 dark:text-slate-600'
                                          }`}
                                        >
                                          <span className="flex items-center gap-1.5 min-w-0">
                                            <Globe className="w-3.5 h-3.5 shrink-0 text-[#0070F2]" />
                                            <span className="truncate tracking-tight">TRANSPOREON INTEGRATION</span>
                                          </span>
                                          {!tpAuthorized && <Lock className="w-3 h-3 shrink-0 opacity-60" />}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setTransporeonExpanded((v) => !v)}
                                          className="p-1 text-[#556B82] hover:text-[#1D2D3E] dark:hover:text-slate-200 rounded"
                                          aria-label="Toggle Transporeon submenu"
                                        >
                                          {transporeonExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                                        </button>
                                      </div>

                                      {transporeonExpanded && (
                                        <div className="ml-2.5 pl-2 border-l border-[#D9E0E6] dark:border-slate-700 space-y-0.5 mt-0.5">
                                          {TRANSPOREON_SUB_ITEMS.map((tp) => {
                                            const tpAct = activeModule === 'transporeon' && (activeSubTab === tp.subTab || (!activeSubTab && tp.subTab === 'dashboard'));
                                            return (
                                              <button
                                                key={tp.subTab}
                                                type="button"
                                                onClick={() => {
                                                  navigateToModule('transporeon', tp.subTab);
                                                  setMobileNavOpen(false);
                                                }}
                                                className={`w-full text-left px-2 py-1 rounded text-[11px] truncate transition-colors ${
                                                  tpAct
                                                    ? 'bg-[#0070F2] text-white font-semibold'
                                                    : 'text-[#556B82] dark:text-slate-300 hover:bg-[#F5F6F7] dark:hover:bg-slate-800'
                                                }`}
                                              >
                                                {tp.label}
                                              </button>
                                            );
                                          })}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          }
                          return (
                            <button
                              key={mod.id}
                              type="button"
                              onClick={() => {
                                navigateToModule(mod.id);
                                setMobileNavOpen(false);
                              }}
                              className={`w-full text-left px-2.5 py-2 rounded text-xs flex items-center justify-between gap-2 transition-colors ${
                                isAct
                                  ? 'bg-[#EBF5FF] dark:bg-sky-950/60 text-[#0070F2] dark:text-sky-400 font-semibold'
                                  : authorized
                                    ? 'text-[#1D2D3E] dark:text-slate-200 hover:bg-[#F5F6F7] dark:hover:bg-slate-800'
                                    : 'text-slate-400 dark:text-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                              }`}
                            >
                              <span className="flex items-center gap-2.5 min-w-0">
                                <Icon className="w-4 h-4 shrink-0" />
                                <span className="truncate">{mod.label}</span>
                              </span>
                              {!authorized && <Lock className="w-3 h-3 shrink-0 opacity-60" />}
                            </button>
                          );
                        })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        </aside>

        {/* Main Workspace */}
        <main className="flex-1 min-w-0 flex flex-col">
          {/* Breadcrumb Bar */}
          <div className="bg-white dark:bg-slate-900 border-b border-[#E5E9EE] dark:border-slate-800 px-5 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-[#556B82] dark:text-slate-400">
              <button type="button" onClick={() => navigateToModule('home')} className="hover:text-[#0070F2]">
                GIM001
              </button>
              <span>/</span>
              <span>{currentModuleDef.group}</span>
              <span>/</span>
              <span className="font-semibold text-[#1D2D3E] dark:text-slate-100">{currentModuleDef.label}</span>
            </div>
            <div className="flex items-center gap-3 text-xs text-[#556B82] dark:text-slate-400">
              <span>
                T-Code: <strong className="font-mono text-[#0070F2] dark:text-sky-400">{activeTCode}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>Plant {activeUser.plantId}</span>
              <span aria-hidden="true">·</span>
              <span>Client 100</span>
            </div>
          </div>

          <div className="flex-1 p-5 overflow-y-auto">
            <div className="max-w-[1440px] mx-auto">{children}</div>
          </div>
        </main>
      </div>

      {/* AI Drawer */}
      <AIAssistantDrawer />

      {/* Settings Modal */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E5E9EE] dark:border-slate-800 pb-3">
              <h3 className="text-base font-semibold">Workspace Settings</h3>
              <button type="button" onClick={() => setSettingsOpen(false)} className="text-[#556B82]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center justify-between py-2">
              <div>
                <div className="text-sm font-medium">Appearance Theme</div>
                <div className="text-xs text-[#556B82]">Switch between SAP Fiori Light &amp; Dark Horizon</div>
              </div>
              <button
                type="button"
                onClick={() => setDarkMode(!darkMode)}
                className="px-3 py-1.5 rounded border border-[#D9E0E6] dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5"
              >
                {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                <span>{darkMode ? 'Light Mode' : 'Dark Mode'}</span>
              </button>
            </div>
            {activeRole.permissions.administerSystem && (
              <div className="flex items-center justify-between py-2 border-t border-[#E5E9EE] dark:border-slate-800">
                <div>
                  <div className="text-sm font-medium">Reset Demo Database</div>
                  <div className="text-xs text-[#556B82]">Restore all 54 materials &amp; transactions</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    resetDemoData();
                    setSettingsOpen(false);
                  }}
                  className="px-3 py-1.5 rounded bg-red-600 text-white text-xs font-medium inline-flex items-center gap-1.5 hover:bg-red-700"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Reset Data</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Help & T-Code Reference Modal */}
      {helpOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="w-full max-w-3xl bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-800 rounded-md p-5 flex flex-col max-h-[85vh]">
            <div className="flex items-center justify-between border-b border-[#E5E9EE] dark:border-slate-800 pb-3 mb-3">
              <div>
                <h3 className="text-base font-semibold">SAP S/4HANA Transaction Code Directory</h3>
                <p className="text-xs text-[#556B82]">
                  Click any T-Code to launch that transaction workspace directly. Educational prototype only.
                </p>
              </div>
              <button type="button" onClick={() => setHelpOpen(false)} className="text-[#556B82]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2">
              {TCODE_REGISTRY.map((t) => (
                <button
                  key={t.code}
                  type="button"
                  onClick={() => {
                    navigateToTCode(t.code);
                    setHelpOpen(false);
                  }}
                  className="text-left p-2.5 rounded border border-[#E5E9EE] dark:border-slate-800 hover:border-[#0070F2] transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-[#0070F2] dark:text-sky-400">{t.code}</span>
                    <span className="text-[11px] text-[#556B82]">{t.category}</span>
                  </div>
                  <div className="text-xs font-medium mt-0.5">{t.title}</div>
                  <div className="text-[11px] text-[#556B82] mt-0.5">{t.description}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Toast Notifications */}
      <div className="fixed bottom-4 right-4 z-50 space-y-2 max-w-sm w-full pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto bg-white dark:bg-slate-900 border border-[#D9E0E6] dark:border-slate-700 shadow-lg rounded-md p-3 flex items-start justify-between gap-2"
          >
            <div>
              <div
                className={`text-xs font-semibold ${
                  t.type === 'error'
                    ? 'text-red-600 dark:text-red-400'
                    : t.type === 'warning'
                      ? 'text-amber-600 dark:text-amber-400'
                      : t.type === 'success'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-[#0070F2] dark:text-sky-400'
                }`}
              >
                {t.title}
              </div>
              {t.detail && <div className="text-xs text-[#556B82] dark:text-slate-400 mt-0.5">{t.detail}</div>}
            </div>
            <button type="button" onClick={() => dismissToast(t.id)} className="text-[#556B82]">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
