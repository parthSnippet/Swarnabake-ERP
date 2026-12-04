import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { useErp } from '../../contexts/ErpContext';
import { DataTable, TableColumn } from '../../components/common/DataTable';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { exportRecordsToCsv, formatINR, getDaysToExpiry } from '../../utils/formatters';

interface StockRow {
  id: string;
  code: string;
  name: string;
  kind: 'RM' | 'FG';
  category: string;
  facilityId: 'FAC-A' | 'FAC-B';
  availableQty: number;
  reservedQty: number;
  damagedQty: number;
  uom: string;
  stockValue: number;
  reorderLevel: number;
  stockStatus: 'Healthy' | 'Low Stock' | 'Out of Stock';
}

export const StockOverviewPage: React.FC<{ mode?: 'ALL' | 'RM' | 'FG' }> = ({ mode = 'ALL' }) => {
  const { state, activeFacility } = useErp();
  const [kindFilter, setKindFilter] = useState<'ALL' | 'RM' | 'FG'>(mode);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const rows: StockRow[] = useMemo(() => {
    const facilitiesToShow: ('FAC-A' | 'FAC-B')[] =
      activeFacility === 'ALL' ? ['FAC-A', 'FAC-B'] : [activeFacility];

    const list: StockRow[] = [];

    if (kindFilter === 'ALL' || kindFilter === 'RM') {
      state.rawMaterials.forEach((rm) => {
        facilitiesToShow.forEach((facId) => {
          const batches = state.batches.filter(
            (b) => b.itemId === rm.id && b.itemKind === 'RM' && b.facilityId === facId
          );
          const availableQty = batches
            .filter((b) => b.qualityStatus === 'Passed' && getDaysToExpiry(b.expiryDate) >= 0)
            .reduce((s, b) => s + b.availableQty, 0);
          const reservedQty = batches.reduce((s, b) => s + b.reservedQty, 0);
          const damagedQty = batches.reduce((s, b) => s + b.damagedQty, 0);
          const stockStatus: StockRow['stockStatus'] =
            availableQty <= 0 ? 'Out of Stock' : availableQty < rm.reorderLevel ? 'Low Stock' : 'Healthy';
          list.push({
            id: `${rm.id}-${facId}`,
            code: rm.code,
            name: rm.name,
            kind: 'RM',
            category: rm.category,
            facilityId: facId,
            availableQty: Number(availableQty.toFixed(2)),
            reservedQty,
            damagedQty,
            uom: rm.uom,
            stockValue: availableQty * rm.unitCost,
            reorderLevel: rm.reorderLevel,
            stockStatus,
          });
        });
      });
    }

    if (kindFilter === 'ALL' || kindFilter === 'FG') {
      state.products.forEach((prd) => {
        facilitiesToShow.forEach((facId) => {
          const batches = state.batches.filter(
            (b) => b.itemId === prd.id && b.itemKind === 'FG' && b.facilityId === facId
          );
          const availableQty = batches
            .filter((b) => b.qualityStatus === 'Passed' && getDaysToExpiry(b.expiryDate) >= 0)
            .reduce((s, b) => s + b.availableQty, 0);
          const reservedQty = batches.reduce((s, b) => s + b.reservedQty, 0);
          const damagedQty = batches.reduce((s, b) => s + b.damagedQty, 0);
          const reorder = 80;
          const stockStatus: StockRow['stockStatus'] =
            availableQty <= 0 ? 'Out of Stock' : availableQty < reorder ? 'Low Stock' : 'Healthy';
          list.push({
            id: `${prd.id}-${facId}`,
            code: prd.sku,
            name: prd.name,
            kind: 'FG',
            category: prd.category,
            facilityId: facId,
            availableQty,
            reservedQty,
            damagedQty,
            uom: prd.uom,
            stockValue: availableQty * prd.costPrice,
            reorderLevel: reorder,
            stockStatus,
          });
        });
      });
    }

    return list.filter((r) => statusFilter === 'ALL' || r.stockStatus === statusFilter);
  }, [state, activeFacility, kindFilter, statusFilter]);

  const columns: TableColumn<StockRow>[] = [
    {
      key: 'code',
      header: 'SKU / Code',
      sortable: true,
      sortValue: (r) => r.code,
      render: (r) => <span className="font-mono font-semibold text-slate-900">{r.code}</span>,
    },
    {
      key: 'name',
      header: 'Item Name',
      sortable: true,
      sortValue: (r) => r.name,
      render: (r) => (
        <div>
          <p className="font-medium text-slate-900">{r.name}</p>
          <p className="text-[11px] text-slate-500">
            {r.kind === 'RM' ? 'Raw / Pkg' : 'Finished Goods'} · {r.category}
          </p>
        </div>
      ),
    },
    {
      key: 'facility',
      header: 'Facility',
      render: (r) => <span className="font-mono text-xs">{r.facilityId}</span>,
    },
    {
      key: 'avail',
      header: 'Available',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.availableQty,
      render: (r) => (
        <span className="font-semibold text-slate-900">
          {r.availableQty} {r.uom}
        </span>
      ),
    },
    {
      key: 'reserved',
      header: 'Reserved',
      align: 'right',
      render: (r) => <span>{r.reservedQty}</span>,
    },
    {
      key: 'damaged',
      header: 'Damaged',
      align: 'right',
      render: (r) => <span className={r.damagedQty > 0 ? 'text-[#CF222E] font-medium' : 'text-slate-500'}>{r.damagedQty}</span>,
    },
    {
      key: 'value',
      header: 'Stock Value',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.stockValue,
      render: (r) => <span className="font-medium">{formatINR(r.stockValue)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <StatusBadge status={r.stockStatus} />,
    },
  ];

  const title =
    mode === 'RM'
      ? 'Raw & Packaging Materials Inventory'
      : mode === 'FG'
      ? 'Finished Goods Warehouse Stock'
      : 'I1 · Multi-Warehouse Stock Overview';

  return (
    <div>
      <PageHeader
        title={title}
        description="Real-time valid sellable/usable stock balances derived strictly from passed, non-expired batch ledgers."
        breadcrumbs={[{ label: 'Inventory & Warehouse' }, { label: title }]}
        actions={
          <button
            type="button"
            onClick={() =>
              exportRecordsToCsv(
                'swarnabake_stock_overview.csv',
                rows.map((r) => ({
                  Code: r.code,
                  Item: r.name,
                  Facility: r.facilityId,
                  Available: r.availableQty,
                  UOM: r.uom,
                  ValueINR: r.stockValue,
                  Status: r.stockStatus,
                }))
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        }
      />

      <DataTable
        data={rows}
        columns={columns}
        keyExtractor={(r) => r.id}
        searchPlaceholder="Search SKU, item name, or category..."
        searchFilter={(r, q) =>
          r.code.toLowerCase().includes(q) || r.name.toLowerCase().includes(q) || r.category.toLowerCase().includes(q)
        }
        filterSlot={
          <div className="flex flex-wrap items-center gap-2">
            {mode === 'ALL' && (
              <div className="inline-flex bg-white border border-slate-300 rounded-lg p-0.5">
                {(['ALL', 'RM', 'FG'] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setKindFilter(k)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md ${
                      kindFilter === k ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {k === 'ALL' ? 'All Items' : k === 'RM' ? 'Raw Materials' : 'Finished Goods'}
                  </button>
                ))}
              </div>
            )}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-xs bg-white border border-slate-300 rounded-lg px-2.5 py-1.5"
            >
              <option value="ALL">All Stock Statuses</option>
              <option value="Healthy">Healthy</option>
              <option value="Low Stock">Low Stock</option>
              <option value="Out of Stock">Out of Stock</option>
            </select>
          </div>
        }
      />
    </div>
  );
};
