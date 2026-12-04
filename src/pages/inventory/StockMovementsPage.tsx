import React, { useState } from 'react';
import { useErp } from '../../contexts/ErpContext';
import { StockMovement } from '../../types/erp';
import { DataTable, TableColumn } from '../../components/common/DataTable';
import { PageHeader } from '../../components/common/PageHeader';
import { formatDateTimeIN } from '../../utils/formatters';

export const StockMovementsPage: React.FC<{ mode: 'TRANSFER' | 'ADJUSTMENT' }> = ({ mode }) => {
  const { state, activeFacility, canDo, createStockMovement } = useErp();

  const eligibleBatches = state.batches.filter(
    (b) => (activeFacility === 'ALL' || b.facilityId === activeFacility) && b.availableQty > 0
  );

  const [selectedBatchId, setSelectedBatchId] = useState<string>(eligibleBatches[0]?.id ?? '');
  const selectedBatch = state.batches.find((b) => b.id === selectedBatchId) ?? eligibleBatches[0];
  const [qty, setQty] = useState<number>(10);
  const [movementType, setMovementType] = useState<StockMovement['movementType']>(
    mode === 'TRANSFER' ? 'Stock Transfer' : 'Stock Adjustment'
  );
  const [targetFacilityId, setTargetFacilityId] = useState<'FAC-A' | 'FAC-B'>(
    selectedBatch?.facilityId === 'FAC-A' ? 'FAC-B' : 'FAC-A'
  );
  const [reason, setReason] = useState(
    mode === 'TRANSFER' ? 'Inter-plant stock balancing via In-Transit virtual warehouse' : 'Physical damaged/spoilage write-off'
  );

  const canModify =
    mode === 'TRANSFER' ? canDo('stock_transfers', 'create') : canDo('stock_adjustment', 'create');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBatch) return;
    createStockMovement({
      facilityId: selectedBatch.facilityId,
      targetFacilityId: movementType === 'Stock Transfer' ? targetFacilityId : undefined,
      itemId: selectedBatch.itemId,
      itemKind: selectedBatch.itemKind,
      batchId: selectedBatch.id,
      qty,
      movementType,
      toWarehouse: movementType === 'Stock Transfer' ? 'TRANSIT' : movementType === 'Damaged / Scrap' ? 'REJ' : selectedBatch.warehouse,
      reason,
    });
  };

  const columns: TableColumn<StockMovement>[] = [
    {
      key: 'time',
      header: 'Timestamp',
      render: (r) => <span className="text-xs tabular-nums text-slate-600">{formatDateTimeIN(r.timestamp)}</span>,
    },
    {
      key: 'type',
      header: 'Movement Type',
      render: (r) => <span className="font-semibold text-slate-900">{r.movementType}</span>,
    },
    {
      key: 'batch',
      header: 'Batch / Ref',
      render: (r) => (
        <div>
          <p className="font-mono text-xs font-semibold">{r.batchNumber ?? '—'}</p>
          <p className="text-[11px] text-slate-500">{r.referenceDoc}</p>
        </div>
      ),
    },
    {
      key: 'route',
      header: 'Warehouse Path',
      render: (r) => (
        <span className="font-mono text-xs text-slate-700">
          {r.facilityId} ({r.fromWarehouse ?? 'EXT'} → {r.toWarehouse ?? 'OUT'}
          {r.targetFacilityId ? ` · ${r.targetFacilityId}` : ''})
        </span>
      ),
    },
    {
      key: 'qty',
      header: 'In / Out',
      align: 'right',
      render: (r) => (
        <span className="font-semibold tabular-nums">
          {r.qtyIn > 0 ? `+${r.qtyIn}` : `-${r.qtyOut}`}
        </span>
      ),
    },
    {
      key: 'reason',
      header: 'Audit Reason',
      render: (r) => <span className="text-xs text-slate-600">{r.reason ?? '—'}</span>,
    },
  ];

  return (
    <div>
      <PageHeader
        title={mode === 'TRANSFER' ? 'Inter-Facility Stock Transfers (In-Transit Ledger)' : 'Stock Adjustments & Damaged Write-Offs'}
        description={
          mode === 'TRANSFER'
            ? 'Double-entry transfers between Factory A and Factory B routed through the In-Transit Virtual Warehouse.'
            : 'Record audited stock write-offs, damaged quantities, and warehouse adjustments with mandatory reason codes.'
        }
        breadcrumbs={[{ label: 'Inventory & Warehouse' }, { label: mode === 'TRANSFER' ? 'Stock Transfers' : 'Stock Adjustment' }]}
      />

      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-5 mb-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Source Batch</label>
            <select
              value={selectedBatch?.id ?? ''}
              onChange={(e) => {
                setSelectedBatchId(e.target.value);
                const b = state.batches.find((bat) => bat.id === e.target.value);
                if (b) setTargetFacilityId(b.facilityId === 'FAC-A' ? 'FAC-B' : 'FAC-A');
              }}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              {eligibleBatches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.batchNumber} ({b.facilityId}, Avail: {b.availableQty})
                </option>
              ))}
            </select>
          </div>

          {mode === 'TRANSFER' ? (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Destination Facility</label>
              <select
                value={targetFacilityId}
                onChange={(e) => setTargetFacilityId(e.target.value as 'FAC-A' | 'FAC-B')}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                {state.facilities
                  .filter((f) => f.id !== selectedBatch?.facilityId)
                  .map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} (via TRANSIT)
                    </option>
                  ))}
              </select>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Adjustment Type</label>
              <select
                value={movementType}
                onChange={(e) => setMovementType(e.target.value as StockMovement['movementType'])}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="Stock Adjustment">Stock Adjustment (Deduction)</option>
                <option value="Damaged / Scrap">Damaged / Scrap (Move to REJ)</option>
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Quantity *</label>
            <input
              type="number"
              min={1}
              max={selectedBatch?.availableQty ?? 9999}
              required
              value={qty}
              onChange={(e) => setQty(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm font-bold border border-slate-300 rounded-lg tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Mandatory Reason *</label>
            <input
              type="text"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={!canModify || !selectedBatch}
          className="px-4 py-2 text-xs font-semibold text-white bg-[#1F6FEB] rounded-lg hover:bg-[#1a5fd0] disabled:opacity-50"
        >
          {mode === 'TRANSFER' ? 'Dispatch Inter-Facility Transfer' : 'Post Audited Stock Adjustment'}
        </button>
      </form>

      <DataTable
        data={state.stockMovements.filter((m) => activeFacility === 'ALL' || m.facilityId === activeFacility)}
        columns={columns}
        keyExtractor={(r) => r.id}
        searchPlaceholder="Search batch, reference doc, or movement type..."
        searchFilter={(r, q) =>
          (r.batchNumber ?? '').toLowerCase().includes(q) ||
          r.referenceDoc.toLowerCase().includes(q) ||
          r.movementType.toLowerCase().includes(q)
        }
      />
    </div>
  );
};
