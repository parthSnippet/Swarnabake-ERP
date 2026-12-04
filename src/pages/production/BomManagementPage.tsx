import React, { useMemo, useState } from 'react';
import { Copy, Lock, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useErp } from '../../contexts/ErpContext';
import { BOMDefinition, BOMIngredient } from '../../types/erp';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { formatDateDDMMYYYY, formatINR } from '../../utils/formatters';

export const BomManagementPage: React.FC = () => {
  const { state, canDo, canViewCostBom, saveBom } = useErp();
  const [selectedBomId, setSelectedBomId] = useState<string>(state.boms[0]?.id ?? '');
  const [editingBom, setEditingBom] = useState<BOMDefinition | null>(null);

  const canEditBom = canDo('bom_management', 'edit') || canDo('bom_management', 'create');
  const activeBom = editingBom ?? state.boms.find((b) => b.id === selectedBomId) ?? state.boms[0];

  const costSummary = useMemo(() => {
    if (!activeBom) return { totalCost: 0, perUnitCost: 0, totalInputWeight: 0 };
    let totalCost = 0;
    let totalInputWeight = 0;
    activeBom.ingredients.forEach((ing) => {
      const rm = state.rawMaterials.find((m) => m.id === ing.materialId);
      if (rm) {
        totalCost += ing.quantity * rm.unitCost * (1 + ing.standardLossPct / 100);
        if (ing.uom === 'Kg' || ing.uom === 'Litre') {
          totalInputWeight += ing.quantity;
        }
      }
    });
    return {
      totalCost,
      perUnitCost: activeBom.standardOutputQty > 0 ? totalCost / activeBom.standardOutputQty : 0,
      totalInputWeight,
    };
  }, [activeBom, state.rawMaterials]);

  const startNewBom = () => {
    const newBom: BOMDefinition = {
      id: `BOM-${Date.now()}`,
      bomCode: `BOM-NEW-v1.0`,
      productId: state.products[0].id,
      version: 'v1.0',
      standardOutputQty: 100,
      standardYieldPct: 95,
      routingSteps: ['Mixing', 'Portioning', 'Baking', 'Cooling', 'Packaging', 'Final QC'],
      effectiveDate: '2026-12-04',
      active: true,
      ingredients: [
        { materialId: state.rawMaterials[0].id, quantity: 20, uom: state.rawMaterials[0].uom, standardLossPct: 1.5, step: 'Mixing' },
      ],
    };
    setEditingBom(newBom);
  };

  const duplicateCurrentBom = () => {
    if (!activeBom) return;
    const copy: BOMDefinition = {
      ...activeBom,
      id: `BOM-${Date.now()}`,
      bomCode: `${activeBom.bomCode}-COPY`,
      version: `${activeBom.version}.1`,
      ingredients: activeBom.ingredients.map((i) => ({ ...i })),
    };
    setEditingBom(copy);
    toast.info('Created editable duplicate BOM draft.');
  };

  const handleSaveEdit = () => {
    if (!editingBom) return;
    if (!editingBom.bomCode.trim() || editingBom.standardOutputQty <= 0 || editingBom.ingredients.length === 0) {
      toast.error('BOM code, positive output quantity, and at least one ingredient are required.');
      return;
    }
    if (editingBom.ingredients.some((i) => i.quantity <= 0)) {
      toast.error('All ingredient quantities must be greater than zero.');
      return;
    }
    saveBom(editingBom);
    setSelectedBomId(editingBom.id);
    setEditingBom(null);
  };

  const updateIngredient = (idx: number, patch: Partial<BOMIngredient>) => {
    if (!editingBom) return;
    const updated = editingBom.ingredients.map((ing, i) => {
      if (i !== idx) return ing;
      const merged = { ...ing, ...patch };
      if (patch.materialId) {
        const mat = state.rawMaterials.find((m) => m.id === patch.materialId);
        if (mat) merged.uom = mat.uom;
      }
      return merged;
    });
    setEditingBom({ ...editingBom, ingredients: updated });
  };

  return (
    <div>
      <PageHeader
        title="Bill of Materials (BOM) & Recipe Management"
        description="Versioned bakery recipes, routing stages, and role-scoped BOM costing confidentiality."
        breadcrumbs={[{ label: 'Production' }, { label: 'BOM Management' }]}
        actions={
          canEditBom && !editingBom ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={duplicateCurrentBom}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Duplicate BOM</span>
              </button>
              <button
                type="button"
                onClick={startNewBom}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1F6FEB] rounded-lg hover:bg-[#1a5fd0]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create BOM</span>
              </button>
            </div>
          ) : null
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left BOM List */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-4">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">Active Recipe Versions ({state.boms.length})</h2>
          <div className="space-y-2">
            {state.boms.map((bom) => {
              const prd = state.products.find((p) => p.id === bom.productId);
              const isSelected = activeBom?.id === bom.id && !editingBom;
              return (
                <button
                  key={bom.id}
                  type="button"
                  onClick={() => {
                    setEditingBom(null);
                    setSelectedBomId(bom.id);
                  }}
                  className={`w-full text-left p-3 rounded-lg border transition-colors ${
                    isSelected ? 'border-[#1F6FEB] bg-blue-50/50' : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-slate-900">{bom.bomCode}</span>
                    <StatusBadge status={bom.active ? 'Active' : 'Inactive'} />
                  </div>
                  <p className="text-xs font-medium text-slate-700 mt-1">{prd?.name ?? bom.productId}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                    Output: {bom.standardOutputQty} {prd?.uom} · Yield: {bom.standardYieldPct}%
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right BOM Detail / Editor */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5">
          {!activeBom ? (
            <p className="text-sm text-slate-500">Select a BOM recipe on the left to inspect ingredients and routing.</p>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-slate-900">
                      {state.products.find((p) => p.id === activeBom.productId)?.name}
                    </h2>
                    <span className="font-mono text-xs text-slate-500">{activeBom.version}</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Code: {activeBom.bomCode} · Effective: {formatDateDDMMYYYY(activeBom.effectiveDate)} · Standard Yield: {activeBom.standardYieldPct}%
                  </p>
                </div>
                {canEditBom && !editingBom && (
                  <button
                    type="button"
                    onClick={() => setEditingBom({ ...activeBom, ingredients: activeBom.ingredients.map((i) => ({ ...i })) })}
                    className="px-3 py-1.5 text-xs font-semibold text-[#1F6FEB] bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100"
                  >
                    Edit BOM Recipe
                  </button>
                )}
              </div>

              {editingBom && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Finished Product</label>
                    <select
                      value={editingBom.productId}
                      onChange={(e) => setEditingBom({ ...editingBom, productId: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                    >
                      {state.products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.sku} — {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">BOM Code</label>
                    <input
                      type="text"
                      value={editingBom.bomCode}
                      onChange={(e) => setEditingBom({ ...editingBom, bomCode: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Std Output Qty</label>
                    <input
                      type="number"
                      min={1}
                      value={editingBom.standardOutputQty}
                      onChange={(e) => setEditingBom({ ...editingBom, standardOutputQty: Number(e.target.value) })}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md tabular-nums"
                    />
                  </div>
                </div>
              )}

              {/* Routing Sequence */}
              <div>
                <p className="text-xs font-semibold text-slate-600 mb-2">Shop-Floor Routing Sequence</p>
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-700">
                  {activeBom.routingSteps.map((step, i) => (
                    <React.Fragment key={step}>
                      {i > 0 && <span className="text-slate-400">→</span>}
                      <span className="px-2 py-1 bg-slate-100 border border-slate-200 rounded font-medium">{step}</span>
                    </React.Fragment>
                  ))}
                </div>
              </div>

              {/* Ingredient Table */}
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <th className="px-3 py-2.5">Material</th>
                      <th className="px-3 py-2.5">Stage</th>
                      <th className="px-3 py-2.5 text-right">Qty / Batch</th>
                      <th className="px-3 py-2.5">UOM</th>
                      <th className="px-3 py-2.5 text-right">Std Loss %</th>
                      {canViewCostBom && <th className="px-3 py-2.5 text-right">Est. Cost (₹)</th>}
                      {editingBom && <th className="px-3 py-2.5 text-right">Remove</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {activeBom.ingredients.map((ing, idx) => {
                      const rm = state.rawMaterials.find((m) => m.id === ing.materialId);
                      const lineCost = (rm?.unitCost ?? 0) * ing.quantity * (1 + ing.standardLossPct / 100);
                      return (
                        <tr key={`${ing.materialId}-${idx}`}>
                          <td className="px-3 py-2.5">
                            {editingBom ? (
                              <select
                                value={ing.materialId}
                                onChange={(e) => updateIngredient(idx, { materialId: e.target.value })}
                                className="w-full px-2 py-1 border border-slate-300 rounded text-xs"
                              >
                                {state.rawMaterials.map((m) => (
                                  <option key={m.id} value={m.id}>
                                    {m.code} — {m.name}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <div>
                                <p className="font-medium text-slate-900">{rm?.name ?? ing.materialId}</p>
                                <p className="font-mono text-[11px] text-slate-400">{rm?.code}</p>
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-2.5">
                            {editingBom ? (
                              <select
                                value={ing.step}
                                onChange={(e) => updateIngredient(idx, { step: e.target.value as BOMIngredient['step'] })}
                                className="px-2 py-1 border border-slate-300 rounded text-xs"
                              >
                                {['Mixing', 'Proofing', 'Portioning', 'Baking', 'Decoration', 'Packaging'].map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              ing.step
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-right tabular-nums">
                            {editingBom ? (
                              <input
                                type="number"
                                step="0.1"
                                min={0.1}
                                value={ing.quantity}
                                onChange={(e) => updateIngredient(idx, { quantity: Number(e.target.value) })}
                                className="w-20 px-2 py-1 border border-slate-300 rounded text-right tabular-nums"
                              />
                            ) : (
                              ing.quantity.toFixed(2)
                            )}
                          </td>
                          <td className="px-3 py-2.5">{ing.uom}</td>
                          <td className="px-3 py-2.5 text-right tabular-nums">{ing.standardLossPct}%</td>
                          {canViewCostBom && (
                            <td className="px-3 py-2.5 text-right tabular-nums font-medium">{formatINR(lineCost)}</td>
                          )}
                          {editingBom && (
                            <td className="px-3 py-2.5 text-right">
                              <button
                                type="button"
                                onClick={() =>
                                  setEditingBom({
                                    ...editingBom,
                                    ingredients: editingBom.ingredients.filter((_, i) => i !== idx),
                                  })
                                }
                                className="text-[#CF222E] hover:bg-red-50 p-1 rounded"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {editingBom && (
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() =>
                      setEditingBom({
                        ...editingBom,
                        ingredients: [
                          ...editingBom.ingredients,
                          { materialId: state.rawMaterials[0].id, quantity: 5, uom: state.rawMaterials[0].uom, standardLossPct: 1, step: 'Mixing' },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Ingredient Row</span>
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingBom(null)}
                      className="px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveEdit}
                      className="px-4 py-1.5 text-xs font-semibold text-white bg-[#1F6FEB] rounded-lg hover:bg-[#1a5fd0]"
                    >
                      Save BOM Recipe
                    </button>
                  </div>
                </div>
              )}

              {/* Cost BOM Confidentiality Section */}
              {canViewCostBom ? (
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <p className="text-xs text-slate-500">Total Batch Input Weight</p>
                    <p className="text-lg font-bold text-slate-900 tabular-nums mt-0.5">{costSummary.totalInputWeight.toFixed(1)} Kg/L</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Estimated Batch Cost</p>
                    <p className="text-lg font-bold text-slate-900 tabular-nums mt-0.5">{formatINR(costSummary.totalCost)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Unit BOM Cost ({activeBom.standardOutputQty} output)</p>
                    <p className="text-lg font-bold text-[#1F6FEB] tabular-nums mt-0.5">{formatINR(costSummary.perUnitCost)}</p>
                  </div>
                </div>
              ) : (
                <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50 flex items-center gap-2.5 text-xs text-slate-600">
                  <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>
                    Recipe Confidentiality Active: Purchase unit costs and Cost BOM valuations are restricted to Business Owner, General Manager, and Accountant roles.
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
