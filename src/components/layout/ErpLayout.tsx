import React, { useEffect, useMemo, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bell,
  Building2,
  ChevronDown,
  ClipboardCheck,
  Factory,
  FileBarChart2,
  FlaskConical,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PlayCircle,
  RotateCcw,
  Search,
  Settings,
  ShoppingCart,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { ROLE_PERMISSIONS, SIDEBAR_NAVIGATION } from '../../constants/permissions';
import { useErp } from '../../contexts/ErpContext';
import { FacilityScope } from '../../types/erp';
import { getDaysToExpiry } from '../../utils/formatters';
import { Modal } from '../common/Modal';

const GROUP_ICONS: Record<string, React.ReactNode> = {
  Overview: <LayoutDashboard className="w-4 h-4 shrink-0" />,
  'Sales & Customers': <ShoppingCart className="w-4 h-4 shrink-0" />,
  Production: <Factory className="w-4 h-4 shrink-0" />,
  'Inventory & Warehouse': <Package className="w-4 h-4 shrink-0" />,
  Procurement: <ClipboardCheck className="w-4 h-4 shrink-0" />,
  'Dispatch & Delivery': <Truck className="w-4 h-4 shrink-0" />,
  'Quality & Compliance': <FlaskConical className="w-4 h-4 shrink-0" />,
  Finance: <IndianRupee className="w-4 h-4 shrink-0" />,
  'HR & Administration': <Users className="w-4 h-4 shrink-0" />,
  Reports: <FileBarChart2 className="w-4 h-4 shrink-0" />,
  Settings: <Settings className="w-4 h-4 shrink-0" />,
};

export const ErpLayout: React.FC = () => {
  const {
    state,
    currentUser,
    activeFacility,
    setActiveFacility,
    canAccess,
    quickDemoLogin,
    logout,
    resetDemoData,
  } = useErp();
  const navigate = useNavigate();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [scenariosOpen, setScenariosOpen] = useState(false);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.altKey && e.key.toLowerCase() === 'k') || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const visibleNavGroups = useMemo(() => {
    return SIDEBAR_NAVIGATION.map((group) => ({
      ...group,
      items: group.items.filter((item) => canAccess(item.module)),
    })).filter((g) => g.items.length > 0);
  }, [canAccess]);

  const roleProfile = currentUser ? ROLE_PERMISSIONS[currentUser.role] : null;
  const isFacilityLocked = roleProfile?.facilityRestricted ?? true;

  // Real operational alerts computed from current state
  const alerts = useMemo(() => {
    const items: { id: string; title: string; detail: string; route: string; severity: 'danger' | 'warning' | 'info' }[] = [];
    const expiredBatches = state.batches.filter(
      (b) =>
        (activeFacility === 'ALL' || b.facilityId === activeFacility) &&
        b.availableQty > 0 &&
        getDaysToExpiry(b.expiryDate) < 0
    );
    if (expiredBatches.length > 0) {
      items.push({
        id: 'al-exp',
        title: `${expiredBatches.length} Expired Batch(es) Blocked`,
        detail: `${expiredBatches.map((b) => b.batchNumber).slice(0, 2).join(', ')} require scrap write-off.`,
        route: '/erp/inventory/batches',
        severity: 'danger',
      });
    }
    const nearExpiry = state.batches.filter(
      (b) =>
        (activeFacility === 'ALL' || b.facilityId === activeFacility) &&
        b.availableQty > 0 &&
        getDaysToExpiry(b.expiryDate) >= 0 &&
        getDaysToExpiry(b.expiryDate) <= 7
    );
    if (nearExpiry.length > 0) {
      items.push({
        id: 'al-near',
        title: `${nearExpiry.length} Batch(es) Expiring Within 7 Days`,
        detail: `Prioritize FEFO dispatch for ${nearExpiry[0].batchNumber}.`,
        route: '/erp/inventory/fefo',
        severity: 'warning',
      });
    }
    const pendingSync = state.offlineSyncQueue.filter((q) => q.syncState === 'Queued');
    if (pendingSync.length > 0) {
      items.push({
        id: 'al-sync',
        title: `${pendingSync.length} Offline Driver POD(s) Pending Sync`,
        detail: 'Open Driver PWA to synchronize queued deliveries.',
        route: '/erp/dispatch/driver-pwa',
        severity: 'warning',
      });
    }
    const pendingPr = state.purchaseRequests.filter((p) => p.status === 'Pending');
    if (pendingPr.length > 0) {
      items.push({
        id: 'al-pr',
        title: `${pendingPr.length} Purchase Request(s) Awaiting Approval`,
        detail: `${pendingPr[0].requestNumber} (${pendingPr[0].priority} priority)`,
        route: '/erp/procurement/requests',
        severity: 'info',
      });
    }
    return items;
  }, [state.batches, state.offlineSyncQueue, state.purchaseRequests, activeFacility]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: { label: string; sub: string; route: string }[] = [];

    visibleNavGroups.forEach((g) => {
      g.items.forEach((item) => {
        if (item.label.toLowerCase().includes(q) || g.group.toLowerCase().includes(q)) {
          results.push({ label: item.label, sub: `Module · ${g.group}`, route: item.path });
        }
      });
    });

    if (canAccess('batch_management')) {
      state.batches
        .filter((b) => b.batchNumber.toLowerCase().includes(q))
        .slice(0, 5)
        .forEach((b) =>
          results.push({
            label: b.batchNumber,
            sub: `Batch · ${b.facilityId} · Exp ${b.expiryDate}`,
            route: '/erp/inventory/batches',
          })
        );
    }

    if (canAccess('sales_orders')) {
      state.salesOrders
        .filter((so) => so.orderNumber.toLowerCase().includes(q))
        .slice(0, 5)
        .forEach((so) =>
          results.push({
            label: so.orderNumber,
            sub: `Sales Order · ${so.orderStatus}`,
            route: '/erp/sales/orders',
          })
        );
    }

    if (canAccess('work_orders')) {
      state.workOrders
        .filter((wo) => wo.woNumber.toLowerCase().includes(q))
        .slice(0, 5)
        .forEach((wo) =>
          results.push({
            label: wo.woNumber,
            sub: `Work Order · ${wo.status}`,
            route: '/erp/production/work-orders',
          })
        );
    }

    return results.slice(0, 12);
  }, [searchQuery, visibleNavGroups, state.batches, state.salesOrders, state.workOrders, canAccess]);

  const handleSwitchDemoRole = (userId: string) => {
    const switched = quickDemoLogin(userId);
    setUserMenuOpen(false);
    if (switched) {
      navigate(ROLE_PERMISSIONS[switched.role].defaultRoute);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FA] text-[#0F172A]">
      {/* Top Application Header */}
      <header className="sticky top-0 z-30 h-14 bg-white border-b border-slate-200 px-3 lg:px-5 flex items-center justify-between gap-3 no-print">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              if (window.innerWidth < 1024) {
                setMobileMenuOpen((v) => !v);
              } else {
                setSidebarCollapsed((v) => !v);
              }
            }}
            className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Toggle navigation"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => navigate(roleProfile?.defaultRoute ?? '/erp/dashboard')}
            className="font-display font-bold text-base tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            SwarnaBake ERP
          </button>

          <div className="hidden md:flex items-center gap-2 pl-3 ml-1 border-l border-slate-200">
            <Building2 className="w-4 h-4 text-slate-500 shrink-0" />
            {isFacilityLocked ? (
              <span className="text-xs font-medium text-slate-700 whitespace-nowrap">
                {state.facilities.find((f) => f.id === activeFacility)?.name ?? activeFacility} (Scoped)
              </span>
            ) : (
              <select
                aria-label="Active facility filter"
                value={activeFacility}
                onChange={(e) => setActiveFacility(e.target.value as FacilityScope)}
                className="text-xs font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#1F6FEB]/25"
              >
                <option value="ALL">All Facilities (Factory A + B)</option>
                {state.facilities.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setScenariosOpen(true)}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1F6FEB] bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100/70 transition-colors whitespace-nowrap"
          >
            <PlayCircle className="w-3.5 h-3.5" />
            <span>Demo Walkthroughs</span>
          </button>

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="inline-flex items-center gap-2 px-3 py-1.5 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap"
          >
            <Search className="w-3.5 h-3.5 text-slate-400" />
            <span className="hidden md:inline">Quick Search</span>
            <kbd className="hidden lg:inline text-[10px] font-mono bg-white border border-slate-200 px-1 rounded">
              Alt+K
            </kbd>
          </button>

          {/* Notifications Popover */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((v) => !v);
                setUserMenuOpen(false);
              }}
              className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              aria-label="Operational alerts"
            >
              <Bell className="w-4 h-4" />
              {alerts.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#CF222E] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                  {alerts.length}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-lg z-50 overflow-hidden">
                <div className="px-4 py-2.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                  <span className="text-xs font-semibold text-slate-800">Operational Alerts ({alerts.length})</span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="text-slate-400 hover:text-slate-700"
                    aria-label="Close alerts"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                  {alerts.length === 0 ? (
                    <p className="p-4 text-xs text-slate-500 text-center">No active operational alerts.</p>
                  ) : (
                    alerts.map((al) => (
                      <button
                        key={al.id}
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          navigate(al.route);
                        }}
                        className="w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors block"
                      >
                        <p
                          className={`text-xs font-semibold ${
                            al.severity === 'danger'
                              ? 'text-[#CF222E]'
                              : al.severity === 'warning'
                              ? 'text-[#B35900]'
                              : 'text-[#1F6FEB]'
                          }`}
                        >
                          {al.title}
                        </p>
                        <p className="text-xs text-slate-600 mt-0.5">{al.detail}</p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* User & Demo Role Switcher */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setUserMenuOpen((v) => !v);
                setNotifOpen(false);
              }}
              className="flex items-center gap-2 pl-2 pr-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors"
            >
              <div className="w-6 h-6 rounded-md bg-[#1F6FEB] text-white text-xs font-bold flex items-center justify-center shrink-0">
                {currentUser?.name
                  .split(' ')
                  .map((p) => p[0])
                  .slice(0, 2)
                  .join('')}
              </div>
              <div className="hidden sm:block text-left max-w-[140px]">
                <p className="text-xs font-semibold text-slate-900 truncate">{currentUser?.name}</p>
                <p className="text-[11px] text-slate-500 truncate">{currentUser?.roleTitle}</p>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </button>

            {userMenuOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-white border border-slate-200 rounded-xl shadow-lg z-50 overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 bg-slate-50">
                  <p className="text-xs font-semibold text-slate-900">{currentUser?.name}</p>
                  <p className="text-xs text-slate-500">
                    {currentUser?.roleTitle} · Scope: {currentUser?.facilityScope}
                  </p>
                </div>

                <div className="p-2 border-b border-slate-200">
                  <p className="px-2 py-1 text-[11px] font-semibold text-slate-500">Switch Demo Role Persona</p>
                  <div className="max-h-52 overflow-y-auto space-y-0.5">
                    {state.users.map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => handleSwitchDemoRole(u.id)}
                        className={`w-full text-left px-2.5 py-1.5 rounded-md text-xs flex items-center justify-between transition-colors ${
                          u.id === currentUser?.id
                            ? 'bg-blue-50 text-[#1F6FEB] font-semibold'
                            : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <span className="truncate">{u.roleTitle}</span>
                        <span className="text-[10px] font-mono text-slate-400 ml-2 shrink-0">{u.facilityScope}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-2 space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      resetDemoData();
                      setUserMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-md"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                    <span>Reset Demo Data</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setUserMenuOpen(false);
                      navigate('/');
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-2 text-xs font-medium text-[#CF222E] hover:bg-red-50 rounded-md"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="flex-1 flex min-h-0">
        {/* Mobile Sidebar Drawer Overlay */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-40 lg:hidden flex">
            <div className="fixed inset-0 bg-slate-900/50" onClick={() => setMobileMenuOpen(false)} />
            <aside className="relative w-72 max-w-[85vw] bg-white border-r border-slate-200 h-full overflow-y-auto z-50 p-3">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200">
                <span className="font-display font-bold text-slate-900">SwarnaBake ERP</span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {!isFacilityLocked && (
                <div className="mb-3">
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">Active Facility</label>
                  <select
                    value={activeFacility}
                    onChange={(e) => setActiveFacility(e.target.value as FacilityScope)}
                    className="w-full text-xs font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-md px-2.5 py-2"
                  >
                    <option value="ALL">All Facilities (Factory A + B)</option>
                    {state.facilities.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <nav className="space-y-4">
                {visibleNavGroups.map((group) => (
                  <div key={group.group}>
                    <p className="px-2.5 text-[11px] font-semibold text-slate-400 mb-1">{group.group}</p>
                    <div className="space-y-0.5">
                      {group.items.map((item) => (
                        <NavLink
                          key={item.path}
                          to={item.path}
                          onClick={() => setMobileMenuOpen(false)}
                          className={({ isActive }) =>
                            `flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                              isActive
                                ? 'bg-blue-50 text-[#1F6FEB]'
                                : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                            }`
                          }
                        >
                          {GROUP_ICONS[group.group]}
                          <span className="truncate">{item.label}</span>
                        </NavLink>
                      ))}
                    </div>
                  </div>
                ))}
              </nav>
            </aside>
          </div>
        )}

        {/* Desktop Collapsible Sidebar */}
        <aside
          className={`hidden lg:flex flex-col bg-white border-r border-slate-200 shrink-0 transition-all duration-200 no-print ${
            sidebarCollapsed ? 'w-16' : 'w-64'
          }`}
        >
          <nav className="flex-1 overflow-y-auto p-3 space-y-5">
            {visibleNavGroups.map((group) => (
              <div key={group.group}>
                {!sidebarCollapsed && (
                  <p className="px-2.5 text-[11px] font-semibold text-slate-400 mb-1.5">{group.group}</p>
                )}
                <div className="space-y-0.5">
                  {group.items.map((item) => (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      title={sidebarCollapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        `flex items-center ${sidebarCollapsed ? 'justify-center px-2' : 'px-2.5'} gap-2.5 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                          isActive
                            ? 'bg-blue-50 text-[#1F6FEB]'
                            : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                        }`
                      }
                    >
                      {GROUP_ICONS[group.group]}
                      {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                    </NavLink>
                  ))}
                </div>
              </div>
            ))}
          </nav>

          {!sidebarCollapsed && (
            <div className="p-3 border-t border-slate-200 bg-slate-50/70">
              <p className="text-[11px] text-slate-500">
                Demo Simulation Mode · Persisted locally in browser storage
              </p>
            </div>
          )}
        </aside>

        {/* Main Content Viewport */}
        <main className="flex-1 min-w-0 p-4 lg:p-6 overflow-x-hidden">
          <div className="max-w-[1360px] mx-auto">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Quick Global Search Modal */}
      <Modal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        title="Quick Search"
        subtitle="Jump to any authorized ERP module, batch number, sales order, or work order."
      >
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              autoFocus
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Type batch (CAKE-LOT-A1), order (SO-8812), WO, or module name..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1F6FEB]/30"
            />
          </div>
          <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-lg">
            {searchResults.length === 0 ? (
              <p className="p-4 text-xs text-slate-500 text-center">
                {searchQuery.trim() ? 'No matching authorized records found.' : 'Start typing to search across ERP records.'}
              </p>
            ) : (
              searchResults.map((res, idx) => (
                <button
                  key={`${res.route}-${res.label}-${idx}`}
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    setSearchQuery('');
                    navigate(res.route);
                  }}
                  className="w-full text-left px-3.5 py-2.5 hover:bg-slate-50 flex items-center justify-between gap-3"
                >
                  <span className="text-sm font-medium text-slate-900">{res.label}</span>
                  <span className="text-xs text-slate-500">{res.sub}</span>
                </button>
              ))
            )}
          </div>
        </div>
      </Modal>

      {/* Interactive Demo Scenarios Launcher Modal */}
      <Modal
        open={scenariosOpen}
        onClose={() => setScenariosOpen(false)}
        title="Interactive Client Demo Walkthroughs"
        subtitle="Launch any of the 4 end-to-end operational scenarios with pre-seeded data and role switching."
      >
        <div className="space-y-3">
          <div className="p-4 border border-slate-200 rounded-xl bg-slate-50/70">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">1. Daily Cut-Off to Production Dispatch</h3>
                <p className="text-xs text-slate-600 mt-1">
                  Execute cut-off on 5 wholesale orders in Factory A, generate Production Plan & Work Orders, issue raw materials via FEFO, and complete batch output.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  quickDemoLogin('USR-09');
                  setScenariosOpen(false);
                  navigate('/erp/sales/orders');
                }}
                className="px-3.5 py-2 text-xs font-medium text-white bg-[#1F6FEB] rounded-lg hover:bg-[#1a5fd0] whitespace-nowrap shrink-0"
              >
                Start as Sales Manager
              </button>
            </div>
          </div>

          <div className="p-4 border border-slate-200 rounded-xl bg-slate-50/70">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">2. FEFO Allocation, Expiry Block & Product Recall</h3>
                <p className="text-xs text-slate-600 mt-1">
                  Observe CAKE-LOT-A1 (2d left) auto-picked ahead of CAKE-LOT-A2 (6d left), trigger Expiry Violation Block on CAKE-LOT-EXP-01, and trace/recall contaminated flour lot RM-FLR-2026-8812.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  quickDemoLogin('USR-07');
                  setScenariosOpen(false);
                  navigate('/erp/inventory/fefo');
                }}
                className="px-3.5 py-2 text-xs font-medium text-white bg-[#1F6FEB] rounded-lg hover:bg-[#1a5fd0] whitespace-nowrap shrink-0"
              >
                Start as Warehouse Staff
              </button>
            </div>
          </div>

          <div className="p-4 border border-slate-200 rounded-xl bg-slate-50/70">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">3. Offline Driver POD Sync & Crate/Cash Ledger</h3>
                <p className="text-xs text-slate-600 mt-1">
                  Enable simulated offline mode as Ramesh Gowda, submit Proof of Delivery with damaged returns, cash, and crates, then reconnect to sync the queue into ERP ledgers.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  quickDemoLogin('USR-12');
                  setScenariosOpen(false);
                  navigate('/erp/dispatch/driver-pwa');
                }}
                className="px-3.5 py-2 text-xs font-medium text-white bg-[#1F6FEB] rounded-lg hover:bg-[#1a5fd0] whitespace-nowrap shrink-0"
              >
                Open Driver PWA
              </button>
            </div>
          </div>

          <div className="p-4 border border-slate-200 rounded-xl bg-slate-50/70">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">4. Multi-Facility Executive Dashboard</h3>
                <p className="text-xs text-slate-600 mt-1">
                  Log in as Business Owner, switch between All Facilities, Factory A (Bengaluru), and Factory B (Pune), and inspect real-time KPIs, P&L, and alerts.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  quickDemoLogin('USR-01');
                  setScenariosOpen(false);
                  navigate('/erp/dashboard');
                }}
                className="px-3.5 py-2 text-xs font-medium text-white bg-[#1F6FEB] rounded-lg hover:bg-[#1a5fd0] whitespace-nowrap shrink-0"
              >
                Open Owner Dashboard
              </button>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
};
