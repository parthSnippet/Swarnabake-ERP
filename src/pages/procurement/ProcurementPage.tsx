import React, { useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import { toast } from 'sonner';
import { useErp } from '../../contexts/ErpContext';
import { GoodsReceiptNote, IncomingQC, PurchaseOrder, PurchaseRequest, Supplier } from '../../types/erp';
import { DataTable, TableColumn } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DEMO_TODAY_ISO, formatDateDDMMYYYY, formatINR } from '../../utils/formatters';

type ProcTab = 'requests' | 'orders' | 'grn' | 'suppliers' | 'iqc';

export const ProcurementPage: React.FC<{ initialTab: ProcTab }> = ({ initialTab }) => {
  const {
    state,
    currentUser,
    activeFacility,
    canDo,
    createPurchaseRequest,
    updatePrStatus,
    createPurchaseOrder,
    updatePoStatus,
    createGrn,
    submitIqc,
  } = useErp();

  const [prModalOpen, setPrModalOpen] = useState(false);
  const [poModalOpen, setPoModalOpen] = useState(false);
  const [grnModalOpen, setGrnModalOpen] = useState(false);
  const [iqcTargetGrn, setIqcTargetGrn] = useState<GoodsReceiptNote | null>(null);

  // PR Form
  const [prFac, setPrFac] = useState<'FAC-A' | 'FAC-B'>(activeFacility === 'FAC-B' ? 'FAC-B' : 'FAC-A');
  const [prMatId, setPrMatId] = useState(state.rawMaterials[0].id);
  const [prQty, setPrQty] = useState(500);
  const [prPriority, setPrPriority] = useState<PurchaseRequest['priority']>('High');
  const [prReason, setPrReason] = useState('Reorder threshold triggered by upcoming cake production');

  // PO Form
  const [poSupplierId, setPoSupplierId] = useState(state.suppliers[0].id);
  const [poFac, setPoFac] = useState<'FAC-A' | 'FAC-B'>(activeFacility === 'FAC-B' ? 'FAC-B' : 'FAC-A');
  const [poMatId, setPoMatId] = useState(state.rawMaterials[0].id);
  const [poQty, setPoQty] = useState(1000);

  // GRN Form
  const openPos = state.purchaseOrders.filter((p) => p.status !== 'Fully Received' && p.status !== 'Cancelled' && p.status !== 'Closed');
  const [grnPoId, setGrnPoId] = useState(openPos[0]?.id ?? state.purchaseOrders[0]?.id ?? '');
  const [grnReceivedQty, setGrnReceivedQty] = useState(300);
  const [grnDamagedQty, setGrnDamagedQty] = useState(0);
  const [grnRejectedQty, setGrnRejectedQty] = useState(0);
  const [grnBatchNo, setGrnBatchNo] = useState(`SUP-LOT-${String(Date.now()).slice(-4)}`);
  const [grnMfgDate, setGrnMfgDate] = useState('2026-12-01');
  const [grnExpDate, setGrnExpDate] = useState('2027-02-15');

  // IQC Form
  const [iqcAccepted, setIqcAccepted] = useState(0);
  const [iqcRejected, setIqcRejected] = useState(0);
  const [iqcMoisture, setIqcMoisture] = useState('11.2%');
  const [iqcPkgOk, setIqcPkgOk] = useState(true);
  const [iqcCoaOk, setIqcCoaOk] = useState(true);
  const [iqcResult, setIqcResult] = useState<IncomingQC['result']>('Accepted');
  const [iqcRemarks, setIqcRemarks] = useState('Lab tested; moisture & organoleptic specs passed.');

  const handleCreatePr = (e: React.FormEvent) => {
    e.preventDefault();
    if (prQty <= 0) {
      toast.error('Quantity must be greater than zero.');
      return;
    }
    createPurchaseRequest({
      facilityId: prFac,
      requestedBy: currentUser?.name ?? 'Manager',
      materialId: prMatId,
      quantity: prQty,
      requiredDate: '2026-12-07',
      priority: prPriority,
      reason: prReason,
    });
    setPrModalOpen(false);
  };

  const handleCreatePo = (e: React.FormEvent) => {
    e.preventDefault();
    const mat = state.rawMaterials.find((m) => m.id === poMatId);
    if (!mat || poQty <= 0) {
      toast.error('Select a material and positive quantity.');
      return;
    }
    const subtotal = poQty * mat.unitCost;
    const taxAmount = Number(((subtotal * mat.gstRate) / 100).toFixed(2));
    createPurchaseOrder({
      supplierId: poSupplierId,
      facilityId: poFac,
      orderDate: DEMO_TODAY_ISO,
      expectedDelivery: '2026-12-07',
      paymentTerms: 'Net 30 Days',
      lines: [{ materialId: poMatId, quantity: poQty, receivedQty: 0, unitPrice: mat.unitCost, gstRate: mat.gstRate }],
      subtotal,
      taxAmount,
      totalAmount: subtotal + taxAmount,
      status: 'Sent to Supplier',
    });
    setPoModalOpen(false);
  };

  const handleCreateGrn = (e: React.FormEvent) => {
    e.preventDefault();
    const po = state.purchaseOrders.find((p) => p.id === grnPoId);
    if (!po) {
      toast.error('Select a valid Purchase Order.');
      return;
    }
    const matId = po.lines[0]?.materialId ?? state.rawMaterials[0].id;
    const res = createGrn({
      poId: po.id,
      materialId: matId,
      receivedQty: grnReceivedQty,
      damagedQty: grnDamagedQty,
      rejectedQty: grnRejectedQty,
      supplierBatchNumber: grnBatchNo,
      mfgDate: grnMfgDate,
      expiryDate: grnExpDate,
    });
    if (res.ok) setGrnModalOpen(false);
  };

  const handleSubmitIqc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!iqcTargetGrn) return;
    const res = submitIqc({
      grnId: iqcTargetGrn.id,
      acceptedQty: iqcAccepted,
      rejectedQty: iqcRejected,
      moisturePct: iqcMoisture,
      packagingIntact: iqcPkgOk,
      coaVerified: iqcCoaOk,
      result: iqcResult,
      remarks: iqcRemarks,
    });
    if (res.ok) setIqcTargetGrn(null);
  };

  if (initialTab === 'requests') {
    const cols: TableColumn<PurchaseRequest>[] = [
      { key: 'num', header: 'Request #', render: (r) => <span className="font-mono font-semibold">{r.requestNumber}</span> },
      {
        key: 'mat',
        header: 'Material',
        render: (r) => state.rawMaterials.find((m) => m.id === r.materialId)?.name ?? r.materialId,
      },
      { key: 'fac', header: 'Facility', render: (r) => <span className="font-mono text-xs">{r.facilityId}</span> },
      { key: 'qty', header: 'Quantity', align: 'right', render: (r) => <span className="font-semibold">{r.quantity}</span> },
      { key: 'priority', header: 'Priority', render: (r) => <StatusBadge status={r.priority} /> },
      { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      {
        key: 'act',
        header: 'Actions',
        align: 'right',
        render: (r) =>
          canDo('purchase_requests', 'approve') && r.status === 'Pending' ? (
            <div className="inline-flex gap-1.5">
              <button
                type="button"
                onClick={() => updatePrStatus(r.id, 'Approved')}
                className="p-1.5 text-[#1A7F37] bg-emerald-50 border border-emerald-200 rounded hover:bg-emerald-100"
                title="Approve Request"
              >
                <Check className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => updatePrStatus(r.id, 'Rejected')}
                className="p-1.5 text-[#CF222E] bg-red-50 border border-red-200 rounded hover:bg-red-100"
                title="Reject Request"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <span className="text-xs text-slate-400">—</span>
          ),
      },
    ];

    return (
      <div>
        <PageHeader
          title="Purchase Requests (Requisitions)"
          description="Material replenishment requisitions raised from ROP alerts or production shortages."
          breadcrumbs={[{ label: 'Procurement' }, { label: 'Purchase Requests' }]}
          actions={
            canDo('purchase_requests', 'create') && (
              <button
                type="button"
                onClick={() => setPrModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1F6FEB] rounded-lg"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Purchase Request</span>
              </button>
            )
          }
        />
        <DataTable
          data={state.purchaseRequests.filter((p) => activeFacility === 'ALL' || p.facilityId === activeFacility)}
          columns={cols}
          keyExtractor={(r) => r.id}
          searchPlaceholder="Search PR number or reason..."
          searchFilter={(r, q) => r.requestNumber.toLowerCase().includes(q) || r.reason.toLowerCase().includes(q)}
        />
        <Modal open={prModalOpen} onClose={() => setPrModalOpen(false)} title="New Purchase Request">
          <form onSubmit={handleCreatePr} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Facility</label>
                <select value={prFac} onChange={(e) => setPrFac(e.target.value as 'FAC-A' | 'FAC-B')} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg">
                  {state.facilities.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Priority</label>
                <select value={prPriority} onChange={(e) => setPrPriority(e.target.value as PurchaseRequest['priority'])} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg">
                  <option value="Normal">Normal</option>
                  <option value="High">High</option>
                  <option value="Urgent">Urgent</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Raw Material</label>
                <select value={prMatId} onChange={(e) => setPrMatId(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg">
                  {state.rawMaterials.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Quantity *</label>
                <input type="number" min={1} required value={prQty} onChange={(e) => setPrQty(Number(e.target.value))} className="w-full px-3 py-2 text-sm font-bold border border-slate-300 rounded-lg" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Reason *</label>
              <input type="text" required value={prReason} onChange={(e) => setPrReason(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPrModalOpen(false)} className="px-4 py-2 text-xs border border-slate-300 rounded-lg">Cancel</button>
              <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-[#1F6FEB] rounded-lg">Submit Request</button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  if (initialTab === 'orders') {
    const cols: TableColumn<PurchaseOrder>[] = [
      { key: 'po', header: 'PO Number', render: (r) => <span className="font-mono font-semibold">{r.poNumber}</span> },
      { key: 'sup', header: 'Supplier', render: (r) => state.suppliers.find((s) => s.id === r.supplierId)?.name ?? r.supplierId },
      { key: 'fac', header: 'Facility', render: (r) => <span className="font-mono text-xs">{r.facilityId}</span> },
      { key: 'del', header: 'Expected Del', render: (r) => formatDateDDMMYYYY(r.expectedDelivery) },
      { key: 'tot', header: 'Total (Incl GST)', align: 'right', render: (r) => <span className="font-semibold">{formatINR(r.totalAmount)}</span> },
      { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      {
        key: 'act',
        header: 'Transition',
        align: 'right',
        render: (r) =>
          canDo('purchase_orders', 'approve') && r.status === 'Approved' ? (
            <button
              type="button"
              onClick={() => updatePoStatus(r.id, 'Sent to Supplier')}
              className="px-2.5 py-1 text-xs font-medium text-[#1F6FEB] bg-blue-50 border border-blue-200 rounded"
            >
              Send to Supplier
            </button>
          ) : (
            <span className="text-xs text-slate-400">—</span>
          ),
      },
    ];

    return (
      <div>
        <PageHeader
          title="Purchase Orders"
          description="Supplier purchase orders with GST calculations and GRN receiving status tracking."
          breadcrumbs={[{ label: 'Procurement' }, { label: 'Purchase Orders' }]}
          actions={
            canDo('purchase_orders', 'create') && (
              <button
                type="button"
                onClick={() => setPoModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1F6FEB] rounded-lg"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Purchase Order</span>
              </button>
            )
          }
        />
        <DataTable
          data={state.purchaseOrders.filter((p) => activeFacility === 'ALL' || p.facilityId === activeFacility)}
          columns={cols}
          keyExtractor={(r) => r.id}
          searchPlaceholder="Search PO number..."
          searchFilter={(r, q) => r.poNumber.toLowerCase().includes(q)}
        />
        <Modal open={poModalOpen} onClose={() => setPoModalOpen(false)} title="Create Purchase Order">
          <form onSubmit={handleCreatePo} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Supplier</label>
                <select value={poSupplierId} onChange={(e) => setPoSupplierId(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg">
                  {state.suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Facility</label>
                <select value={poFac} onChange={(e) => setPoFac(e.target.value as 'FAC-A' | 'FAC-B')} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg">
                  {state.facilities.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Material</label>
                <select value={poMatId} onChange={(e) => setPoMatId(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg">
                  {state.rawMaterials.map((m) => <option key={m.id} value={m.id}>{m.name} (₹{m.unitCost}/{m.uom})</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Order Qty *</label>
                <input type="number" min={1} required value={poQty} onChange={(e) => setPoQty(Number(e.target.value))} className="w-full px-3 py-2 text-sm font-bold border border-slate-300 rounded-lg" />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPoModalOpen(false)} className="px-4 py-2 text-xs border border-slate-300 rounded-lg">Cancel</button>
              <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-[#1F6FEB] rounded-lg">Issue PO</button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  if (initialTab === 'grn') {
    const cols: TableColumn<GoodsReceiptNote>[] = [
      { key: 'grn', header: 'GRN #', render: (r) => <span className="font-mono font-semibold">{r.grnNumber}</span> },
      { key: 'po', header: 'PO Ref', render: (r) => <span className="font-mono text-xs">{r.poNumber}</span> },
      { key: 'mat', header: 'Material', render: (r) => state.rawMaterials.find((m) => m.id === r.materialId)?.name ?? r.materialId },
      { key: 'batch', header: 'Supplier Batch', render: (r) => <span className="font-mono text-xs">{r.supplierBatchNumber}</span> },
      { key: 'qty', header: 'Recd / Rej', align: 'right', render: (r) => <span>{r.receivedQty} / {r.rejectedQty}</span> },
      { key: 'iqc', header: 'IQC Status', render: (r) => <StatusBadge status={r.iqcStatus} /> },
    ];

    return (
      <div>
        <PageHeader
          title="Goods Receipt Note (GRN)"
          description="Log incoming supplier material deliveries into Quarantine pending Incoming Quality Inspection."
          breadcrumbs={[{ label: 'Procurement' }, { label: 'Goods Receipt (GRN)' }]}
          actions={
            canDo('grn', 'create') && (
              <button
                type="button"
                onClick={() => setGrnModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1F6FEB] rounded-lg"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Record GRN</span>
              </button>
            )
          }
        />
        <DataTable
          data={state.grns.filter((g) => activeFacility === 'ALL' || g.facilityId === activeFacility)}
          columns={cols}
          keyExtractor={(r) => r.id}
          searchPlaceholder="Search GRN, PO, or supplier batch..."
          searchFilter={(r, q) =>
            r.grnNumber.toLowerCase().includes(q) ||
            r.poNumber.toLowerCase().includes(q) ||
            r.supplierBatchNumber.toLowerCase().includes(q)
          }
        />
        <Modal open={grnModalOpen} onClose={() => setGrnModalOpen(false)} title="Record Goods Receipt Note (GRN)">
          <form onSubmit={handleCreateGrn} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Select Purchase Order</label>
              <select value={grnPoId} onChange={(e) => setGrnPoId(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg">
                {state.purchaseOrders.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.poNumber} ({p.facilityId} · {p.status})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Received Qty *</label>
                <input type="number" min={1} required value={grnReceivedQty} onChange={(e) => setGrnReceivedQty(Number(e.target.value))} className="w-full px-3 py-2 text-sm font-bold border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Damaged Qty</label>
                <input type="number" min={0} value={grnDamagedQty} onChange={(e) => setGrnDamagedQty(Number(e.target.value))} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Rejected Qty</label>
                <input type="number" min={0} value={grnRejectedQty} onChange={(e) => setGrnRejectedQty(Number(e.target.value))} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Supplier Batch *</label>
                <input type="text" required value={grnBatchNo} onChange={(e) => setGrnBatchNo(e.target.value)} className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Mfg Date</label>
                <input type="date" required value={grnMfgDate} onChange={(e) => setGrnMfgDate(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Expiry Date</label>
                <input type="date" required value={grnExpDate} onChange={(e) => setGrnExpDate(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setGrnModalOpen(false)} className="px-4 py-2 text-xs border border-slate-300 rounded-lg">Cancel</button>
              <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-[#1F6FEB] rounded-lg">Create GRN &amp; Quarantine</button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  if (initialTab === 'iqc') {
    const pendingGrns = state.grns.filter((g) => g.iqcStatus === 'Pending IQC');
    const cols: TableColumn<IncomingQC>[] = [
      { key: 'iqc', header: 'IQC #', render: (r) => <span className="font-mono font-semibold">{r.iqcNumber}</span> },
      { key: 'grn', header: 'GRN #', render: (r) => <span className="font-mono text-xs">{r.grnNumber}</span> },
      { key: 'mat', header: 'Material', render: (r) => state.rawMaterials.find((m) => m.id === r.materialId)?.name ?? r.materialId },
      { key: 'batch', header: 'Batch', render: (r) => <span className="font-mono text-xs">{r.batchNumber}</span> },
      { key: 'qty', header: 'Acc / Rej', align: 'right', render: (r) => <span>{r.acceptedQty} / {r.rejectedQty}</span> },
      { key: 'res', header: 'Result', render: (r) => <StatusBadge status={r.result} /> },
    ];

    return (
      <div>
        <PageHeader
          title="Incoming Quality Inspection (IQC)"
          description="Inspect quarantined GRN lots before releasing accepted raw material into FEFO-allocatable stock."
          breadcrumbs={[{ label: 'Procurement' }, { label: 'Incoming Quality (IQC)' }]}
        />

        {pendingGrns.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6">
            <h2 className="text-sm font-semibold text-[#B35900] mb-2">
              GRN Lots Awaiting IQC Release ({pendingGrns.length})
            </h2>
            <div className="space-y-2">
              {pendingGrns.map((g) => (
                <div key={g.id} className="bg-white border border-amber-200 rounded-lg p-3 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <span className="font-mono font-bold">{g.grnNumber}</span> · Batch{' '}
                    <span className="font-mono">{g.supplierBatchNumber}</span> · Qty: <strong>{g.receivedQty}</strong>
                  </div>
                  {canDo('iqc', 'approve') && (
                    <button
                      type="button"
                      onClick={() => {
                        setIqcTargetGrn(g);
                        setIqcAccepted(g.receivedQty - g.rejectedQty);
                        setIqcRejected(g.rejectedQty);
                      }}
                      className="px-3 py-1.5 font-semibold text-white bg-[#1F6FEB] rounded-lg"
                    >
                      Inspect &amp; Release
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <DataTable
          data={state.iqcRecords.filter((i) => activeFacility === 'ALL' || i.facilityId === activeFacility)}
          columns={cols}
          keyExtractor={(r) => r.id}
          searchPlaceholder="Search IQC or GRN number..."
          searchFilter={(r, q) => r.iqcNumber.toLowerCase().includes(q) || r.grnNumber.toLowerCase().includes(q)}
        />

        <Modal
          open={Boolean(iqcTargetGrn)}
          onClose={() => setIqcTargetGrn(null)}
          title={`Incoming Quality Inspection · ${iqcTargetGrn?.grnNumber ?? ''}`}
        >
          {iqcTargetGrn && (
            <form onSubmit={handleSubmitIqc} className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Accepted Qty *</label>
                  <input type="number" min={0} max={iqcTargetGrn.receivedQty} required value={iqcAccepted} onChange={(e) => setIqcAccepted(Number(e.target.value))} className="w-full px-3 py-2 text-sm font-bold border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Rejected Qty</label>
                  <input type="number" min={0} max={iqcTargetGrn.receivedQty} value={iqcRejected} onChange={(e) => setIqcRejected(Number(e.target.value))} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Moisture %</label>
                  <input type="text" value={iqcMoisture} onChange={(e) => setIqcMoisture(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
                </div>
              </div>
              <div className="flex flex-wrap gap-4 text-xs">
                <label className="inline-flex items-center gap-2">
                  <input type="checkbox" checked={iqcPkgOk} onChange={(e) => setIqcPkgOk(e.target.checked)} />
                  <span>Packaging Intact</span>
                </label>
                <label className="inline-flex items-center gap-2">
                  <input type="checkbox" checked={iqcCoaOk} onChange={(e) => setIqcCoaOk(e.target.checked)} />
                  <span>Supplier COA Verified</span>
                </label>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Inspection Result</label>
                <select value={iqcResult} onChange={(e) => setIqcResult(e.target.value as IncomingQC['result'])} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg">
                  <option value="Accepted">Accepted</option>
                  <option value="Partially Accepted">Partially Accepted</option>
                  <option value="On Hold">On Hold</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Inspector Remarks</label>
                <textarea rows={2} value={iqcRemarks} onChange={(e) => setIqcRemarks(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setIqcTargetGrn(null)} className="px-4 py-2 text-xs border border-slate-300 rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-[#1A7F37] rounded-lg">Save IQC Result</button>
              </div>
            </form>
          )}
        </Modal>
      </div>
    );
  }

  // Suppliers Directory
  const supCols: TableColumn<Supplier>[] = [
    { key: 'code', header: 'Code', render: (r) => <span className="font-mono font-semibold">{r.code}</span> },
    { key: 'name', header: 'Supplier Name', render: (r) => <span className="font-medium text-slate-900">{r.name}</span> },
    { key: 'city', header: 'Location', render: (r) => `${r.city}, ${r.state}` },
    { key: 'gstin', header: 'GSTIN', render: (r) => <span className="font-mono text-xs">{r.gstin}</span> },
    { key: 'terms', header: 'Terms', render: (r) => `Net ${r.paymentTermsDays}d` },
    { key: 'rating', header: 'Rating', align: 'right', render: (r) => `${r.rating.toFixed(1)} / 5.0` },
  ];

  return (
    <div>
      <PageHeader
        title="Supplier Management Directory"
        description="Approved raw material and packaging vendors with GSTIN, credit terms, and quality ratings."
        breadcrumbs={[{ label: 'Procurement' }, { label: 'Suppliers' }]}
      />
      <DataTable
        data={state.suppliers}
        columns={supCols}
        keyExtractor={(r) => r.id}
        searchPlaceholder="Search supplier name, city, or GSTIN..."
        searchFilter={(r, q) =>
          r.name.toLowerCase().includes(q) || r.city.toLowerCase().includes(q) || r.gstin.toLowerCase().includes(q)
        }
      />
    </div>
  );
};
