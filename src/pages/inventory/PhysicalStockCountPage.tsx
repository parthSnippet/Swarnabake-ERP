import React, { useMemo, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useErp } from '../../contexts/ErpContext';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DEMO_TODAY_ISO, formatDateDDMMYYYY, getDaysToExpiry } from '../../utils/formatters';

export const PhysicalStockCountPage: React.FC = () => {
  const { state, currentUser, activeFacility, canDo, createStockCount, approveStockCount } = useErp();

  const fac: 'FAC-A' | 'FAC-B' = activeFacility === 'FAC-B' ? 'FAC-B' : 'FAC-A';
  const [selectedFacility, setSelectedFacility] = useState<'FAC-A' | 'FAC-B'>(fac);

  const countableItems = useMemo(() => {
    return state.rawMaterials.slice(0, 6).map((rm) => {
      const sysQty = state.batches
        .filter(
          (b) =>
            b.facilityId === selectedFacility &&
            b.itemId === rm.id &&
            b.itemKind === 'RM' &&
            b.qualityStatus === 'Passed' &&
            getDaysToExpiry(b.expiryDate) >= 0
        )
        .reduce((s, b) => s + b.availableQty, 0);
      return { itemId: rm.id, name: rm.name, uom: rm.uom, systemQty: Number(sysQty.toFixed(2)) };
    });
  }, [state.rawMaterials, state.batches, selectedFacility]);

  const [physicalMap, setPhysicalMap] = useState<Record<string, number>>({});
  const [reasonMap, setReasonMap] = useState<Record<string, string>>({});

  const canApprove = canDo('physical_stock_count', 'approve');

  const handleSubmitCount = (e: React.FormEvent) => {
    e.preventDefault();
    createStockCount({
      facilityId: selectedFacility,
      warehouse: 'RM',
      countDate: DEMO_TODAY_ISO,
      countedBy: currentUser?.name ?? 'Warehouse Staff',
      lines: countableItems.map((it) => {
        const phys = physicalMap[it.itemId] ?? it.systemQty;
        return {
          itemId: it.itemId,
          itemKind: 'RM',
          systemQty: it.systemQty,
          physicalQty: phys,
          variance: Number((phys - it.systemQty).toFixed(2)),
          reason: reasonMap[it.itemId] ?? 'Physical rack count verified',
        };
      }),
    });
  };

  return (
    <div>
      <PageHeader
        title="I4 · Physical Stock Count & Variance Reconciliation"
        description="Execute bin-level physical cycle counts, compare against system ledger balances, and approve variance postings."
        breadcrumbs={[{ label: 'Inventory & Warehouse' }, { label: 'Physical Stock Count' }]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleSubmitCount} className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">New Cycle Count Sheet</h2>
            <select
              disabled={activeFacility !== 'ALL'}
              value={selectedFacility}
              onChange={(e) => setSelectedFacility(e.target.value as 'FAC-A' | 'FAC-B')}
              className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white disabled:bg-slate-100"
            >
              {state.facilities.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="px-3 py-2">Material</th>
                  <th className="px-3 py-2 text-right">System Qty</th>
                  <th className="px-3 py-2 text-right">Physical Qty</th>
                  <th className="px-3 py-2 text-right">Variance</th>
                  <th className="px-3 py-2">Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {countableItems.map((it) => {
                  const phys = physicalMap[it.itemId] ?? it.systemQty;
                  const variance = Number((phys - it.systemQty).toFixed(2));
                  const pct = it.systemQty > 0 ? Math.abs(variance / it.systemQty) * 100 : 0;
                  return (
                    <tr key={it.itemId}>
                      <td className="px-3 py-2 font-medium text-slate-900">{it.name}</td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {it.systemQty} {it.uom}
                      </td>
                      <td className="px-3 py-2 text-right">
                        <input
                          type="number"
                          min={0}
                          step="0.5"
                          value={phys}
                          onChange={(e) => setPhysicalMap({ ...physicalMap, [it.itemId]: Number(e.target.value) })}
                          className="w-24 px-2 py-1.5 text-right border border-slate-300 rounded tabular-nums font-semibold"
                        />
                      </td>
                      <td className={`px-3 py-2 text-right tabular-nums font-semibold ${pct > 2 ? 'text-[#B35900]' : 'text-slate-700'}`}>
                        {variance > 0 ? `+${variance}` : variance}
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="text"
                          value={reasonMap[it.itemId] ?? ''}
                          onChange={(e) => setReasonMap({ ...reasonMap, [it.itemId]: e.target.value })}
                          placeholder="Count note..."
                          className="w-full px-2 py-1 border border-slate-200 rounded text-xs"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <button
            type="submit"
            disabled={!canDo('physical_stock_count', 'create')}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#1F6FEB] rounded-lg hover:bg-[#1a5fd0] disabled:opacity-50"
          >
            Submit Stock Count Sheet
          </button>
        </form>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h2 className="text-base font-semibold text-slate-900">Recent Stock Count Sessions</h2>
          {state.stockCounts
            .filter((s) => activeFacility === 'ALL' || s.facilityId === activeFacility)
            .map((session) => (
              <div key={session.id} className="p-4 border border-slate-200 rounded-lg space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-slate-900">{session.sessionNumber}</span>
                  <StatusBadge status={session.status} />
                </div>
                <p className="text-slate-600">
                  {session.facilityId} · {formatDateDDMMYYYY(session.countDate)} · Counted by {session.countedBy}
                </p>
                <div className="space-y-1 pt-1 border-t border-slate-100">
                  {session.lines.map((l) => {
                    const mat = state.rawMaterials.find((m) => m.id === l.itemId);
                    return (
                      <p key={l.itemId} className="flex justify-between text-slate-700">
                        <span>{mat?.name ?? l.itemId}</span>
                        <span className="font-mono">
                          Var: {l.variance > 0 ? `+${l.variance}` : l.variance}
                        </span>
                      </p>
                    );
                  })}
                </div>
                {canApprove && session.status === 'Submitted' && (
                  <button
                    type="button"
                    onClick={() => approveStockCount(session.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#1A7F37] rounded-md hover:bg-emerald-800"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Approve Variance</span>
                  </button>
                )}
              </div>
            ))}
        </div>
      </div>
    </div>
  );
};
