import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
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
import { useErp } from '../../contexts/ErpContext';
import { KpiCard } from '../../components/common/KpiCard';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { classifyExpiryBucket, formatDateDDMMYYYY, formatINR, formatINRCompact, getDaysToExpiry } from '../../utils/formatters';

const CHART_COLORS = ['#1F6FEB', '#1A7F37', '#B35900', '#64748B', '#CF222E'];

export const DashboardRouter: React.FC = () => {
  const { state, currentUser, activeFacility, setActiveFacility } = useErp();
  const [dateRange, setDateRange] = useState<'today' | '7d' | '30d'>('30d');

  const role = currentUser?.role ?? 'OWNER';
  const scopeFilter = (facId: 'FAC-A' | 'FAC-B') => activeFacility === 'ALL' || activeFacility === facId;

  const filteredOrders = useMemo(
    () => state.salesOrders.filter((so) => scopeFilter(so.facilityId)),
    [state.salesOrders, activeFacility]
  );
  const filteredWos = useMemo(
    () => state.workOrders.filter((wo) => scopeFilter(wo.facilityId)),
    [state.workOrders, activeFacility]
  );
  const filteredBatches = useMemo(
    () => state.batches.filter((b) => scopeFilter(b.facilityId)),
    [state.batches, activeFacility]
  );
  const filteredInvoices = useMemo(
    () => state.invoices.filter((i) => scopeFilter(i.facilityId)),
    [state.invoices, activeFacility]
  );
  const filteredDispatches = useMemo(
    () => state.dispatches.filter((d) => scopeFilter(d.facilityId)),
    [state.dispatches, activeFacility]
  );

  // Live Operational KPIs computed from state
  const metrics = useMemo(() => {
    const orderTotal = filteredOrders.reduce((s, o) => s + o.grandTotal, 0);
    const rangeMultiplier = dateRange === 'today' ? 1 : dateRange === '7d' ? 6.4 : 26.5;
    const totalRevenue = orderTotal * rangeMultiplier * 0.45 + filteredInvoices.reduce((s, i) => s + i.grandTotal, 0);
    const totalPlanned = filteredWos.reduce((s, w) => s + w.plannedQty, 0);
    const totalProduced = filteredWos.reduce((s, w) => s + w.actualQty, 0);
    const totalWastage = filteredWos.reduce((s, w) => s + w.rejectedQty + w.wastageQty, 0);
    const efficiencyPct = totalPlanned > 0 ? Math.min(100, (totalProduced / totalPlanned) * 100) : 0;
    const wastagePct = totalProduced + totalWastage > 0 ? (totalWastage / (totalProduced + totalWastage)) * 100 : 0;
    const stockValuation = filteredBatches.reduce((s, b) => s + b.availableQty * b.unitCost, 0);
    const rmValuation = filteredBatches.filter((b) => b.itemKind === 'RM').reduce((s, b) => s + b.availableQty * b.unitCost, 0);
    const fgValuation = filteredBatches.filter((b) => b.itemKind === 'FG').reduce((s, b) => s + b.availableQty * b.unitCost, 0);
    const pendingDeliveries = filteredDispatches.filter((d) => d.deliveryStatus !== 'Delivered').length;
    const receivables = state.customers.reduce((s, c) => s + c.currentReceivables, 0);
    const nearExpiryCount = filteredBatches.filter(
      (b) => b.availableQty > 0 && getDaysToExpiry(b.expiryDate) >= 0 && getDaysToExpiry(b.expiryDate) <= 7
    ).length;
    const expiredCount = filteredBatches.filter((b) => b.availableQty > 0 && getDaysToExpiry(b.expiryDate) < 0).length;
    const lowStockMaterials = state.rawMaterials.filter((rm) => {
      const avail = filteredBatches
        .filter((b) => b.itemId === rm.id && b.itemKind === 'RM' && b.qualityStatus === 'Passed')
        .reduce((s, b) => s + b.availableQty, 0);
      return avail < rm.reorderLevel;
    });

    return {
      totalRevenue,
      totalProduced,
      totalPlanned,
      efficiencyPct,
      wastagePct,
      stockValuation,
      rmValuation,
      fgValuation,
      pendingDeliveries,
      receivables,
      nearExpiryCount,
      expiredCount,
      lowStockMaterials,
    };
  }, [filteredOrders, filteredWos, filteredBatches, filteredInvoices, filteredDispatches, state.customers, state.rawMaterials, dateRange]);

  const facilityComparisonData = useMemo(() => {
    return state.facilities.map((fac) => {
      const rev = state.salesOrders
        .filter((o) => o.facilityId === fac.id)
        .reduce((s, o) => s + o.grandTotal, 0);
      const prod = state.workOrders
        .filter((w) => w.facilityId === fac.id)
        .reduce((s, w) => s + w.actualQty, 0);
      const stock = state.batches
        .filter((b) => b.facilityId === fac.id)
        .reduce((s, b) => s + b.availableQty * b.unitCost, 0);
      return {
        facility: fac.id === 'FAC-A' ? 'Factory A (BLR)' : 'Factory B (PNQ)',
        OrdersValue: Math.round(rev),
        ProducedUnits: prod,
        StockLakhs: Number((stock / 100000).toFixed(2)),
      };
    });
  }, [state]);

  const trendData = useMemo(() => {
    const scale = activeFacility === 'ALL' ? 1 : activeFacility === 'FAC-A' ? 0.58 : 0.42;
    return [
      { day: '28 Nov', revenue: Math.round(182000 * scale), target: 820 * scale, actual: 790 * scale },
      { day: '29 Nov', revenue: Math.round(196000 * scale), target: 850 * scale, actual: 835 * scale },
      { day: '30 Nov', revenue: Math.round(210000 * scale), target: 900 * scale, actual: 880 * scale },
      { day: '01 Dec', revenue: Math.round(224000 * scale), target: 920 * scale, actual: 910 * scale },
      { day: '02 Dec', revenue: Math.round(205000 * scale), target: 900 * scale, actual: 870 * scale },
      { day: '03 Dec', revenue: Math.round(238000 * scale), target: 950 * scale, actual: 942 * scale },
      { day: '04 Dec', revenue: Math.round((filteredOrders.reduce((s, o) => s + o.grandTotal, 0) + 95000) * 1), target: Math.round(980 * scale), actual: Math.round(metrics.totalProduced || 890 * scale) },
    ];
  }, [activeFacility, filteredOrders, metrics.totalProduced]);

  const categoryDistribution = useMemo(() => {
    const counts: Record<string, number> = { Cakes: 0, Biscuits: 0, Toast: 0, 'Other Bakery': 0 };
    filteredOrders.forEach((so) => {
      so.lines.forEach((l) => {
        const prd = state.products.find((p) => p.id === l.productId);
        if (prd) counts[prd.category] += l.quantity * l.unitPrice;
      });
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value: Math.round(value) }));
  }, [filteredOrders, state.products]);

  const headerActions = (
    <div className="flex flex-wrap items-center gap-2">
      {currentUser?.facilityScope === 'ALL' && (
        <div className="inline-flex bg-slate-100 p-1 rounded-lg border border-slate-200">
          {(['ALL', 'FAC-A', 'FAC-B'] as const).map((fac) => (
            <button
              key={fac}
              type="button"
              onClick={() => setActiveFacility(fac)}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                activeFacility === fac ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {fac === 'ALL' ? 'All Facilities' : fac === 'FAC-A' ? 'Factory A' : 'Factory B'}
            </button>
          ))}
        </div>
      )}
      <select
        aria-label="Dashboard range"
        value={dateRange}
        onChange={(e) => setDateRange(e.target.value as 'today' | '7d' | '30d')}
        className="text-xs font-medium bg-white border border-slate-300 rounded-lg px-3 py-1.5"
      >
        <option value="today">Today (04-12-2026)</option>
        <option value="7d">Last 7 Days</option>
        <option value="30d">Last 30 Days</option>
      </select>
    </div>
  );

  // D5: Inventory Manager Dashboard
  if (role === 'INVENTORY_MANAGER' || role === 'WAREHOUSE_STAFF') {
    const expiryWatchlist = filteredBatches
      .filter((b) => b.availableQty > 0 && getDaysToExpiry(b.expiryDate) <= 30)
      .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));

    return (
      <div>
        <PageHeader
          title="D5 · Inventory & FEFO Control Dashboard"
          description="Live raw material, finished goods valuation, shelf-life watchlist, and pending GRN inspections."
          breadcrumbs={[{ label: 'Overview' }, { label: 'Inventory Dashboard' }]}
          actions={headerActions}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <KpiCard label="Total Stock Valuation" value={formatINRCompact(metrics.stockValuation)} detail="All active warehouses" tone="info" to="/erp/inventory/stock" />
          <KpiCard label="Raw Material Value" value={formatINRCompact(metrics.rmValuation)} detail={`Low stock alerts: ${metrics.lowStockMaterials.length}`} to="/erp/inventory/raw-materials" />
          <KpiCard label="Near-Expiry Batches (≤7d)" value={String(metrics.nearExpiryCount)} detail="Prioritize via FEFO picking" tone="warning" to="/erp/inventory/fefo" />
          <KpiCard label="Expired Stock Lots" value={String(metrics.expiredCount)} detail="Blocked from allocation" tone="danger" to="/erp/inventory/batches" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-slate-900">Batch Expiry Watchlist (≤ 30 Days)</h2>
              <Link to="/erp/inventory/batches" className="text-xs font-medium text-[#1F6FEB] hover:underline">
                Open Batch Registry
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3">Batch Code</th>
                    <th className="py-2 pr-3">Item</th>
                    <th className="py-2 pr-3 text-right">Avail Qty</th>
                    <th className="py-2 pr-3">Expiry</th>
                    <th className="py-2">Bucket</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {expiryWatchlist.slice(0, 7).map((b) => {
                    const item =
                      b.itemKind === 'FG'
                        ? state.products.find((p) => p.id === b.itemId)
                        : state.rawMaterials.find((m) => m.id === b.itemId);
                    return (
                      <tr key={b.id}>
                        <td className="py-2.5 pr-3 font-mono font-medium text-slate-900">{b.batchNumber}</td>
                        <td className="py-2.5 pr-3 text-slate-700 truncate max-w-[180px]">{item?.name ?? b.itemId}</td>
                        <td className="py-2.5 pr-3 text-right tabular-nums">{b.availableQty}</td>
                        <td className="py-2.5 pr-3 tabular-nums">{formatDateDDMMYYYY(b.expiryDate)}</td>
                        <td className="py-2.5">
                          <StatusBadge status={classifyExpiryBucket(b.expiryDate)} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5">
            <h2 className="text-base font-semibold text-slate-900 mb-4">Stock Distribution &amp; Reorder Alerts</h2>
            <div className="space-y-3">
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-800">Finished Goods Stock Value</p>
                  <p className="text-xs text-slate-500">Ready in FG &amp; Cold Stores</p>
                </div>
                <span className="text-sm font-bold tabular-nums text-slate-900">{formatINR(metrics.fgValuation)}</span>
              </div>
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-800">Pending IQC Quarantine Batches</p>
                  <p className="text-xs text-slate-500">Awaiting quality release</p>
                </div>
                <span className="text-sm font-bold tabular-nums text-[#B35900]">
                  {filteredBatches.filter((b) => b.qualityStatus === 'Pending IQC').length}
                </span>
              </div>
              <div className="pt-2">
                <p className="text-xs font-semibold text-slate-700 mb-2">Materials Below Reorder Level</p>
                {metrics.lowStockMaterials.length === 0 ? (
                  <p className="text-xs text-[#1A7F37]">All raw material stocks above reorder thresholds.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {metrics.lowStockMaterials.slice(0, 4).map((m) => (
                      <li key={m.id} className="text-xs flex items-center justify-between text-slate-700">
                        <span>{m.name}</span>
                        <span className="font-mono text-[#CF222E]">ROP: {m.reorderLevel} {m.uom}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // D4: Production Manager Dashboard
  if (role === 'PRODUCTION_MANAGER' || role === 'PRODUCTION_SUPERVISOR') {
    return (
      <div>
        <PageHeader
          title="D4 · Production Operations Dashboard"
          description="Daily batch targets, active baking lines, raw material readiness, and yield/wastage monitoring."
          breadcrumbs={[{ label: 'Overview' }, { label: 'Production Dashboard' }]}
          actions={headerActions}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <KpiCard label="Daily Planned Target" value={`${metrics.totalPlanned} Units`} detail="Across scheduled WOs" to="/erp/production/planning" />
          <KpiCard label="Actual Good Output" value={`${metrics.totalProduced} Units`} detail={`Efficiency: ${metrics.efficiencyPct.toFixed(1)}%`} tone="success" to="/erp/production/work-orders" />
          <KpiCard label="Pending / Active WOs" value={String(filteredWos.filter((w) => w.status !== 'Completed' && w.status !== 'Cancelled').length)} detail="Requires material issue or completion" tone="info" to="/erp/production/work-orders" />
          <KpiCard label="Process Wastage & Rejects" value={`${metrics.wastagePct.toFixed(1)}%`} detail="Target norm: < 4.5%" tone={metrics.wastagePct > 4.5 ? 'danger' : 'neutral'} to="/erp/production/reporting" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
            <h2 className="text-base font-semibold text-slate-900 mb-4">Active Work Order Schedule</h2>
            <div className="space-y-3">
              {filteredWos.map((wo) => {
                const prd = state.products.find((p) => p.id === wo.productId);
                return (
                  <div key={wo.id} className="p-3.5 border border-slate-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-900">{wo.woNumber}</span>
                        <span className="text-xs text-slate-500">· {wo.line}</span>
                      </div>
                      <p className="text-sm font-medium text-slate-800 mt-0.5">{prd?.name}</p>
                      <p className="text-xs text-slate-500">
                        Planned: {wo.plannedQty} · Output: {wo.actualQty} · Batch: {wo.batchNumber}
                      </p>
                    </div>
                    <StatusBadge status={wo.status} />
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5">
            <h2 className="text-base font-semibold text-slate-900 mb-4">7-Day Target vs Actual Output</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="target" name="Target Units" fill="#94A3B8" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="actual" name="Actual Output" fill="#1F6FEB" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // D1 (Owner), D2 (GM), D3 (Facility Manager) & Consolidated Executive View
  const dashboardTitle =
    role === 'OWNER'
      ? 'D1 · Consolidated Business Owner Dashboard'
      : role === 'GENERAL_MANAGER'
      ? 'D2 · General Manager Operations Dashboard'
      : role === 'FACILITY_MANAGER'
      ? 'D3 · Facility Operations Dashboard'
      : 'Operational Overview Dashboard';

  return (
    <div>
      <PageHeader
        title={dashboardTitle}
        description="Real-time operational visibility across order intake, manufacturing efficiency, FEFO stock health, dispatch, and receivables."
        breadcrumbs={[{ label: 'Overview' }, { label: 'Executive Dashboard' }]}
        actions={headerActions}
      />

      {/* 8 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KpiCard label="Projected / Period Revenue" value={formatINRCompact(metrics.totalRevenue)} detail={`${filteredOrders.length} active sales orders`} tone="info" to="/erp/sales/orders" />
        <KpiCard label="Production Output" value={`${metrics.totalProduced} Units`} detail={`Target completion: ${metrics.efficiencyPct.toFixed(1)}%`} tone="success" to="/erp/production/work-orders" />
        <KpiCard label="Inventory Valuation" value={formatINRCompact(metrics.stockValuation)} detail={`${metrics.nearExpiryCount} batches expiring ≤7d`} tone={metrics.nearExpiryCount > 0 ? 'warning' : 'neutral'} to="/erp/inventory/stock" />
        <KpiCard label="Wastage & Rejection Rate" value={`${metrics.wastagePct.toFixed(2)}%`} detail="Recipe & oven variance norm <4.5%" tone={metrics.wastagePct > 4.5 ? 'danger' : 'neutral'} to="/erp/production/reporting" />
        <KpiCard label="Pending Dispatches" value={String(metrics.pendingDeliveries)} detail="In-transit or staged for route" to="/erp/dispatch/board" />
        <KpiCard label="AR Receivables" value={formatINRCompact(metrics.receivables)} detail="Across 40 customer accounts" to="/erp/finance/dashboard" />
        <KpiCard label="Low-Stock RM Alerts" value={String(metrics.lowStockMaterials.length)} detail="Below dynamic reorder point" tone={metrics.lowStockMaterials.length > 0 ? 'warning' : 'success'} to="/erp/procurement/requests" />
        <KpiCard label="Gross Margin Benchmark" value="37.4%" detail="Net of raw material & packaging BOM" tone="success" to="/erp/reports" />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Daily Revenue Trend (INR)</h2>
              <p className="text-xs text-slate-500">Scoped to {activeFacility === 'ALL' ? 'Both Facilities' : activeFacility}</p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
                <Tooltip formatter={(val) => formatINR(Number(val ?? 0))} />
                <Line type="monotone" dataKey="revenue" name="Daily Sales (₹)" stroke="#1F6FEB" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="text-base font-semibold text-slate-900 mb-1">Facility-Wise Comparison</h2>
          <p className="text-xs text-slate-500 mb-4">Order intake value (₹) &amp; produced output across Plant A and Plant B</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={facilityComparisonData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="facility" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="OrdersValue" name="Order Value (₹)" fill="#1F6FEB" radius={[4, 4, 0, 0]} />
                <Bar dataKey="ProducedUnits" name="Produced Units" fill="#1A7F37" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Category Mix + Operational Alerts & Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
          <h2 className="text-base font-semibold text-slate-900 mb-1">Product Category Mix</h2>
          <p className="text-xs text-slate-500 mb-3">Sales order value share by bakery line</p>
          <div className="h-64 flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={categoryDistribution} dataKey="value" nameKey="name" innerRadius={50} outerRadius={82} paddingAngle={2}>
                  {categoryDistribution.map((entry, idx) => (
                    <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(val) => formatINR(Number(val ?? 0))} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
          <h2 className="text-base font-semibold text-slate-900 mb-3">Operational Action Alerts</h2>
          <div className="space-y-2.5 text-xs flex-1 flex flex-col justify-between">
            <div className="space-y-2.5">
              <Link to="/erp/inventory/batches" className="block p-3 rounded-lg border border-red-200 bg-red-50/70 hover:bg-red-50 transition-colors">
                <p className="font-semibold text-[#CF222E]">{metrics.expiredCount} Expired Batch(es) Detected</p>
                <p className="text-slate-600 mt-0.5">Blocked by FEFO engine. Review for scrap transfer.</p>
              </Link>
              <Link to="/erp/inventory/fefo" className="block p-3 rounded-lg border border-amber-200 bg-amber-50/70 hover:bg-amber-50 transition-colors">
                <p className="font-semibold text-[#B35900]">{metrics.nearExpiryCount} Batch(es) Expiring Within 7 Days</p>
                <p className="text-slate-600 mt-0.5">Auto-prioritized for immediate route dispatch.</p>
              </Link>
              <Link to="/erp/procurement/requests" className="block p-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 transition-colors">
                <p className="font-semibold text-slate-900">
                  {state.purchaseOrders.filter((p) => p.status !== 'Fully Received' && p.status !== 'Closed').length} Open Purchase Order(s)
                </p>
                <p className="text-slate-600 mt-0.5">Track incoming raw material deliveries &amp; GRNs.</p>
              </Link>
            </div>
            <Link
              to="/erp/quality/recall"
              className="block p-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors"
            >
              <p className="font-semibold text-slate-900">
                {state.recalls.filter((r) => r.status === 'Active Recall').length} Active Product Recall(s)
              </p>
              <p className="text-slate-600 mt-0.5">Run two-way lot genealogy &amp; quarantine checks.</p>
            </Link>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-slate-900">Recent ERP Activity</h2>
            <Link to="/erp/settings/audit-logs" className="text-xs font-medium text-[#1F6FEB] hover:underline whitespace-nowrap">
              View All
            </Link>
          </div>
          <div className="space-y-3 flex-1">
            {state.activityLogs.slice(0, 5).map((log) => (
              <div key={log.id} className="pb-2.5 border-b border-slate-100 last:border-0 last:pb-0">
                <p className="text-xs font-semibold text-slate-900">{log.action}</p>
                <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{log.details}</p>
                <p className="text-[11px] text-slate-400 mt-1">
                  {log.userName} · {log.module}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
