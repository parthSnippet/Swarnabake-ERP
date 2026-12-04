import React, { useMemo, useState } from 'react';
import { AlertOctagon, CheckCircle2, ShieldAlert } from 'lucide-react';
import { useErp } from '../../contexts/ErpContext';
import { Modal } from '../../components/common/Modal';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { formatDateDDMMYYYY, formatDateTimeIN, getDaysToExpiry } from '../../utils/formatters';

export const FefoAllocationPage: React.FC = () => {
  const { state, activeFacility, canDo, allocateFefoStock, attemptManualBatchPick } = useErp();

  const defaultFac: 'FAC-A' | 'FAC-B' = activeFacility === 'FAC-B' ? 'FAC-B' : 'FAC-A';
  const [facilityId, setFacilityId] = useState<'FAC-A' | 'FAC-B'>(defaultFac);
  const [selectedProductId, setSelectedProductId] = useState<string>('PRD-01');
  const [requiredQty, setRequiredQty] = useState<number>(80);
  const [minShelfLifeDays, setMinShelfLifeDays] = useState<number>(2);
  const [referenceNo, setReferenceNo] = useState<string>('DN-9015');
  const [expiryBlockModal, setExpiryBlockModal] = useState<{ open: boolean; message: string; batchNumber: string }>({
    open: false,
    message: '',
    batchNumber: '',
  });

  const canAllocate = canDo('fefo_allocation', 'create');

  const candidateBatches = useMemo(() => {
    return state.batches
      .filter((b) => b.facilityId === facilityId && b.itemId === selectedProductId && b.itemKind === 'FG')
      .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
  }, [state.batches, facilityId, selectedProductId]);

  const fefoPreviewPlan = useMemo(() => {
    let rem = requiredQty;
    const plan: { batchId: string; batchNumber: string; qty: number; expiryDate: string; daysLeft: number }[] = [];
    for (const b of candidateBatches) {
      if (rem <= 0) break;
      const daysLeft = getDaysToExpiry(b.expiryDate);
      if (b.qualityStatus === 'Passed' && b.availableQty > 0 && daysLeft >= minShelfLifeDays) {
        const take = Math.min(b.availableQty, rem);
        plan.push({ batchId: b.id, batchNumber: b.batchNumber, qty: take, expiryDate: b.expiryDate, daysLeft });
        rem -= take;
      }
    }
    return { plan, shortfall: Math.max(0, rem) };
  }, [candidateBatches, requiredQty, minShelfLifeDays]);

  const handleConfirmFefo = () => {
    allocateFefoStock({
      facilityId,
      itemId: selectedProductId,
      itemKind: 'FG',
      requiredQty,
      minRemainingDays: minShelfLifeDays,
      referenceType: 'Delivery Note',
      referenceNo,
    });
  };

  const handleTestManualOverride = (batchId: string, batchNumber: string) => {
    const res = attemptManualBatchPick(batchId, minShelfLifeDays);
    if (!res.ok) {
      setExpiryBlockModal({ open: true, message: res.message, batchNumber });
    }
  };

  return (
    <div>
      <PageHeader
        title="I3 · FEFO (First-Expiry-First-Out) Picking & Allocation"
        description="Automatically allocates earliest valid expiring batches while enforcing customer minimum remaining shelf-life rules and blocking expired/recalled stock."
        breadcrumbs={[{ label: 'Inventory & Warehouse' }, { label: 'FEFO Allocation' }]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        {/* Left: Picking Request Parameters */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Allocation Request</h2>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Facility</label>
              <select
                value={facilityId}
                disabled={activeFacility !== 'ALL'}
                onChange={(e) => setFacilityId(e.target.value as 'FAC-A' | 'FAC-B')}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white disabled:bg-slate-100"
              >
                {state.facilities.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.id} — {f.city}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Delivery / Order Ref</label>
              <input
                type="text"
                value={referenceNo}
                onChange={(e) => setReferenceNo(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Finished Product SKU</label>
            <select
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              {state.products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.sku} — {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Required Pick Qty</label>
              <input
                type="number"
                min={1}
                value={requiredQty}
                onChange={(e) => setRequiredQty(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-bold border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Min Shelf-Life (Days)</label>
              <input
                type="number"
                min={0}
                value={minShelfLifeDays}
                onChange={(e) => setMinShelfLifeDays(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-bold border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
          </div>

          {/* FEFO Recommendation Box */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <p className="text-xs font-semibold text-slate-800">System FEFO Pick Sequence Preview</p>
            {fefoPreviewPlan.plan.length === 0 ? (
              <p className="text-xs text-[#CF222E]">No eligible batches satisfy the shelf-life threshold.</p>
            ) : (
              <ul className="space-y-1.5">
                {fefoPreviewPlan.plan.map((p, idx) => (
                  <li key={p.batchId} className="text-xs flex items-center justify-between text-slate-800">
                    <span className="font-mono font-semibold">
                      {idx + 1}. {p.batchNumber}
                    </span>
                    <span className="tabular-nums">
                      <strong>{p.qty}</strong> units · {p.daysLeft}d left
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {fefoPreviewPlan.shortfall > 0 && (
              <p className="text-xs font-semibold text-[#CF222E]">
                Shortfall: {fefoPreviewPlan.shortfall} units (Expired/blocked lots excluded)
              </p>
            )}
          </div>

          <button
            type="button"
            disabled={!canAllocate || fefoPreviewPlan.shortfall > 0 || fefoPreviewPlan.plan.length === 0}
            onClick={handleConfirmFefo}
            className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-[#1F6FEB] rounded-lg hover:bg-[#1a5fd0] disabled:opacity-50"
          >
            Confirm FEFO Pick Allocation
          </button>
        </div>

        {/* Right: Batch Candidate Evaluation Table */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="text-base font-semibold text-slate-900 mb-1">Available &amp; Restricted Batches for SKU</h2>
          <p className="text-xs text-slate-500 mb-4">
            Sorted strictly by earliest expiry date. Attempt selecting an expired or blocked lot to verify the Expiry Violation Block.
          </p>

          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="px-3 py-2.5">Batch Code</th>
                  <th className="px-3 py-2.5">Expiry Date</th>
                  <th className="px-3 py-2.5 text-right">Available</th>
                  <th className="px-3 py-2.5">Compliance Status</th>
                  <th className="px-3 py-2.5 text-right">Manual Pick Test</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {candidateBatches.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                      No batches found for this SKU in {facilityId}.
                    </td>
                  </tr>
                ) : (
                  candidateBatches.map((b) => {
                    const days = getDaysToExpiry(b.expiryDate);
                    const isExpired = days < 0;
                    const isBlocked = b.qualityStatus !== 'Passed';
                    const isPickedFirst = fefoPreviewPlan.plan[0]?.batchId === b.id;
                    return (
                      <tr key={b.id} className={isExpired || isBlocked ? 'bg-red-50/40' : isPickedFirst ? 'bg-blue-50/40' : ''}>
                        <td className="px-3 py-2.5">
                          <span className="font-mono font-bold text-slate-900">{b.batchNumber}</span>
                          {isPickedFirst && (
                            <p className="text-[11px] font-semibold text-[#1F6FEB]">FEFO Priority #1</p>
                          )}
                        </td>
                        <td className="px-3 py-2.5 tabular-nums">
                          <p>{formatDateDDMMYYYY(b.expiryDate)}</p>
                          <p className={`text-[11px] ${isExpired ? 'text-[#CF222E] font-semibold' : 'text-slate-500'}`}>
                            {isExpired ? `Expired (${days}d)` : `${days} days left`}
                          </p>
                        </td>
                        <td className="px-3 py-2.5 text-right tabular-nums font-semibold">{b.availableQty}</td>
                        <td className="px-3 py-2.5">
                          {isExpired ? (
                            <StatusBadge status="Expired — Blocked" tone="danger" />
                          ) : isBlocked ? (
                            <StatusBadge status={b.qualityStatus} tone="danger" />
                          ) : days < minShelfLifeDays ? (
                            <StatusBadge status={`Below ${minShelfLifeDays}d Min`} tone="warning" />
                          ) : (
                            <StatusBadge status="FEFO Eligible" tone="success" />
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          {isExpired || isBlocked || days < minShelfLifeDays ? (
                            <button
                              type="button"
                              onClick={() => handleTestManualOverride(b.id, b.batchNumber)}
                              className="px-2.5 py-1 text-xs font-semibold text-[#CF222E] bg-white border border-red-300 rounded hover:bg-red-50"
                            >
                              Attempt Override
                            </button>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[#1A7F37] font-medium">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Auto-Eligible
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Allocation History */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <h2 className="text-base font-semibold text-slate-900 mb-3">FEFO Allocation Audit History</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3">Timestamp</th>
                <th className="py-2 pr-3">Reference</th>
                <th className="py-2 pr-3">Item</th>
                <th className="py-2 pr-3 text-right">Qty</th>
                <th className="py-2 pr-3">Allocated Batches (FEFO Sequence)</th>
                <th className="py-2">Allocated By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.fefoHistory.map((h) => {
                const item =
                  h.itemKind === 'FG'
                    ? state.products.find((p) => p.id === h.itemId)
                    : state.rawMaterials.find((m) => m.id === h.itemId);
                return (
                  <tr key={h.id}>
                    <td className="py-2.5 pr-3 tabular-nums text-slate-600">{formatDateTimeIN(h.timestamp)}</td>
                    <td className="py-2.5 pr-3 font-mono font-semibold text-slate-900">
                      {h.referenceNo} ({h.referenceType})
                    </td>
                    <td className="py-2.5 pr-3">{item?.name ?? h.itemId}</td>
                    <td className="py-2.5 pr-3 text-right tabular-nums font-bold">{h.requestedQty}</td>
                    <td className="py-2.5 pr-3 font-mono text-[11px] text-[#1F6FEB]">
                      {h.allocatedBatches.map((ab) => `${ab.batchNumber} (${ab.qty}, exp ${formatDateDDMMYYYY(ab.expiryDate)})`).join(' → ')}
                    </td>
                    <td className="py-2.5 text-slate-600">{h.allocatedBy}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Expiry Violation Block Modal */}
      <Modal
        open={expiryBlockModal.open}
        onClose={() => setExpiryBlockModal({ open: false, message: '', batchNumber: '' })}
        title="Expiry / Compliance Violation Block"
        subtitle={`Batch ${expiryBlockModal.batchNumber} cannot be allocated`}
        maxWidthClass="max-w-md"
        footer={
          <button
            type="button"
            onClick={() => setExpiryBlockModal({ open: false, message: '', batchNumber: '' })}
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg"
          >
            Acknowledge Block
          </button>
        }
      >
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-start gap-3">
          {expiryBlockModal.message.includes('EXPIRY') ? (
            <AlertOctagon className="w-6 h-6 text-[#CF222E] shrink-0" />
          ) : (
            <ShieldAlert className="w-6 h-6 text-[#CF222E] shrink-0" />
          )}
          <div>
            <p className="text-sm font-bold text-[#CF222E]">Allocation Rejected by FEFO Policy</p>
            <p className="text-xs text-slate-700 mt-1 leading-relaxed">{expiryBlockModal.message}</p>
          </div>
        </div>
      </Modal>
    </div>
  );
};
