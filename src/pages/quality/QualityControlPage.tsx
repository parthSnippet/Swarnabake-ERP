import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertOctagon, Plus, Printer } from 'lucide-react';
import { toast } from 'sonner';
import { useErp } from '../../contexts/ErpContext';
import { ProductRecallRecord, QualityInspectionRecord } from '../../types/erp';
import { DataTable, TableColumn } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DEMO_TODAY_ISO, formatDateDDMMYYYY } from '../../utils/formatters';

type QualityTab = 'inspections' | 'recall' | 'labels';

export const QualityControlPage: React.FC<{ initialTab: QualityTab }> = ({ initialTab }) => {
  const {
    state,
    currentUser,
    activeFacility,
    canDo,
    createQualityInspection,
    createProductRecall,
    updateRecallStatus,
  } = useErp();

  const [searchParams] = useSearchParams();
  const [qiModalOpen, setQiModalOpen] = useState(false);

  // Inspection Form
  const [stage, setStage] = useState<QualityInspectionRecord['stage']>('Finished Goods');
  const [batchNumber, setBatchNumber] = useState(state.batches.find((b) => b.itemKind === 'FG')?.batchNumber ?? 'CAKE-LOT-A2');
  const [paramsSummary, setParamsSummary] = useState('Net Weight: 502g, Crumb Texture: Uniform, Core Temp: 23°C');
  const [qiResult, setQiResult] = useState<QualityInspectionRecord['result']>('Passed');
  const [qiRemarks, setQiRemarks] = useState('All food safety parameters within specification.');

  // Recall Form
  const [recallBatch, setRecallBatch] = useState(searchParams.get('batch') ?? 'RM-FLR-2026-8812');
  const [recallReason, setRecallReason] = useState('Suspected supplier wheat flour moisture / foreign particle contamination');
  const [recallSeverity, setRecallSeverity] = useState<ProductRecallRecord['severity']>('Class I (Critical)');

  useEffect(() => {
    const q = searchParams.get('batch');
    if (q) setRecallBatch(q);
  }, [searchParams]);

  // FSSAI Label Form
  const [labelProductId, setLabelProductId] = useState(state.products[0].id);
  const selectedProduct = state.products.find((p) => p.id === labelProductId) ?? state.products[0];
  const [labelBatchCode, setLabelBatchCode] = useState('CAKE-LOT-A2');
  const [labelMfg, setLabelMfg] = useState('2026-12-04');
  const [labelExp, setLabelExp] = useState('2026-12-10');
  const [labelAllergens, setLabelAllergens] = useState(selectedProduct.allergens.join(', '));
  const [labelIngredients, setLabelIngredients] = useState(selectedProduct.ingredientsSummary);
  const [labelNutrition, setLabelNutrition] = useState('Energy: 385 kcal · Protein: 5.4g · Carbs: 54g · Sugar: 28g · Fat: 16g (per 100g)');
  const [labelStorage, setLabelStorage] = useState<string>(selectedProduct.storageConditions);

  const handleSelectLabelProduct = (id: string) => {
    setLabelProductId(id);
    const prd = state.products.find((p) => p.id === id);
    if (prd) {
      setLabelAllergens(prd.allergens.join(', '));
      setLabelIngredients(prd.ingredientsSummary);
      setLabelStorage(prd.storageConditions);
      const matchingBatch = state.batches.find((b) => b.itemId === prd.id && b.itemKind === 'FG');
      if (matchingBatch) {
        setLabelBatchCode(matchingBatch.batchNumber);
        setLabelMfg(matchingBatch.manufacturingDate);
        setLabelExp(matchingBatch.expiryDate);
      }
    }
  };

  if (initialTab === 'recall') {
    return (
      <div>
        <PageHeader
          title="Product Recall & Batch Quarantine Control"
          description="Trace contaminated raw material or finished batches, block all affected stock from FEFO workflows, and log recall actions."
          breadcrumbs={[{ label: 'Quality & Compliance' }, { label: 'Product Recall' }]}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createProductRecall({ targetBatchNumber: recallBatch, reason: recallReason, severity: recallSeverity });
            }}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4"
          >
            <div className="flex items-center gap-2 text-[#CF222E]">
              <AlertOctagon className="w-5 h-5" />
              <h2 className="text-base font-semibold">Initiate Batch Recall &amp; FEFO Block</h2>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Target Batch Code (RM or FG) *</label>
              <input
                type="text"
                required
                value={recallBatch}
                onChange={(e) => setRecallBatch(e.target.value)}
                placeholder="RM-FLR-2026-8812 or CAKE-LOT-A1"
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {['RM-FLR-2026-8812', 'CAKE-LOT-A1', 'VAN-LOT-A1'].map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setRecallBatch(b)}
                    className="px-2 py-1 text-[11px] font-mono bg-slate-100 hover:bg-slate-200 rounded"
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Severity Classification</label>
              <select
                value={recallSeverity}
                onChange={(e) => setRecallSeverity(e.target.value as ProductRecallRecord['severity'])}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              >
                <option value="Class I (Critical)">Class I (Critical Safety Risk)</option>
                <option value="Class II (Precautionary)">Class II (Precautionary Quality Hold)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Recall Reason *</label>
              <textarea
                rows={3}
                required
                value={recallReason}
                onChange={(e) => setRecallReason(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <button
              type="submit"
              disabled={!canDo('product_recall', 'create')}
              className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-[#CF222E] rounded-lg hover:bg-red-700 disabled:opacity-50"
            >
              Execute Recall &amp; Block Affected Batches
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">Active &amp; Historical Recalls ({state.recalls.length})</h2>
            {state.recalls.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-500">
                No product recalls initiated in this demo session. Use the panel on the left to test blocking lot RM-FLR-2026-8812 or CAKE-LOT-A1.
              </div>
            ) : (
              state.recalls.map((rec) => (
                <div key={rec.id} className="p-4 border border-red-200 bg-red-50/40 rounded-xl space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-[#CF222E]">
                      {rec.recallNumber} · Target: {rec.targetBatchNumber}
                    </span>
                    <StatusBadge status={rec.status} />
                  </div>
                  <p className="text-slate-800 font-medium">{rec.reason}</p>
                  <p className="text-slate-600">
                    Blocked Batches: <strong>{rec.affectedBatchIds.length}</strong> · Impacted Orders:{' '}
                    <span className="font-mono">{rec.affectedOrderNumbers.join(', ') || 'None dispatched'}</span>
                  </p>
                  {canDo('product_recall', 'approve') && rec.status === 'Active Recall' && (
                    <button
                      type="button"
                      onClick={() => updateRecallStatus(rec.id, 'Stock Quarantined')}
                      className="px-3 py-1.5 text-xs font-semibold text-slate-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
                    >
                      Confirm Physical Quarantine
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  if (initialTab === 'labels') {
    const missingCompliance = !selectedProduct.fssaiLicense || !labelAllergens.trim() || !labelIngredients.trim();
    return (
      <div>
        <PageHeader
          title="Q2 · FSSAI Packaging Label Generator (Mock Preview)"
          description="Generate packaging labels from product master data. Note: Output is a mock operational preview and does not represent legally certified FSSAI validation."
          breadcrumbs={[{ label: 'Quality & Compliance' }, { label: 'FSSAI Label Generator' }]}
          actions={
            <button
              type="button"
              disabled={missingCompliance}
              onClick={() => toast.info(`Simulated Thermal Label Print: ${labelBatchCode} sent to Bluetooth label queue (Demo).`)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1F6FEB] rounded-lg disabled:opacity-50"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Label Preview (Demo)</span>
            </button>
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">Label Data Configuration</h2>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Finished Product SKU</label>
              <select
                value={labelProductId}
                onChange={(e) => handleSelectLabelProduct(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              >
                {state.products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.sku} — {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Batch Number</label>
                <input type="text" value={labelBatchCode} onChange={(e) => setLabelBatchCode(e.target.value)} className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Mfg Date</label>
                <input type="date" value={labelMfg} onChange={(e) => setLabelMfg(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Best Before</label>
                <input type="date" value={labelExp} onChange={(e) => setLabelExp(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Ingredients Declaration *</label>
              <textarea rows={2} value={labelIngredients} onChange={(e) => setLabelIngredients(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Allergen Warning *</label>
              <input type="text" value={labelAllergens} onChange={(e) => setLabelAllergens(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Nutrition Facts (Mock Data)</label>
                <input type="text" value={labelNutrition} onChange={(e) => setLabelNutrition(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Storage Instructions</label>
                <input type="text" value={labelStorage} onChange={(e) => setLabelStorage(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="bg-white border-2 border-slate-900 rounded-xl p-6 space-y-4">
              <div className="flex items-start justify-between gap-4 border-b border-slate-300 pb-3">
                <div>
                  <p className="text-[11px] font-semibold text-slate-500">SWARNABAKE FOODS PVT. LTD.</p>
                  <h3 className="font-display text-lg font-bold text-slate-900">{selectedProduct.name}</h3>
                  <p className="text-xs text-slate-600">Net Weight: {selectedProduct.weightGrams}g · MRP: ₹{selectedProduct.sellingPrice} (Incl. of all taxes)</p>
                </div>
                {/* FSSAI Veg Mark */}
                <div className="w-7 h-7 border-2 border-[#1A7F37] flex items-center justify-center shrink-0" title="Vegetarian Food Mark">
                  <div className="w-3.5 h-3.5 rounded-full bg-[#1A7F37]" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs font-mono bg-slate-50 p-3 rounded border border-slate-200">
                <div>
                  <p className="text-slate-500">Batch Code:</p>
                  <p className="font-bold text-slate-900">{labelBatchCode}</p>
                </div>
                <div>
                  <p className="text-slate-500">FSSAI Lic. No.:</p>
                  <p className="font-bold text-slate-900">{selectedProduct.fssaiLicense}</p>
                </div>
                <div>
                  <p className="text-slate-500">Mfg Date:</p>
                  <p className="font-bold text-slate-900">{formatDateDDMMYYYY(labelMfg)}</p>
                </div>
                <div>
                  <p className="text-slate-500">Best Before:</p>
                  <p className="font-bold text-slate-900">{formatDateDDMMYYYY(labelExp)}</p>
                </div>
              </div>

              <div className="text-xs space-y-2 text-slate-800">
                <p>
                  <strong>Ingredients:</strong> {labelIngredients}
                </p>
                <p className="font-bold text-slate-900">
                  ALLERGEN INFORMATION: CONTAINS {labelAllergens.toUpperCase()}
                </p>
                <p className="text-slate-600">
                  <strong>Nutritional Info (Approx.):</strong> {labelNutrition}
                </p>
                <p className="text-slate-600">
                  <strong>Storage:</strong> {labelStorage}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-200 text-[11px] text-slate-500 flex items-center justify-between">
                <span>Mfg by: Peenya Bakery Plant (Factory A), Bengaluru</span>
                <span className="font-semibold text-[#B35900]">Demo Mock Label Preview</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Quality Inspections List
  const cols: TableColumn<QualityInspectionRecord>[] = [
    { key: 'num', header: 'Inspection #', render: (r) => <span className="font-mono font-semibold">{r.inspectionNumber}</span> },
    { key: 'stage', header: 'Stage', render: (r) => r.stage },
    { key: 'batch', header: 'Batch', render: (r) => <span className="font-mono text-xs">{r.batchNumber}</span> },
    { key: 'params', header: 'Parameters', render: (r) => <span className="text-xs text-slate-700">{r.parametersSummary}</span> },
    { key: 'res', header: 'Result', render: (r) => <StatusBadge status={r.result} /> },
    { key: 'insp', header: 'Inspector', render: (r) => r.inspectorName },
  ];

  return (
    <div>
      <PageHeader
        title="Quality Assurance Inspections (IQC / IPQC / FQC)"
        description="Log incoming, in-process, finished goods, packaging, and dispatch quality checks."
        breadcrumbs={[{ label: 'Quality & Compliance' }, { label: 'Quality Inspection' }]}
        actions={
          canDo('quality_inspection', 'create') && (
            <button
              type="button"
              onClick={() => setQiModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1F6FEB] rounded-lg"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Log Quality Inspection</span>
            </button>
          )
        }
      />

      <DataTable
        data={state.qualityInspections.filter((q) => activeFacility === 'ALL' || q.facilityId === activeFacility)}
        columns={cols}
        keyExtractor={(r) => r.id}
        searchPlaceholder="Search inspection # or batch..."
        searchFilter={(r, q) =>
          r.inspectionNumber.toLowerCase().includes(q) || r.batchNumber.toLowerCase().includes(q)
        }
      />

      <Modal open={qiModalOpen} onClose={() => setQiModalOpen(false)} title="Log Quality Inspection">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const matched = state.batches.find((b) => b.batchNumber === batchNumber);
            createQualityInspection({
              stage,
              itemId: matched?.itemId ?? 'PRD-01',
              itemKind: matched?.itemKind ?? 'FG',
              batchNumber,
              facilityId: matched?.facilityId ?? 'FAC-A',
              inspectionDate: DEMO_TODAY_ISO,
              inspectorName: currentUser?.name ?? 'QA Chemist',
              parametersSummary: paramsSummary,
              result: qiResult,
              remarks: qiRemarks,
            });
            setQiModalOpen(false);
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Inspection Stage</label>
              <select value={stage} onChange={(e) => setStage(e.target.value as QualityInspectionRecord['stage'])} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg">
                <option value="Raw Materials">Raw Materials</option>
                <option value="In-Process Production">In-Process Production</option>
                <option value="Finished Goods">Finished Goods</option>
                <option value="Packaging">Packaging</option>
                <option value="Dispatch">Dispatch</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Batch Number</label>
              <select value={batchNumber} onChange={(e) => setBatchNumber(e.target.value)} className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg">
                {state.batches.map((b) => (
                  <option key={b.id} value={b.batchNumber}>
                    {b.batchNumber} ({b.facilityId})
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Measured Parameters *</label>
            <input type="text" required value={paramsSummary} onChange={(e) => setParamsSummary(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Inspection Result</label>
            <select value={qiResult} onChange={(e) => setQiResult(e.target.value as QualityInspectionRecord['result'])} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg">
              <option value="Passed">Passed</option>
              <option value="Conditional">Conditional</option>
              <option value="Failed">Failed (Marks Batch Rejected)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Remarks</label>
            <textarea rows={2} value={qiRemarks} onChange={(e) => setQiRemarks(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setQiModalOpen(false)} className="px-4 py-2 text-xs border border-slate-300 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-[#1F6FEB] rounded-lg">Save Inspection</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
