import React, { useMemo, useState } from 'react';
import { FileCheck2, Plus, Printer } from 'lucide-react';
import { toast } from 'sonner';
import { useErp } from '../../contexts/ErpContext';
import { ExpenseEntry, InvoiceRecord, PaymentEntry } from '../../types/erp';
import { DataTable, TableColumn } from '../../components/common/DataTable';
import { KpiCard } from '../../components/common/KpiCard';
import { Modal } from '../../components/common/Modal';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DEMO_TODAY_ISO, formatDateDDMMYYYY, formatINR } from '../../utils/formatters';

type FinanceTab = 'dashboard' | 'invoices' | 'payments' | 'expenses' | 'reconciliation';

export const FinancePage: React.FC<{ initialTab: FinanceTab }> = ({ initialTab }) => {
  const {
    state,
    currentUser,
    activeFacility,
    canDo,
    simulateIrnGeneration,
    recordInvoicePayment,
    addExpense,
    settleDriverCash,
  } = useErp();

  const [previewInv, setPreviewInv] = useState<InvoiceRecord | null>(null);
  const [payInv, setPayInv] = useState<InvoiceRecord | null>(null);
  const [payAmount, setPayAmount] = useState(0);
  const [payMode, setPayMode] = useState<PaymentEntry['mode']>('UPI');
  const [payRef, setPayRef] = useState('UPI/DEMO-992014');

  const [expModalOpen, setExpModalOpen] = useState(false);
  const [expCat, setExpCat] = useState<ExpenseEntry['category']>('Oven Gas & Power');
  const [expVendor, setExpVendor] = useState('');
  const [expAmount, setExpAmount] = useState(12500);
  const [expFac, setExpFac] = useState<'FAC-A' | 'FAC-B'>(activeFacility === 'FAC-B' ? 'FAC-B' : 'FAC-A');

  const scopedInvoices = useMemo(
    () => state.invoices.filter((i) => activeFacility === 'ALL' || i.facilityId === activeFacility),
    [state.invoices, activeFacility]
  );

  const summary = useMemo(() => {
    const invoiced = scopedInvoices.reduce((s, i) => s + i.grandTotal, 0);
    const collected = scopedInvoices.reduce((s, i) => s + i.paidAmount, 0);
    const expenses = state.expenses
      .filter((e) => activeFacility === 'ALL' || e.facilityId === activeFacility)
      .reduce((s, e) => s + e.amount, 0);
    const gstLiability = scopedInvoices.reduce((s, i) => s + i.cgstTotal + i.sgstTotal + i.igstTotal, 0);
    const payables = state.purchaseOrders
      .filter((p) => (activeFacility === 'ALL' || p.facilityId === activeFacility) && p.status !== 'Cancelled')
      .reduce((s, p) => s + p.totalAmount, 0);
    const receivables = state.customers.reduce((s, c) => s + c.currentReceivables, 0);
    return { invoiced, collected, expenses, gstLiability, payables, receivables };
  }, [scopedInvoices, state.expenses, state.purchaseOrders, state.customers, activeFacility]);

  if (initialTab === 'dashboard') {
    return (
      <div>
        <PageHeader
          title="D5 · Finance, GST & Cash Reconciliation Dashboard"
          description="Monitor invoiced revenue, CGST/SGST/IGST tax outputs, expenses, supplier payables, and customer receivables."
          breadcrumbs={[{ label: 'Finance' }, { label: 'Financial Dashboard' }]}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
          <KpiCard label="Total GST Invoiced" value={formatINR(summary.invoiced)} detail={`Collected: ${formatINR(summary.collected)}`} tone="info" to="/erp/finance/gst-invoices" />
          <KpiCard label="Output GST Liability" value={formatINR(summary.gstLiability)} detail="CGST + SGST + IGST (Mock GSTR-1)" to="/erp/finance/gst-invoices" />
          <KpiCard label="Outstanding AR Receivables" value={formatINR(summary.receivables)} detail="Across 40 customer accounts" tone="warning" to="/erp/sales/payments" />
          <KpiCard label="Plant Operating Expenses" value={formatINR(summary.expenses)} detail="Power, fuel, freight & spares" to="/erp/finance/expenses" />
          <KpiCard label="Open Supplier Payables (PO)" value={formatINR(summary.payables)} detail="Three-way match pipeline" to="/erp/procurement/orders" />
          <KpiCard
            label="Pending Driver Cash Settlements"
            value={String(state.cashSettlements.filter((s) => s.status !== 'Settled').length)}
            detail="Awaiting cashier verification"
            to="/erp/finance/reconciliation"
          />
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="text-base font-semibold text-slate-900 mb-3">GST Tax Summary Breakdown</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <p className="text-slate-500">Intra-State CGST</p>
              <p className="text-xl font-bold text-slate-900 tabular-nums mt-1">
                {formatINR(scopedInvoices.reduce((s, i) => s + i.cgstTotal, 0))}
              </p>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <p className="text-slate-500">Intra-State SGST</p>
              <p className="text-xl font-bold text-slate-900 tabular-nums mt-1">
                {formatINR(scopedInvoices.reduce((s, i) => s + i.sgstTotal, 0))}
              </p>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <p className="text-slate-500">Inter-State IGST</p>
              <p className="text-xl font-bold text-slate-900 tabular-nums mt-1">
                {formatINR(scopedInvoices.reduce((s, i) => s + i.igstTotal, 0))}
              </p>
            </div>
          </div>
          <p className="text-xs text-slate-500 mt-4">
            Integration Status: GST Portal &amp; IRP e-Invoicing are simulated locally for demo evaluation (not connected to live government GSP endpoints).
          </p>
        </div>
      </div>
    );
  }

  if (initialTab === 'invoices') {
    const cols: TableColumn<InvoiceRecord>[] = [
      { key: 'num', header: 'Invoice #', render: (r) => <span className="font-mono font-bold">{r.invoiceNumber}</span> },
      { key: 'cust', header: 'Customer', render: (r) => state.customers.find((c) => c.id === r.customerId)?.name ?? r.customerId },
      { key: 'taxable', header: 'Taxable', align: 'right', render: (r) => formatINR(r.taxableTotal) },
      {
        key: 'gst',
        header: 'GST Split',
        align: 'right',
        render: (r) =>
          r.isInterstate ? (
            <span>IGST {formatINR(r.igstTotal)}</span>
          ) : (
            <span>C+S {formatINR(r.cgstTotal + r.sgstTotal)}</span>
          ),
      },
      { key: 'tot', header: 'Grand Total', align: 'right', render: (r) => <span className="font-bold">{formatINR(r.grandTotal)}</span> },
      { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      {
        key: 'act',
        header: 'Actions',
        align: 'right',
        render: (r) => (
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPreviewInv(r)}
              className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50"
            >
              View / Print
            </button>
            {!r.irnSimulated && (
              <button
                type="button"
                onClick={() => simulateIrnGeneration(r.id)}
                className="px-2.5 py-1 text-xs font-medium text-[#1F6FEB] bg-blue-50 border border-blue-200 rounded hover:bg-blue-100"
              >
                Simulate IRN
              </button>
            )}
            {r.status !== 'Paid' && (
              <button
                type="button"
                onClick={() => {
                  setPayInv(r);
                  setPayAmount(Number((r.grandTotal - r.paidAmount).toFixed(2)));
                }}
                className="px-2.5 py-1 text-xs font-semibold text-white bg-[#1A7F37] rounded hover:bg-emerald-800"
              >
                Record Pay
              </button>
            )}
          </div>
        ),
      },
    ];

    return (
      <div>
        <PageHeader
          title="F1 · GST Tax Invoices & Simulated e-Invoicing"
          description="View HSN-level CGST/SGST/IGST tax splits, record payments, and run simulated IRN / e-Way Bill workflows (GST portal not connected)."
          breadcrumbs={[{ label: 'Finance' }, { label: 'GST Invoices' }]}
        />

        <DataTable
          data={scopedInvoices}
          columns={cols}
          keyExtractor={(r) => r.id}
          searchPlaceholder="Search invoice number or customer..."
          searchFilter={(r, q) =>
            r.invoiceNumber.toLowerCase().includes(q) ||
            (state.customers.find((c) => c.id === r.customerId)?.name.toLowerCase().includes(q) ?? false)
          }
        />

        {/* Invoice Print / Preview Modal */}
        <Modal
          open={Boolean(previewInv)}
          onClose={() => setPreviewInv(null)}
          title={previewInv ? `GST Tax Invoice · ${previewInv.invoiceNumber}` : ''}
          maxWidthClass="max-w-3xl"
          footer={
            <button
              type="button"
              onClick={() => {
                toast.info('Simulated Invoice Print: Prepared tax invoice layout.');
                window.print();
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1F6FEB] rounded-lg"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Tax Invoice</span>
            </button>
          }
        >
          {previewInv && (
            <div className="space-y-4 text-xs">
              <div className="flex justify-between items-start border-b border-slate-200 pb-3">
                <div>
                  <p className="font-bold text-sm text-slate-900">SwarnaBake Foods Pvt. Ltd. ({previewInv.facilityId})</p>
                  <p className="text-slate-600">
                    GSTIN: {state.facilities.find((f) => f.id === previewInv.facilityId)?.gstin}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-mono font-bold text-slate-900">{previewInv.invoiceNumber}</p>
                  <p className="text-slate-600">Date: {formatDateDDMMYYYY(previewInv.invoiceDate)} · Due: {formatDateDDMMYYYY(previewInv.dueDate)}</p>
                </div>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <p className="font-semibold text-slate-900">
                  Bill To: {state.customers.find((c) => c.id === previewInv.customerId)?.name}
                </p>
                <p className="text-slate-600">
                  GSTIN: {state.customers.find((c) => c.id === previewInv.customerId)?.gstin} ·{' '}
                  {previewInv.isInterstate ? 'Inter-State Supply (IGST)' : 'Intra-State Supply (CGST + SGST)'}
                </p>
              </div>

              <table className="w-full text-left border border-slate-200">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className="p-2">Product</th>
                    <th className="p-2">HSN</th>
                    <th className="p-2 text-right">Qty</th>
                    <th className="p-2 text-right">Taxable</th>
                    <th className="p-2 text-right">Tax</th>
                    <th className="p-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {previewInv.lines.map((l, idx) => (
                    <tr key={`${l.productId}-${idx}`}>
                      <td className="p-2 font-medium">{state.products.find((p) => p.id === l.productId)?.name}</td>
                      <td className="p-2 font-mono">{l.hsnCode}</td>
                      <td className="p-2 text-right tabular-nums">{l.quantity}</td>
                      <td className="p-2 text-right tabular-nums">{formatINR(l.taxableAmount)}</td>
                      <td className="p-2 text-right tabular-nums">{formatINR(l.cgst + l.sgst + l.igst)} ({l.gstRate}%)</td>
                      <td className="p-2 text-right font-semibold tabular-nums">{formatINR(l.lineTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="flex flex-col sm:flex-row justify-between gap-4 pt-2">
                <div className="p-3 rounded-lg border border-blue-200 bg-blue-50/60 flex-1">
                  <p className="font-semibold text-[#1F6FEB] flex items-center gap-1.5">
                    <FileCheck2 className="w-4 h-4" />
                    <span>IRN &amp; e-Way Bill: Demo Simulation (GST Portal Not Connected)</span>
                  </p>
                  <p className="font-mono text-[11px] text-slate-700 mt-1">
                    {previewInv.irnSimulated ? `Simulated IRN: ${previewInv.irnSimulated}` : 'Simulated IRN not generated yet.'}
                  </p>
                  {previewInv.eWayBillSimulated && (
                    <p className="font-mono text-[11px] text-slate-700">Simulated e-Way Bill: {previewInv.eWayBillSimulated}</p>
                  )}
                </div>
                <div className="text-right space-y-1">
                  <p>Taxable: <strong>{formatINR(previewInv.taxableTotal)}</strong></p>
                  <p>Total Tax: <strong>{formatINR(previewInv.cgstTotal + previewInv.sgstTotal + previewInv.igstTotal)}</strong></p>
                  <p className="text-base font-bold text-slate-900">Grand Total: {formatINR(previewInv.grandTotal)}</p>
                  <p className="text-[#1A7F37]">Paid: {formatINR(previewInv.paidAmount)}</p>
                </div>
              </div>
            </div>
          )}
        </Modal>

        {/* Record Payment Modal */}
        <Modal
          open={Boolean(payInv)}
          onClose={() => setPayInv(null)}
          title={`Record Payment · ${payInv?.invoiceNumber ?? ''}`}
          maxWidthClass="max-w-md"
        >
          {payInv && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const res = recordInvoicePayment({
                  invoiceId: payInv.id,
                  amount: payAmount,
                  mode: payMode,
                  referenceNo: payRef,
                });
                if (res.ok) setPayInv(null);
              }}
              className="space-y-4"
            >
              <p className="text-xs text-slate-600">
                Outstanding Balance: <strong className="text-slate-900">{formatINR(payInv.grandTotal - payInv.paidAmount)}</strong>
              </p>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Amount Received (₹) *</label>
                <input type="number" step="0.01" min={1} required value={payAmount} onChange={(e) => setPayAmount(Number(e.target.value))} className="w-full px-3 py-2 text-sm font-bold border border-slate-300 rounded-lg tabular-nums" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Payment Mode</label>
                  <select value={payMode} onChange={(e) => setPayMode(e.target.value as PaymentEntry['mode'])} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg">
                    <option value="UPI">UPI</option>
                    <option value="NEFT/RTGS">NEFT/RTGS</option>
                    <option value="Cash">Cash</option>
                    <option value="Cheque">Cheque</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Reference #</label>
                  <input type="text" required value={payRef} onChange={(e) => setPayRef(e.target.value)} className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg" />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setPayInv(null)} className="px-4 py-2 text-xs border border-slate-300 rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-[#1A7F37] rounded-lg">Post Receipt</button>
              </div>
            </form>
          )}
        </Modal>
      </div>
    );
  }

  if (initialTab === 'payments') {
    const cols: TableColumn<PaymentEntry>[] = [
      { key: 'rcpt', header: 'Receipt #', render: (r) => <span className="font-mono font-semibold">{r.receiptNumber}</span> },
      { key: 'inv', header: 'Invoice #', render: (r) => <span className="font-mono text-xs">{r.invoiceNumber}</span> },
      { key: 'cust', header: 'Customer', render: (r) => state.customers.find((c) => c.id === r.customerId)?.name ?? r.customerId },
      { key: 'date', header: 'Date', render: (r) => formatDateDDMMYYYY(r.date) },
      { key: 'mode', header: 'Mode', render: (r) => `${r.mode} (${r.referenceNo})` },
      { key: 'amt', header: 'Amount', align: 'right', render: (r) => <span className="font-bold text-[#1A7F37]">{formatINR(r.amount)}</span> },
    ];
    return (
      <div>
        <PageHeader
          title="Customer Payment Receipts"
          description="Audit trail of UPI, NEFT, cheque, and cash collections reconciled against GST invoices."
          breadcrumbs={[{ label: 'Finance' }, { label: 'Payments' }]}
        />
        <DataTable
          data={state.payments.filter((p) => activeFacility === 'ALL' || p.facilityId === activeFacility)}
          columns={cols}
          keyExtractor={(r) => r.id}
          searchPlaceholder="Search receipt or invoice number..."
          searchFilter={(r, q) => r.receiptNumber.toLowerCase().includes(q) || r.invoiceNumber.toLowerCase().includes(q)}
        />
      </div>
    );
  }

  if (initialTab === 'expenses') {
    const cols: TableColumn<ExpenseEntry>[] = [
      { key: 'num', header: 'Expense #', render: (r) => <span className="font-mono font-semibold">{r.expenseNumber}</span> },
      { key: 'fac', header: 'Facility', render: (r) => <span className="font-mono text-xs">{r.facilityId}</span> },
      { key: 'cat', header: 'Category', render: (r) => r.category },
      { key: 'pay', header: 'Payee', render: (r) => r.vendorOrPayee },
      { key: 'date', header: 'Date', render: (r) => formatDateDDMMYYYY(r.date) },
      { key: 'amt', header: 'Amount', align: 'right', render: (r) => <span className="font-bold">{formatINR(r.amount)}</span> },
    ];

    return (
      <div>
        <PageHeader
          title="Plant & Fleet Operating Expenses"
          description="Track oven PNG gas, electricity, fleet diesel, cold storage, and machinery maintenance costs."
          breadcrumbs={[{ label: 'Finance' }, { label: 'Expenses' }]}
          actions={
            canDo('expenses', 'create') && (
              <button
                type="button"
                onClick={() => setExpModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1F6FEB] rounded-lg"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Log Expense</span>
              </button>
            )
          }
        />

        <DataTable
          data={state.expenses.filter((e) => activeFacility === 'ALL' || e.facilityId === activeFacility)}
          columns={cols}
          keyExtractor={(r) => r.id}
          searchPlaceholder="Search expense # or payee..."
          searchFilter={(r, q) => r.expenseNumber.toLowerCase().includes(q) || r.vendorOrPayee.toLowerCase().includes(q)}
        />

        <Modal open={expModalOpen} onClose={() => setExpModalOpen(false)} title="Record Operating Expense" maxWidthClass="max-w-md">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!expVendor.trim() || expAmount <= 0) {
                toast.error('Payee and positive amount are required.');
                return;
              }
              addExpense({
                facilityId: expFac,
                date: DEMO_TODAY_ISO,
                category: expCat,
                vendorOrPayee: expVendor,
                amount: expAmount,
                paymentMode: 'Bank Transfer',
                approvedBy: currentUser?.name ?? 'Accountant',
              });
              setExpModalOpen(false);
              setExpVendor('');
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Facility</label>
                <select value={expFac} onChange={(e) => setExpFac(e.target.value as 'FAC-A' | 'FAC-B')} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg">
                  {state.facilities.map((f) => <option key={f.id} value={f.id}>{f.id}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                <select value={expCat} onChange={(e) => setExpCat(e.target.value as ExpenseEntry['category'])} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg">
                  <option value="Oven Gas & Power">Oven Gas &amp; Power</option>
                  <option value="Fuel & Diesel">Fuel &amp; Diesel</option>
                  <option value="Plant Maintenance">Plant Maintenance</option>
                  <option value="Packaging Freight">Packaging Freight</option>
                  <option value="Cold Storage">Cold Storage</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Vendor / Payee *</label>
              <input type="text" required value={expVendor} onChange={(e) => setExpVendor(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Amount (₹) *</label>
              <input type="number" min={1} required value={expAmount} onChange={(e) => setExpAmount(Number(e.target.value))} className="w-full px-3 py-2 text-sm font-bold border border-slate-300 rounded-lg tabular-nums" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setExpModalOpen(false)} className="px-4 py-2 text-xs border border-slate-300 rounded-lg">Cancel</button>
              <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-[#1F6FEB] rounded-lg">Save Expense</button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  // Cash Reconciliation View
  return (
    <div>
      <PageHeader
        title="Cashier & Route Collection Reconciliation"
        description="Compare expected POD cash collections against physical cash handed over by delivery personnel."
        breadcrumbs={[{ label: 'Finance' }, { label: 'Cash Reconciliation' }]}
      />
      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <th className="p-3">Settlement #</th>
              <th className="p-3">Driver</th>
              <th className="p-3 text-right">Expected Cash</th>
              <th className="p-3 text-right">Actual Handed</th>
              <th className="p-3 text-right">Difference</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {state.cashSettlements.map((s) => (
              <tr key={s.id}>
                <td className="p-3 font-mono font-semibold">{s.settlementNumber}</td>
                <td className="p-3">{s.driverName}</td>
                <td className="p-3 text-right tabular-nums">{formatINR(s.expectedCash)}</td>
                <td className="p-3 text-right tabular-nums">{formatINR(s.actualCashHanded)}</td>
                <td className={`p-3 text-right tabular-nums font-bold ${s.difference < 0 ? 'text-[#CF222E]' : 'text-[#1A7F37]'}`}>
                  {formatINR(s.difference)}
                </td>
                <td className="p-3"><StatusBadge status={s.status} /></td>
                <td className="p-3 text-right">
                  {s.status !== 'Settled' ? (
                    <button
                      type="button"
                      onClick={() => settleDriverCash(s.id, s.expectedCash)}
                      className="px-2.5 py-1 text-xs font-semibold text-white bg-[#1A7F37] rounded"
                    >
                      Mark Settled (Exact)
                    </button>
                  ) : (
                    <span className="text-slate-400">Verified</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
