import React, { useMemo, useState } from 'react';
import { CheckCircle2, Printer } from 'lucide-react';
import { toast } from 'sonner';
import { useErp } from '../../contexts/ErpContext';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { formatDateTimeIN } from '../../utils/formatters';

export const ProductionReportingPage: React.FC = () => {
  const { state, activeFacility, canDo, submitProductionReport } = useErp();

  const activeWorkOrders = useMemo(
    () =>
      state.workOrders.filter(
        (w) =>
          (activeFacility === 'ALL' || w.facilityId === activeFacility) &&
          w.status !== 'Completed' &&
          w.status !== 'Cancelled'
      ),
    [state.workOrders, activeFacility]
  );

  const [selectedWoId, setSelectedWoId] = useState<string>(activeWorkOrders[0]?.id ?? '');
  const selectedWo = state.workOrders.find((w) => w.id === selectedWoId) ?? activeWorkOrders[0];

  const [producedQty, setProducedQty] = useState<number>(selectedWo?.plannedQty ?? 150);
  const [rejectedQty, setRejectedQty] = useState<number>(3);
  const [wastageQty, setWastageQty] = useState<number>(2);
  const [downtimeMinutes, setDowntimeMinutes] = useState<number>(10);
  const [startTime, setStartTime] = useState('06:00');
  const [endTime, setEndTime] = useState('10:30');
  const [remarks, setRemarks] = useState('Standard bake profile achieved; moisture and crust color verified.');
  const [completeWo, setCompleteWo] = useState(true);

  const canReport = canDo('production_reporting', 'create');

  const calculations = useMemo(() => {
    const netGood = Math.max(0, producedQty - rejectedQty - wastageQty);
    const rejectionPct = producedQty > 0 ? (rejectedQty / producedQty) * 100 : 0;
    const wastagePct = producedQty > 0 ? (wastageQty / producedQty) * 100 : 0;
    const targetAchievement = selectedWo && selectedWo.plannedQty > 0 ? (netGood / selectedWo.plannedQty) * 100 : 0;
    return { netGood, rejectionPct, wastagePct, targetAchievement };
  }, [producedQty, rejectedQty, wastageQty, selectedWo]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWo) {
      toast.error('Select an active Work Order first.');
      return;
    }
    const res = submitProductionReport({
      workOrderId: selectedWo.id,
      producedQty,
      rejectedQty,
      wastageQty,
      downtimeMinutes,
      startTime,
      endTime,
      remarks,
      completeWorkOrder: completeWo,
    });
    if (res.ok && res.generatedBatchNumber) {
      setSelectedWoId('');
    }
  };

  return (
    <div>
      <PageHeader
        title="P4 · Shift Production Reporting (Floor Touch UI)"
        description="Record batch output, process rejects, wastage variance, and machine downtime with automatic Finished Goods batch creation."
        breadcrumbs={[{ label: 'Production' }, { label: 'Production Reporting' }]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="text-base font-semibold text-slate-900 mb-4">Submit Production Entry</h2>

          {!selectedWo ? (
            <div className="p-8 text-center bg-slate-50 border border-slate-200 rounded-xl">
              <CheckCircle2 className="w-8 h-8 text-[#1A7F37] mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-900">All Scheduled Work Orders Completed</p>
              <p className="text-xs text-slate-500 mt-1">
                Create a new Production Plan or generate Work Orders from Planning to report additional batches.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Active Work Order</label>
                <select
                  value={selectedWo.id}
                  onChange={(e) => {
                    setSelectedWoId(e.target.value);
                    const nextWo = state.workOrders.find((w) => w.id === e.target.value);
                    if (nextWo) setProducedQty(nextWo.plannedQty);
                  }}
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {activeWorkOrders.map((w) => {
                    const prd = state.products.find((p) => p.id === w.productId);
                    return (
                      <option key={w.id} value={w.id}>
                        {w.woNumber} — {prd?.name} (Planned: {w.plannedQty}, Status: {w.status})
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Total Produced *</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={producedQty}
                    onChange={(e) => setProducedQty(Number(e.target.value))}
                    className="w-full px-3 py-2.5 text-base font-bold border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Rejected Qty</label>
                  <input
                    type="number"
                    min={0}
                    value={rejectedQty}
                    onChange={(e) => setRejectedQty(Number(e.target.value))}
                    className="w-full px-3 py-2.5 text-base font-semibold border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Wastage / Trim</label>
                  <input
                    type="number"
                    min={0}
                    value={wastageQty}
                    onChange={(e) => setWastageQty(Number(e.target.value))}
                    className="w-full px-3 py-2.5 text-base font-semibold border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Downtime (Min)</label>
                  <input
                    type="number"
                    min={0}
                    value={downtimeMinutes}
                    onChange={(e) => setDowntimeMinutes(Number(e.target.value))}
                    className="w-full px-3 py-2.5 text-base font-semibold border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Batch Start Time</label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Batch End Time</label>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              {/* Calculated Efficiency Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs">
                <div>
                  <p className="text-slate-500">Net Good FG</p>
                  <p className="text-base font-bold text-[#1A7F37] tabular-nums">{calculations.netGood}</p>
                </div>
                <div>
                  <p className="text-slate-500">Rejection %</p>
                  <p className="text-base font-bold text-slate-900 tabular-nums">{calculations.rejectionPct.toFixed(1)}%</p>
                </div>
                <div>
                  <p className="text-slate-500">Wastage %</p>
                  <p className="text-base font-bold text-slate-900 tabular-nums">{calculations.wastagePct.toFixed(1)}%</p>
                </div>
                <div>
                  <p className="text-slate-500">Target Achv.</p>
                  <p className="text-base font-bold text-[#1F6FEB] tabular-nums">{calculations.targetAchievement.toFixed(1)}%</p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Supervisor Remarks</label>
                <textarea
                  rows={2}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={completeWo}
                  onChange={(e) => setCompleteWo(e.target.checked)}
                  className="rounded border-slate-300 text-[#1F6FEB]"
                />
                <span>Complete Work Order &amp; post Finished Goods Batch ({selectedWo.batchNumber}) to FG Warehouse</span>
              </label>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={!canReport}
                  className="min-h-[44px] px-5 py-2.5 text-sm font-semibold text-white bg-[#1F6FEB] rounded-lg hover:bg-[#1a5fd0] disabled:opacity-50"
                >
                  {completeWo ? 'Complete WO & Post FG Batch' : 'Save Shift Progress'}
                </button>
                <button
                  type="button"
                  onClick={() => toast.info(`Simulated Print Queue: Batch Label for ${selectedWo.batchNumber} queued (Thermal printer demo).`)}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Batch Label (Demo)</span>
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="text-base font-semibold text-slate-900 mb-3">Recent Production Logs</h2>
          <div className="space-y-3">
            {state.productionReports.map((rep) => (
              <div key={rep.id} className="p-3.5 border border-slate-200 rounded-lg text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-slate-900">{rep.woNumber}</span>
                  <StatusBadge status="Completed" />
                </div>
                <p className="text-slate-700 mt-1">
                  Produced: <strong className="tabular-nums">{rep.producedQty}</strong> · Rejected:{' '}
                  <strong className="tabular-nums">{rep.rejectedQty}</strong> · Wastage:{' '}
                  <strong className="tabular-nums">{rep.wastageQty}</strong>
                </p>
                <p className="text-slate-500 mt-1">{rep.remarks}</p>
                <p className="text-[11px] text-slate-400 mt-1">
                  {rep.reportedBy} · {formatDateTimeIN(rep.reportedAt)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
