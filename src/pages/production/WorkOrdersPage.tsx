import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckSquare, PackageCheck, Play } from 'lucide-react';
import { useErp } from '../../contexts/ErpContext';
import { WorkOrder } from '../../types/erp';
import { DataTable, TableColumn } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';

export const WorkOrdersPage: React.FC = () => {
  const {
    state,
    activeFacility,
    canDo,
    allocateWorkOrderMaterialsFefo,
    startWorkOrder,
  } = useErp();
  const navigate = useNavigate();

  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [selectedWoId, setSelectedWoId] = useState<string | null>(null);

  const canManage = canDo('work_orders', 'edit');

  const rows = useMemo(() => {
    return state.workOrders.filter(
      (wo) =>
        (activeFacility === 'ALL' || wo.facilityId === activeFacility) &&
        (statusFilter === 'ALL' || wo.status === statusFilter)
    );
  }, [state.workOrders, activeFacility, statusFilter]);

  const selectedWo = state.workOrders.find((w) => w.id === selectedWoId) ?? null;

  const columns: TableColumn<WorkOrder>[] = [
    {
      key: 'woNumber',
      header: 'Work Order',
      sortable: true,
      sortValue: (r) => r.woNumber,
      render: (r) => (
        <div>
          <p className="font-mono font-semibold text-slate-900">{r.woNumber}</p>
          <p className="text-[11px] text-slate-500">
            {r.facilityId} · {r.line}
          </p>
        </div>
      ),
    },
    {
      key: 'product',
      header: 'Finished Product',
      render: (r) => {
        const prd = state.products.find((p) => p.id === r.productId);
        return (
          <div>
            <p className="font-medium text-slate-900">{prd?.name}</p>
            <p className="font-mono text-[11px] text-slate-400">Batch: {r.batchNumber}</p>
          </div>
        );
      },
    },
    {
      key: 'planned',
      header: 'Planned',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.plannedQty,
      render: (r) => <span className="font-medium">{r.plannedQty}</span>,
    },
    {
      key: 'actual',
      header: 'Good Output',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.actualQty,
      render: (r) => <span className="font-semibold text-[#1A7F37]">{r.actualQty}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (r) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setSelectedWoId(r.id);
          }}
          className="px-2.5 py-1 text-xs font-semibold text-[#1F6FEB] bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100"
        >
          Open Job Card
        </button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="P3 · Manufacturing Work Orders"
        description="Issue raw materials via FEFO, release batches to baking lines, and inspect yield & wastage variances."
        breadcrumbs={[{ label: 'Production' }, { label: 'Work Orders' }]}
      />

      <DataTable
        data={rows}
        columns={columns}
        keyExtractor={(r) => r.id}
        searchPlaceholder="Search WO number or batch code..."
        searchFilter={(r, q) =>
          r.woNumber.toLowerCase().includes(q) ||
          r.batchNumber.toLowerCase().includes(q) ||
          (state.products.find((p) => p.id === r.productId)?.name.toLowerCase().includes(q) ?? false)
        }
        filterSlot={
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs bg-white border border-slate-300 rounded-lg px-2.5 py-1.5"
          >
            <option value="ALL">All Statuses</option>
            <option value="Material Allocation">Material Allocation</option>
            <option value="Ready for Production">Ready for Production</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>
        }
        onRowClick={(r) => setSelectedWoId(r.id)}
      />

      <Modal
        open={Boolean(selectedWo)}
        onClose={() => setSelectedWoId(null)}
        title={selectedWo ? `Work Order Job Card · ${selectedWo.woNumber}` : ''}
        subtitle={
          selectedWo
            ? `${selectedWo.facilityId} · ${selectedWo.line} · Target Batch ${selectedWo.batchNumber}`
            : undefined
        }
        maxWidthClass="max-w-3xl"
      >
        {selectedWo && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs">
              <div>
                <p className="text-slate-500">Product</p>
                <p className="font-semibold text-slate-900 mt-0.5">
                  {state.products.find((p) => p.id === selectedWo.productId)?.name}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Planned / Actual</p>
                <p className="font-bold text-slate-900 tabular-nums mt-0.5">
                  {selectedWo.plannedQty} / {selectedWo.actualQty}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Rejects / Wastage</p>
                <p className="font-semibold text-[#B35900] tabular-nums mt-0.5">
                  {selectedWo.rejectedQty} / {selectedWo.wastageQty}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Current Status</p>
                <div className="mt-1">
                  <StatusBadge status={selectedWo.status} />
                </div>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-semibold text-slate-900">Raw Material Issuance (FEFO)</h3>
                {canManage && selectedWo.status === 'Material Allocation' && (
                  <button
                    type="button"
                    onClick={() => allocateWorkOrderMaterialsFefo(selectedWo.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#1F6FEB] rounded-lg hover:bg-[#1a5fd0]"
                  >
                    <PackageCheck className="w-3.5 h-3.5" />
                    <span>Issue Materials via FEFO</span>
                  </button>
                )}
              </div>
              <div className="border border-slate-200 rounded-lg overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <th className="px-3 py-2">Material</th>
                      <th className="px-3 py-2 text-right">Required</th>
                      <th className="px-3 py-2 text-right">Issued</th>
                      <th className="px-3 py-2">FEFO Batch Lots</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedWo.materialAllocations.map((alloc) => {
                      const mat = state.rawMaterials.find((m) => m.id === alloc.materialId);
                      return (
                        <tr key={alloc.materialId}>
                          <td className="px-3 py-2 font-medium text-slate-900">{mat?.name ?? alloc.materialId}</td>
                          <td className="px-3 py-2 text-right tabular-nums">
                            {alloc.requiredQty} {mat?.uom}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums font-semibold">
                            {alloc.allocatedQty} {mat?.uom}
                          </td>
                          <td className="px-3 py-2 font-mono text-[11px] text-slate-600">
                            {alloc.batchAllocations.length > 0
                              ? alloc.batchAllocations.map((b) => `${b.batchNumber} (${b.qty})`).join(', ')
                              : 'Pending FEFO Issue'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-slate-200">
              {canManage && selectedWo.status === 'Ready for Production' && (
                <button
                  type="button"
                  onClick={() => startWorkOrder(selectedWo.id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1A7F37] rounded-lg hover:bg-emerald-800"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Start Baking Production</span>
                </button>
              )}
              {(selectedWo.status === 'In Progress' || selectedWo.status === 'Ready for Production') && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedWoId(null);
                    navigate('/erp/production/reporting');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1F6FEB] rounded-lg hover:bg-[#1a5fd0]"
                >
                  <CheckSquare className="w-3.5 h-3.5" />
                  <span>Report Output &amp; Complete WO</span>
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
