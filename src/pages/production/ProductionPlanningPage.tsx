import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Factory, Play } from 'lucide-react';
import { useErp } from '../../contexts/ErpContext';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DEMO_TODAY_ISO, formatDateDDMMYYYY, getDaysToExpiry } from '../../utils/formatters';

export const ProductionPlanningPage: React.FC = () => {
  const { state, activeFacility, canDo, createProductionPlan, generateWorkOrdersFromPlan } = useErp();
  const navigate = useNavigate();

  const defaultFacility: 'FAC-A' | 'FAC-B' = activeFacility === 'FAC-B' ? 'FAC-B' : 'FAC-A';
  const [planFacility, setPlanFacility] = useState<'FAC-A' | 'FAC-B'>(defaultFacility);
  const [shift, setShift] = useState<'Morning' | 'Evening' | 'Night'>('Morning');
  const facilityObj = state.facilities.find((f) => f.id === planFacility) ?? state.facilities[0];
  const [line, setLine] = useState<string>(facilityObj.lines[0]);
  const [priority, setPriority] = useState<'Normal' | 'High' | 'Urgent'>('High');

  const canManagePlan = canDo('production_planning', 'create');

  // Consolidate demand from Confirmed / Pending Production Sales Orders in chosen facility
  const consolidatedDemand = useMemo(() => {
    const relevantOrders = state.salesOrders.filter(
      (so) =>
        so.facilityId === planFacility &&
        (so.orderStatus === 'Pending Production' || so.orderStatus === 'Confirmed')
    );

    const skuMap = new Map<
      string,
      { productId: string; totalQty: number; orderNumbers: string[]; status: string }
    >();

    relevantOrders.forEach((so) => {
      so.lines.forEach((l) => {
        const cur = skuMap.get(l.productId) ?? {
          productId: l.productId,
          totalQty: 0,
          orderNumbers: [],
          status: so.orderStatus,
        };
        cur.totalQty += l.quantity;
        if (!cur.orderNumbers.includes(so.orderNumber)) cur.orderNumbers.push(so.orderNumber);
        skuMap.set(l.productId, cur);
      });
    });

    return Array.from(skuMap.values());
  }, [state.salesOrders, planFacility]);

  // Explode BOM raw material requirements & compare with valid available RM stock
  const materialMrp = useMemo(() => {
    const reqMap = new Map<string, number>();
    consolidatedDemand.forEach((d) => {
      const bom = state.boms.find((b) => b.productId === d.productId && b.active);
      if (!bom) return;
      const scale = d.totalQty / bom.standardOutputQty;
      bom.ingredients.forEach((ing) => {
        const qty = ing.quantity * scale * (1 + ing.standardLossPct / 100);
        reqMap.set(ing.materialId, (reqMap.get(ing.materialId) ?? 0) + qty);
      });
    });

    return Array.from(reqMap.entries()).map(([materialId, requiredQty]) => {
      const mat = state.rawMaterials.find((m) => m.id === materialId);
      const availableQty = state.batches
        .filter(
          (b) =>
            b.facilityId === planFacility &&
            b.itemId === materialId &&
            b.itemKind === 'RM' &&
            b.qualityStatus === 'Passed' &&
            getDaysToExpiry(b.expiryDate) >= 0
        )
        .reduce((s, b) => s + b.availableQty, 0);
      return {
        materialId,
        name: mat?.name ?? materialId,
        uom: mat?.uom ?? 'Kg',
        requiredQty: Number(requiredQty.toFixed(2)),
        availableQty: Number(availableQty.toFixed(2)),
        shortage: Math.max(0, Number((requiredQty - availableQty).toFixed(2))),
      };
    });
  }, [consolidatedDemand, state.boms, state.rawMaterials, state.batches, planFacility]);

  const handleCreatePlan = () => {
    const plan = createProductionPlan({
      facilityId: planFacility,
      productionDate: DEMO_TODAY_ISO,
      shift,
      line,
      supervisorId: 'USR-05',
      priority,
      items: consolidatedDemand.map((d) => ({
        productId: d.productId,
        targetQty: d.totalQty,
        linkedOrderIds: d.orderNumbers,
      })),
    });
    if (plan) {
      generateWorkOrdersFromPlan(plan.id);
    }
  };

  const facilityPlans = state.productionPlans.filter(
    (p) => activeFacility === 'ALL' || p.facilityId === activeFacility
  );

  return (
    <div>
      <PageHeader
        title="P1 · Production Planning & BOM Explosion"
        description="Aggregate confirmed and cut-off sales demand into daily baking plans, verify raw material availability, and generate shop-floor work orders."
        breadcrumbs={[{ label: 'Production' }, { label: 'Production Planning' }]}
        actions={
          canManagePlan && consolidatedDemand.length > 0 ? (
            <button
              type="button"
              onClick={handleCreatePlan}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1F6FEB] rounded-lg hover:bg-[#1a5fd0]"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Create Plan &amp; Generate Work Orders</span>
            </button>
          ) : null
        }
      />

      {/* Plan Configuration Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 mb-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Facility</label>
          <select
            value={planFacility}
            disabled={activeFacility !== 'ALL'}
            onChange={(e) => {
              const fid = e.target.value as 'FAC-A' | 'FAC-B';
              setPlanFacility(fid);
              const f = state.facilities.find((fac) => fac.id === fid);
              if (f) setLine(f.lines[0]);
            }}
            className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg disabled:bg-slate-100"
          >
            {state.facilities.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Production Line</label>
          <select
            value={line}
            onChange={(e) => setLine(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
          >
            {facilityObj.lines.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Shift</label>
          <select
            value={shift}
            onChange={(e) => setShift(e.target.value as 'Morning' | 'Evening' | 'Night')}
            className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
          >
            <option value="Morning">Morning Shift (06:00–14:00)</option>
            <option value="Evening">Evening Shift (14:00–22:00)</option>
            <option value="Night">Night Shift (22:00–06:00)</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Plan Priority</label>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as 'Normal' | 'High' | 'Urgent')}
            className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
          >
            <option value="Normal">Normal</option>
            <option value="High">High</option>
            <option value="Urgent">Urgent</option>
          </select>
        </div>
      </div>

      {/* Consolidated Demand & MRP Netting */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-slate-900">Consolidated Order Demand ({planFacility})</h2>
            <span className="text-xs text-slate-500 tabular-nums">{consolidatedDemand.length} SKUs queued</span>
          </div>
          {consolidatedDemand.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">
              No pending production demand in {planFacility}. Create or confirm sales orders first.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3">Product SKU</th>
                    <th className="py-2 pr-3 text-right">Target Qty</th>
                    <th className="py-2">Linked Orders</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {consolidatedDemand.map((d) => {
                    const prd = state.products.find((p) => p.id === d.productId);
                    return (
                      <tr key={d.productId}>
                        <td className="py-2.5 pr-3">
                          <p className="font-semibold text-slate-900">{prd?.name}</p>
                          <p className="font-mono text-[11px] text-slate-400">{prd?.sku}</p>
                        </td>
                        <td className="py-2.5 pr-3 text-right font-bold tabular-nums">
                          {d.totalQty} {prd?.uom}
                        </td>
                        <td className="py-2.5 font-mono text-[11px] text-slate-600">{d.orderNumbers.join(', ')}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-slate-900">BOM Material Availability Check</h2>
            <span className="text-xs text-slate-500">Valid passed RM lots only</span>
          </div>
          {materialMrp.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">Select pending demand to compute BOM ingredient requirements.</p>
          ) : (
            <div className="overflow-x-auto max-h-80 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3">Raw / Pkg Material</th>
                    <th className="py-2 pr-3 text-right">Required</th>
                    <th className="py-2 pr-3 text-right">Available</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {materialMrp.map((m) => (
                    <tr key={m.materialId}>
                      <td className="py-2 pr-3 font-medium text-slate-900">{m.name}</td>
                      <td className="py-2 pr-3 text-right tabular-nums">
                        {m.requiredQty} {m.uom}
                      </td>
                      <td className="py-2 pr-3 text-right tabular-nums">
                        {m.availableQty} {m.uom}
                      </td>
                      <td className="py-2">
                        {m.shortage > 0 ? (
                          <span className="inline-flex items-center gap-1 text-[#CF222E] font-medium">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            Short {m.shortage}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[#1A7F37] font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Sufficient
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Existing Production Plans */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-slate-900">Production Plans ({facilityPlans.length})</h2>
          <button
            type="button"
            onClick={() => navigate('/erp/production/work-orders')}
            className="text-xs font-medium text-[#1F6FEB] hover:underline"
          >
            Go to Work Orders →
          </button>
        </div>

        <div className="space-y-3">
          {facilityPlans.map((plan) => (
            <div key={plan.id} className="p-4 border border-slate-200 rounded-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <Factory className="w-4 h-4 text-[#1F6FEB]" />
                  <span className="font-mono text-xs font-bold text-slate-900">{plan.planNumber}</span>
                  <span className="text-xs text-slate-500">
                    {plan.facilityId} · {formatDateDDMMYYYY(plan.productionDate)} · {plan.shift} · {plan.line}
                  </span>
                </div>
                <p className="text-xs text-slate-700 mt-1.5">
                  {plan.items
                    .map((it) => `${state.products.find((p) => p.id === it.productId)?.name} (${it.targetQty})`)
                    .join(' · ')}
                </p>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <StatusBadge status={plan.status} />
                {plan.status !== 'Released' && canManagePlan && (
                  <button
                    type="button"
                    onClick={() => generateWorkOrdersFromPlan(plan.id)}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-[#1F6FEB] rounded-lg hover:bg-[#1a5fd0]"
                  >
                    Generate Work Orders
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
