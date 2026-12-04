import React, { useState } from 'react';
import { Truck } from 'lucide-react';
import { toast } from 'sonner';
import { useErp } from '../../contexts/ErpContext';
import { CrateTransaction, DispatchRecord, DriverCashSettlement } from '../../types/erp';
import { DataTable, TableColumn } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { formatDateDDMMYYYY, formatINR } from '../../utils/formatters';

type DispatchTab = 'board' | 'routes' | 'drivers' | 'crates' | 'settlement';

export const DispatchBoardPage: React.FC<{ initialTab: DispatchTab }> = ({ initialTab }) => {
  const { state, activeFacility, canDo, assignDriverToDispatch, settleDriverCash } = useErp();

  const [assignModal, setAssignModal] = useState<DispatchRecord | null>(null);
  const [driverId, setDriverId] = useState('USR-12');
  const [vehicleNo, setVehicleNo] = useState('KA-01-EA-4412');
  const [routeName, setRouteName] = useState('North Bengaluru');

  const [settleTarget, setSettleTarget] = useState<DriverCashSettlement | null>(null);
  const [actualHanded, setActualHanded] = useState(0);

  const scopedDispatches = state.dispatches.filter(
    (d) => activeFacility === 'ALL' || d.facilityId === activeFacility
  );

  if (initialTab === 'crates') {
    const cols: TableColumn<CrateTransaction>[] = [
      { key: 'date', header: 'Date', render: (r) => formatDateDDMMYYYY(r.date) },
      { key: 'dn', header: 'Delivery Note', render: (r) => <span className="font-mono font-semibold">{r.dnNumber}</span> },
      { key: 'cust', header: 'Customer', render: (r) => state.customers.find((c) => c.id === r.customerId)?.name ?? r.customerId },
      { key: 'driver', header: 'Driver', render: (r) => r.driverName },
      { key: 'out', header: 'Issued', align: 'right', render: (r) => <span className="font-semibold text-[#B35900]">{r.cratesIssued}</span> },
      { key: 'in', header: 'Returned', align: 'right', render: (r) => <span className="font-semibold text-[#1A7F37]">{r.cratesReturned}</span> },
    ];

    return (
      <div>
        <PageHeader
          title="Returnable Crate & Tray Ledger"
          description="Track plastic delivery crate issuance, collection, and active customer crate balances to prevent asset leakage."
          breadcrumbs={[{ label: 'Dispatch & Delivery' }, { label: 'Crate Management' }]}
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Total Crates Held by Customers</p>
            <p className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
              {state.customers.reduce((s, c) => s + c.activeCrateBalance, 0)}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Crates Issued Today</p>
            <p className="text-2xl font-bold text-[#B35900] tabular-nums mt-1">
              {state.crateTransactions.reduce((s, t) => s + t.cratesIssued, 0)}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Crates Collected Today</p>
            <p className="text-2xl font-bold text-[#1A7F37] tabular-nums mt-1">
              {state.crateTransactions.reduce((s, t) => s + t.cratesReturned, 0)}
            </p>
          </div>
        </div>

        <DataTable
          data={state.crateTransactions.filter((t) => activeFacility === 'ALL' || t.facilityId === activeFacility)}
          columns={cols}
          keyExtractor={(r) => r.id}
          searchPlaceholder="Search DN number or driver..."
          searchFilter={(r, q) => r.dnNumber.toLowerCase().includes(q) || r.driverName.toLowerCase().includes(q)}
        />
      </div>
    );
  }

  if (initialTab === 'settlement') {
    const cols: TableColumn<DriverCashSettlement>[] = [
      { key: 'num', header: 'Settlement #', render: (r) => <span className="font-mono font-semibold">{r.settlementNumber}</span> },
      { key: 'driver', header: 'Driver', render: (r) => r.driverName },
      { key: 'exp', header: 'Expected Cash', align: 'right', render: (r) => formatINR(r.expectedCash) },
      { key: 'act', header: 'Handed Over', align: 'right', render: (r) => formatINR(r.actualCashHanded) },
      { key: 'dig', header: 'Digital / UPI', align: 'right', render: (r) => formatINR(r.digitalTotal) },
      {
        key: 'diff',
        header: 'Variance',
        align: 'right',
        render: (r) => (
          <span className={`font-semibold ${r.difference < 0 ? 'text-[#CF222E]' : r.difference > 0 ? 'text-[#1F6FEB]' : 'text-[#1A7F37]'}`}>
            {formatINR(r.difference)}
          </span>
        ),
      },
      { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      {
        key: 'actBtn',
        header: 'Cashier Action',
        align: 'right',
        render: (r) =>
          canDo('cash_settlement', 'approve') && r.status !== 'Settled' ? (
            <button
              type="button"
              onClick={() => {
                setSettleTarget(r);
                setActualHanded(r.expectedCash);
              }}
              className="px-2.5 py-1 text-xs font-semibold text-white bg-[#1F6FEB] rounded"
            >
              Reconcile Handover
            </button>
          ) : (
            <span className="text-xs text-slate-400">{r.verifiedBy ?? '—'}</span>
          ),
      },
    ];

    return (
      <div>
        <PageHeader
          title="Driver Cash Settlement & Handover"
          description="Reconcile route cash collections from Driver PWA against cashier physical cash receipts."
          breadcrumbs={[{ label: 'Dispatch & Delivery' }, { label: 'Cash Settlement' }]}
        />
        <DataTable
          data={state.cashSettlements.filter((s) => activeFacility === 'ALL' || s.facilityId === activeFacility)}
          columns={cols}
          keyExtractor={(r) => r.id}
          searchPlaceholder="Search driver or settlement #..."
          searchFilter={(r, q) => r.driverName.toLowerCase().includes(q) || r.settlementNumber.toLowerCase().includes(q)}
        />
        <Modal
          open={Boolean(settleTarget)}
          onClose={() => setSettleTarget(null)}
          title={`Cashier Handover Reconciliation · ${settleTarget?.driverName ?? ''}`}
          maxWidthClass="max-w-md"
        >
          {settleTarget && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                settleDriverCash(settleTarget.id, actualHanded);
                setSettleTarget(null);
              }}
              className="space-y-4"
            >
              <p className="text-xs text-slate-600">
                Expected Cash from PODs: <strong className="text-slate-900">{formatINR(settleTarget.expectedCash)}</strong>
              </p>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Actual Physical Cash Received (₹)</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={actualHanded}
                  onChange={(e) => setActualHanded(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-bold border border-slate-300 rounded-lg tabular-nums"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setSettleTarget(null)} className="px-4 py-2 text-xs border border-slate-300 rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-[#1A7F37] rounded-lg">Confirm Settlement</button>
              </div>
            </form>
          )}
        </Modal>
      </div>
    );
  }

  // Dispatch Board / Routes / Drivers
  const cols: TableColumn<DispatchRecord>[] = [
    {
      key: 'dn',
      header: 'Delivery Note',
      render: (r) => (
        <div>
          <p className="font-mono font-bold text-slate-900">{r.dnNumber}</p>
          <p className="text-[11px] text-slate-500">Order: {r.orderNumber}</p>
        </div>
      ),
    },
    {
      key: 'cust',
      header: 'Customer & Route',
      render: (r) => {
        const cust = state.customers.find((c) => c.id === r.customerId);
        return (
          <div>
            <p className="font-medium text-slate-900">{cust?.name}</p>
            <p className="text-[11px] text-slate-500">
              {r.routeName} · Seq #{r.sequenceNo}
            </p>
          </div>
        );
      },
    },
    {
      key: 'driver',
      header: 'Driver & Vehicle',
      render: (r) => (
        <div>
          <p className="font-medium text-slate-800">{r.driverName}</p>
          <p className="font-mono text-[11px] text-slate-500">{r.vehicleNumber}</p>
        </div>
      ),
    },
    {
      key: 'wt',
      header: 'Load / Crates',
      align: 'right',
      render: (r) => (
        <span>
          {r.totalWeightKg} Kg · {r.cratesIssued} Crates
        </span>
      ),
    },
    { key: 'status', header: 'Delivery Status', render: (r) => <StatusBadge status={r.deliveryStatus} /> },
    {
      key: 'assign',
      header: 'Action',
      align: 'right',
      render: (r) =>
        canDo('dispatch_board', 'edit') && r.deliveryStatus !== 'Delivered' ? (
          <button
            type="button"
            onClick={() => {
              setAssignModal(r);
              setDriverId(r.driverId);
              setVehicleNo(r.vehicleNumber);
              setRouteName(r.routeName);
            }}
            className="px-2.5 py-1 text-xs font-medium text-[#1F6FEB] bg-blue-50 border border-blue-200 rounded"
          >
            Reassign Route
          </button>
        ) : (
          <span className="text-xs text-slate-400">—</span>
        ),
    },
  ];

  const pageHeading =
    initialTab === 'routes'
      ? 'Delivery Routes & Sequence Planner'
      : initialTab === 'drivers'
      ? 'Fleet & Driver Assignment'
      : 'L2 · Dispatch & Route Board';

  return (
    <div>
      <PageHeader
        title={pageHeading}
        description="Coordinate route manifests, vehicle payloads, driver assignments, and live POD statuses. GPS live-tracking is a future integration placeholder."
        breadcrumbs={[{ label: 'Dispatch & Delivery' }, { label: pageHeading }]}
        actions={
          <button
            type="button"
            onClick={() => toast.info('Simulated Manifest Print: Route trip sheet & delivery challans prepared.')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            <Truck className="w-3.5 h-3.5" />
            <span>Print Route Manifest (Demo)</span>
          </button>
        }
      />

      <DataTable
        data={scopedDispatches}
        columns={cols}
        keyExtractor={(r) => r.id}
        searchPlaceholder="Search DN, order, driver, or route..."
        searchFilter={(r, q) =>
          r.dnNumber.toLowerCase().includes(q) ||
          r.orderNumber.toLowerCase().includes(q) ||
          r.driverName.toLowerCase().includes(q) ||
          r.routeName.toLowerCase().includes(q)
        }
      />

      <Modal open={Boolean(assignModal)} onClose={() => setAssignModal(null)} title={`Assign Driver & Vehicle · ${assignModal?.dnNumber ?? ''}`} maxWidthClass="max-w-md">
        {assignModal && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              assignDriverToDispatch(assignModal.id, driverId, vehicleNo, routeName);
              setAssignModal(null);
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Driver</label>
              <select value={driverId} onChange={(e) => setDriverId(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg">
                <option value="USR-12">Ramesh Gowda (Route North)</option>
                <option value="EMP-042">Swapnil Kale (Pune West)</option>
                <option value="EMP-041">Sagar Mane (Chakan)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Vehicle Number</label>
              <input type="text" required value={vehicleNo} onChange={(e) => setVehicleNo(e.target.value)} className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Delivery Route</label>
              <input type="text" required value={routeName} onChange={(e) => setRouteName(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setAssignModal(null)} className="px-4 py-2 text-xs border border-slate-300 rounded-lg">Cancel</button>
              <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-[#1F6FEB] rounded-lg">Update Assignment</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
