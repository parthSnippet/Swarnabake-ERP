import React, { useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useErp } from '../../contexts/ErpContext';
import { InventoryBatch } from '../../types/erp';
import { DataTable, TableColumn } from '../../components/common/DataTable';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { classifyExpiryBucket, ExpiryBucket, formatDateDDMMYYYY, getDaysToExpiry } from '../../utils/formatters';

export const BatchManagementPage: React.FC = () => {
  const { state, activeFacility, canDo, createStockMovement } = useErp();
  const [bucketFilter, setBucketFilter] = useState<'ALL' | ExpiryBucket>('ALL');

  const canWriteOff = canDo('batch_management', 'edit');

  const rows = useMemo(() => {
    return state.batches
      .filter((b) => activeFacility === 'ALL' || b.facilityId === activeFacility)
      .filter((b) => bucketFilter === 'ALL' || classifyExpiryBucket(b.expiryDate) === bucketFilter)
      .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
  }, [state.batches, activeFacility, bucketFilter]);

  const bucketCounts = useMemo(() => {
    const scoped = state.batches.filter((b) => (activeFacility === 'ALL' || b.facilityId === activeFacility) && b.availableQty > 0);
    return {
      Expired: scoped.filter((b) => classifyExpiryBucket(b.expiryDate) === 'Expired').length,
      Today: scoped.filter((b) => classifyExpiryBucket(b.expiryDate) === 'Today').length,
      'Within 7 Days': scoped.filter((b) => classifyExpiryBucket(b.expiryDate) === 'Within 7 Days').length,
      'Within 15 Days': scoped.filter((b) => classifyExpiryBucket(b.expiryDate) === 'Within 15 Days').length,
      'Within 30 Days': scoped.filter((b) => classifyExpiryBucket(b.expiryDate) === 'Within 30 Days').length,
    };
  }, [state.batches, activeFacility]);

  const columns: TableColumn<InventoryBatch>[] = [
    {
      key: 'batchNumber',
      header: 'Batch Number',
      sortable: true,
      sortValue: (r) => r.batchNumber,
      render: (r) => (
        <div>
          <p className="font-mono font-bold text-slate-900">{r.batchNumber}</p>
          <p className="text-[11px] text-slate-500">
            {r.facilityId} · Wh: {r.warehouse}
          </p>
        </div>
      ),
    },
    {
      key: 'item',
      header: 'Item',
      render: (r) => {
        const item =
          r.itemKind === 'FG'
            ? state.products.find((p) => p.id === r.itemId)
            : state.rawMaterials.find((m) => m.id === r.itemId);
        return (
          <div>
            <p className="font-medium text-slate-900">{item?.name ?? r.itemId}</p>
            <p className="text-[11px] text-slate-500">{r.grnRef ?? r.workOrderRef ?? 'Manual Lot'}</p>
          </div>
        );
      },
    },
    {
      key: 'mfg',
      header: 'Mfg / Expiry',
      sortable: true,
      sortValue: (r) => r.expiryDate,
      render: (r) => {
        const days = getDaysToExpiry(r.expiryDate);
        return (
          <div className="tabular-nums">
            <p className="text-slate-900 font-medium">Exp: {formatDateDDMMYYYY(r.expiryDate)}</p>
            <p className={`text-[11px] ${days < 0 ? 'text-[#CF222E] font-semibold' : days <= 7 ? 'text-[#B35900]' : 'text-slate-500'}`}>
              {days < 0 ? `Expired ${Math.abs(days)}d ago` : days === 0 ? 'Expires Today' : `${days}d remaining`}
            </p>
          </div>
        );
      },
    },
    {
      key: 'qty',
      header: 'Avail / Resv',
      align: 'right',
      render: (r) => (
        <span className="font-semibold">
          {r.availableQty} / {r.reservedQty}
        </span>
      ),
    },
    {
      key: 'qc',
      header: 'Quality & Expiry State',
      render: (r) => (
        <div className="flex flex-col gap-1 items-start">
          <StatusBadge status={r.qualityStatus} />
          <StatusBadge status={classifyExpiryBucket(r.expiryDate)} />
        </div>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      align: 'right',
      render: (r) =>
        canWriteOff && r.availableQty > 0 && getDaysToExpiry(r.expiryDate) <= 0 ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              createStockMovement({
                facilityId: r.facilityId,
                itemId: r.itemId,
                itemKind: r.itemKind,
                batchId: r.id,
                qty: r.availableQty,
                movementType: 'Damaged / Scrap',
                toWarehouse: 'REJ',
                reason: 'Expired lot scrap write-off from Batch Watchlist',
              });
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#CF222E] bg-red-50 border border-red-200 rounded-md hover:bg-red-100"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Scrap Lot</span>
          </button>
        ) : (
          <span className="text-xs text-slate-400">—</span>
        ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="I2 · Batch Registry & Expiry Watchlist"
        description="Monitor batch shelf-life buckets, quality release flags, and write off expired inventory."
        breadcrumbs={[{ label: 'Inventory & Warehouse' }, { label: 'Batch Management' }]}
      />

      <div className="flex flex-wrap items-center gap-2 mb-5">
        {(
          [
            ['ALL', 'All Batches'],
            ['Expired', `Expired (${bucketCounts.Expired})`],
            ['Today', `Expiring Today (${bucketCounts.Today})`],
            ['Within 7 Days', `Within 7 Days (${bucketCounts['Within 7 Days']})`],
            ['Within 15 Days', `Within 15 Days (${bucketCounts['Within 15 Days']})`],
            ['Within 30 Days', `Within 30 Days (${bucketCounts['Within 30 Days']})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setBucketFilter(key)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
              bucketFilter === key
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <DataTable
        data={rows}
        columns={columns}
        keyExtractor={(r) => r.id}
        searchPlaceholder="Search batch number, item, or GRN..."
        searchFilter={(r, q) =>
          r.batchNumber.toLowerCase().includes(q) ||
          (r.grnRef ?? '').toLowerCase().includes(q) ||
          (r.workOrderRef ?? '').toLowerCase().includes(q)
        }
      />
    </div>
  );
};
