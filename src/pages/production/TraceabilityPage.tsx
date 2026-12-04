import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertOctagon, ArrowRight, Search } from 'lucide-react';
import { useErp } from '../../contexts/ErpContext';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { formatDateDDMMYYYY } from '../../utils/formatters';

export const TraceabilityPage: React.FC = () => {
  const { state, canDo } = useErp();
  const navigate = useNavigate();

  const [queryBatch, setQueryBatch] = useState('RM-FLR-2026-8812');

  const matchedBatch = useMemo(() => {
    const clean = queryBatch.trim().toLowerCase();
    return state.batches.find((b) => b.batchNumber.toLowerCase() === clean) ?? null;
  }, [state.batches, queryBatch]);

  const traceabilityTree = useMemo(() => {
    if (!matchedBatch) return null;

    if (matchedBatch.itemKind === 'RM') {
      const supplier = state.suppliers.find((s) => s.id === matchedBatch.supplierId);
      const grn = state.grns.find((g) => g.grnNumber === matchedBatch.grnRef);
      const downstreamFgBatches = state.batches.filter(
        (b) => b.itemKind === 'FG' && b.sourceMaterialBatchIds?.includes(matchedBatch.id)
      );
      const fgBatchNums = new Set(downstreamFgBatches.map((b) => b.batchNumber));
      const impactedDispatches = state.dispatches.filter((d) =>
        d.items.some((it) => fgBatchNums.has(it.batchNumber))
      );
      return {
        mode: 'FORWARD_FROM_RM' as const,
        rmBatches: [matchedBatch],
        supplier,
        grn,
        fgBatches: downstreamFgBatches,
        dispatches: impactedDispatches,
      };
    }

    // Backward + Forward from FG Batch
    const sourceRmBatches = state.batches.filter((b) =>
      matchedBatch.sourceMaterialBatchIds?.includes(b.id)
    );
    const impactedDispatches = state.dispatches.filter((d) =>
      d.items.some((it) => it.batchNumber === matchedBatch.batchNumber)
    );
    return {
      mode: 'TWO_WAY_FROM_FG' as const,
      rmBatches: sourceRmBatches,
      fgBatches: [matchedBatch],
      dispatches: impactedDispatches,
    };
  }, [matchedBatch, state]);

  return (
    <div>
      <PageHeader
        title="P5 · Two-Way Batch Traceability Tree"
        description="Execute sub-2-second FSSAI genealogy queries linking supplier raw material lots, work orders, finished goods batches, and customer deliveries."
        breadcrumbs={[{ label: 'Production & Quality' }, { label: 'Batch Traceability' }]}
      />

      <div className="bg-white border border-slate-200 rounded-xl p-5 mb-6">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={queryBatch}
              onChange={(e) => setQueryBatch(e.target.value)}
              placeholder="Enter Batch Number (e.g. RM-FLR-2026-8812 or CAKE-LOT-A1)"
              className="w-full pl-9 pr-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1F6FEB]/25"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {['RM-FLR-2026-8812', 'CAKE-LOT-A1', 'CAKE-LOT-A2', 'BISC-JEERA-A1'].map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => setQueryBatch(sample)}
                className="px-3 py-2 text-xs font-mono bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg"
              >
                {sample}
              </button>
            ))}
          </div>
        </div>
      </div>

      {!traceabilityTree ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <p className="text-sm font-semibold text-slate-800">No Matching Batch Found</p>
          <p className="text-xs text-slate-500 mt-1">Select one of the sample batch codes above or type an active batch number.</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
            <div>
              <p className="text-xs text-slate-500">
                {traceabilityTree.mode === 'FORWARD_FROM_RM'
                  ? 'Forward Traceability (Supplier Lot → Production → End Customers)'
                  : 'Two-Way Genealogy (Source Raw Lots ← Finished Batch → End Customers)'}
              </p>
              <h2 className="text-lg font-bold font-mono text-slate-900 mt-0.5">{matchedBatch?.batchNumber}</h2>
            </div>
            {canDo('product_recall', 'create') && (
              <button
                type="button"
                onClick={() => navigate(`/erp/quality/recall?batch=${encodeURIComponent(matchedBatch?.batchNumber ?? '')}`)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#CF222E] rounded-lg hover:bg-red-700"
              >
                <AlertOctagon className="w-3.5 h-3.5" />
                <span>Initiate Recall Simulation</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            {/* Stage 1: Raw Material Lots */}
            <div className="space-y-3">
              <p className="text-xs font-semibold text-slate-500">1. Source Raw Material Lots</p>
              {traceabilityTree.rmBatches.length === 0 ? (
                <p className="text-xs text-slate-500 p-4 border border-slate-200 rounded-lg">No linked RM lots recorded.</p>
              ) : (
                traceabilityTree.rmBatches.map((rmBatch) => {
                  const mat = state.rawMaterials.find((m) => m.id === rmBatch.itemId);
                  const sup = state.suppliers.find((s) => s.id === rmBatch.supplierId);
                  return (
                    <div key={rmBatch.id} className="p-4 border border-slate-200 rounded-xl bg-slate-50/70 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-slate-900">{rmBatch.batchNumber}</span>
                        <StatusBadge status={rmBatch.qualityStatus} />
                      </div>
                      <p className="text-xs font-medium text-slate-800">{mat?.name}</p>
                      <p className="text-[11px] text-slate-500">Supplier: {sup?.name ?? '—'}</p>
                      <p className="text-[11px] text-slate-500">
                        GRN: {rmBatch.grnRef ?? '—'} · Exp: {formatDateDDMMYYYY(rmBatch.expiryDate)}
                      </p>
                    </div>
                  );
                })
              )}
            </div>

            {/* Stage 2: Finished Goods Batches */}
            <div className="space-y-3">
              <p className="text-xs font-semibold text-slate-500">2. Finished Goods Batches</p>
              {traceabilityTree.fgBatches.length === 0 ? (
                <p className="text-xs text-slate-500 p-4 border border-slate-200 rounded-lg">No finished goods produced from this lot yet.</p>
              ) : (
                traceabilityTree.fgBatches.map((fg) => {
                  const prd = state.products.find((p) => p.id === fg.itemId);
                  return (
                    <div key={fg.id} className="p-4 border border-blue-200 rounded-xl bg-blue-50/40 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-[#1F6FEB]">{fg.batchNumber}</span>
                        <StatusBadge status={fg.qualityStatus} />
                      </div>
                      <p className="text-xs font-semibold text-slate-900">{prd?.name}</p>
                      <p className="text-[11px] text-slate-600">
                        Work Order: {fg.workOrderRef ?? '—'} · Facility: {fg.facilityId}
                      </p>
                      <p className="text-[11px] text-slate-600 tabular-nums">
                        Mfg: {formatDateDDMMYYYY(fg.manufacturingDate)} · Exp: {formatDateDDMMYYYY(fg.expiryDate)} · Avail: {fg.availableQty}
                      </p>
                    </div>
                  );
                })
              )}
            </div>

            {/* Stage 3: Customer Deliveries */}
            <div className="space-y-3">
              <p className="text-xs font-semibold text-slate-500">3. Impacted Delivery Notes &amp; Customers</p>
              {traceabilityTree.dispatches.length === 0 ? (
                <p className="text-xs text-slate-500 p-4 border border-slate-200 rounded-lg">
                  Batch remains in warehouse; zero customer dispatches recorded.
                </p>
              ) : (
                traceabilityTree.dispatches.map((disp) => {
                  const cust = state.customers.find((c) => c.id === disp.customerId);
                  return (
                    <div key={disp.id} className="p-4 border border-slate-200 rounded-xl bg-white space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-slate-900">
                          {disp.dnNumber} <ArrowRight className="w-3 h-3 inline text-slate-400" /> {disp.orderNumber}
                        </span>
                        <StatusBadge status={disp.deliveryStatus} />
                      </div>
                      <p className="text-xs font-semibold text-slate-900">{cust?.name}</p>
                      <p className="text-[11px] text-slate-500">
                        Route: {disp.routeName} · Driver: {disp.driverName}
                      </p>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
