import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useErp } from '../../contexts/ErpContext';
import { PageHeader } from '../../components/common/PageHeader';
import { exportRecordsToCsv, formatDateDDMMYYYY, formatINR, getDaysToExpiry } from '../../utils/formatters';

type ReportCategory = 'Production' | 'Inventory' | 'Procurement' | 'Sales' | 'Dispatch' | 'Finance';

export const ReportsPage: React.FC = () => {
  const { state, activeFacility } = useErp();
  const [category, setCategory] = useState<ReportCategory>('Production');

  const scopedWos = state.workOrders.filter((w) => activeFacility === 'ALL' || w.facilityId === activeFacility);
  const scopedBatches = state.batches.filter((b) => activeFacility === 'ALL' || b.facilityId === activeFacility);
  const scopedOrders = state.salesOrders.filter((s) => activeFacility === 'ALL' || s.facilityId === activeFacility);
  const scopedPos = state.purchaseOrders.filter((p) => activeFacility === 'ALL' || p.facilityId === activeFacility);
  const scopedDispatches = state.dispatches.filter((d) => activeFacility === 'ALL' || d.facilityId === activeFacility);
  const scopedInvoices = state.invoices.filter((i) => activeFacility === 'ALL' || i.facilityId === activeFacility);

  const chartData = useMemo<Record<string, string | number>[]>(() => {
    if (category === 'Production') {
      return scopedWos.map((w) => ({
        name: w.woNumber,
        Planned: w.plannedQty,
        Actual: w.actualQty,
        Wastage: w.wastageQty + w.rejectedQty,
      }));
    }
    if (category === 'Inventory') {
      return [
        {
          name: 'Raw Material',
          Value: Math.round(scopedBatches.filter((b) => b.itemKind === 'RM').reduce((s, b) => s + b.availableQty * b.unitCost, 0)),
        },
        {
          name: 'Finished Goods',
          Value: Math.round(scopedBatches.filter((b) => b.itemKind === 'FG').reduce((s, b) => s + b.availableQty * b.unitCost, 0)),
        },
      ];
    }
    return scopedOrders.map((o) => ({
      name: o.orderNumber,
      Amount: Math.round(o.grandTotal),
    }));
  }, [category, scopedWos, scopedBatches, scopedOrders]);

  const handleExportCurrent = () => {
    if (category === 'Production') {
      exportRecordsToCsv(
        'production_report.csv',
        scopedWos.map((w) => ({
          WO: w.woNumber,
          Facility: w.facilityId,
          Planned: w.plannedQty,
          Actual: w.actualQty,
          Rejected: w.rejectedQty,
          Wastage: w.wastageQty,
          Status: w.status,
        }))
      );
    } else if (category === 'Inventory') {
      exportRecordsToCsv(
        'inventory_batch_report.csv',
        scopedBatches.map((b) => ({
          Batch: b.batchNumber,
          Facility: b.facilityId,
          Kind: b.itemKind,
          AvailQty: b.availableQty,
          Expiry: b.expiryDate,
          QC: b.qualityStatus,
        }))
      );
    } else if (category === 'Sales') {
      exportRecordsToCsv(
        'sales_report.csv',
        scopedOrders.map((o) => ({
          Order: o.orderNumber,
          Facility: o.facilityId,
          GrandTotal: o.grandTotal,
          OrderStatus: o.orderStatus,
          PaymentStatus: o.paymentStatus,
        }))
      );
    } else {
      exportRecordsToCsv(
        `${category.toLowerCase()}_report.csv`,
        scopedInvoices.map((i) => ({
          Invoice: i.invoiceNumber,
          Facility: i.facilityId,
          GrandTotal: i.grandTotal,
          Paid: i.paidAmount,
          Status: i.status,
        }))
      );
    }
  };

  return (
    <div>
      <PageHeader
        title="Enterprise Reports & Operational Analytics"
        description="Consolidated reports across Production, Inventory, Procurement, Sales, Dispatch, and GST Finance."
        breadcrumbs={[{ label: 'Reports' }, { label: category }]}
        actions={
          <button
            type="button"
            onClick={handleExportCurrent}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1F6FEB] rounded-lg hover:bg-[#1a5fd0]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export {category} CSV</span>
          </button>
        }
      />

      {/* Category Switcher */}
      <div className="flex flex-wrap gap-2 mb-6">
        {(['Production', 'Inventory', 'Procurement', 'Sales', 'Dispatch', 'Finance'] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors ${
              category === cat ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {cat} Reports
          </button>
        ))}
      </div>

      {/* Summary Chart */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 mb-6">
        <h2 className="text-base font-semibold text-slate-900 mb-3">{category} Visual Summary</h2>
        <div className="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              {category === 'Production' ? (
                <>
                  <Bar dataKey="Planned" fill="#94A3B8" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Actual" fill="#1F6FEB" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Wastage" fill="#CF222E" radius={[4, 4, 0, 0]} />
                </>
              ) : category === 'Inventory' ? (
                <Bar dataKey="Value" fill="#1A7F37" radius={[4, 4, 0, 0]} />
              ) : (
                <Bar dataKey="Amount" fill="#1F6FEB" radius={[4, 4, 0, 0]} />
              )}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Category Detail Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        {category === 'Production' && (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <th className="p-3">Work Order</th>
                <th className="p-3">Product</th>
                <th className="p-3 text-right">Planned</th>
                <th className="p-3 text-right">Good Output</th>
                <th className="p-3 text-right">Wastage + Rejects</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {scopedWos.map((w) => (
                <tr key={w.id}>
                  <td className="p-3 font-mono font-semibold">{w.woNumber}</td>
                  <td className="p-3">{state.products.find((p) => p.id === w.productId)?.name}</td>
                  <td className="p-3 text-right tabular-nums">{w.plannedQty}</td>
                  <td className="p-3 text-right tabular-nums font-semibold text-[#1A7F37]">{w.actualQty}</td>
                  <td className="p-3 text-right tabular-nums text-[#CF222E]">{w.wastageQty + w.rejectedQty}</td>
                  <td className="p-3">{w.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {category === 'Inventory' && (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <th className="p-3">Batch Number</th>
                <th className="p-3">Type</th>
                <th className="p-3 text-right">Available</th>
                <th className="p-3">Expiry</th>
                <th className="p-3 text-right">Days Left</th>
                <th className="p-3 text-right">Valuation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {scopedBatches.map((b) => (
                <tr key={b.id}>
                  <td className="p-3 font-mono font-semibold">{b.batchNumber}</td>
                  <td className="p-3">{b.itemKind}</td>
                  <td className="p-3 text-right tabular-nums">{b.availableQty}</td>
                  <td className="p-3 tabular-nums">{formatDateDDMMYYYY(b.expiryDate)}</td>
                  <td className="p-3 text-right tabular-nums">{getDaysToExpiry(b.expiryDate)}d</td>
                  <td className="p-3 text-right tabular-nums font-semibold">{formatINR(b.availableQty * b.unitCost)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {category === 'Procurement' && (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <th className="p-3">PO Number</th>
                <th className="p-3">Supplier</th>
                <th className="p-3">Order Date</th>
                <th className="p-3 text-right">Total Amount</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {scopedPos.map((po) => (
                <tr key={po.id}>
                  <td className="p-3 font-mono font-semibold">{po.poNumber}</td>
                  <td className="p-3">{state.suppliers.find((s) => s.id === po.supplierId)?.name}</td>
                  <td className="p-3">{formatDateDDMMYYYY(po.orderDate)}</td>
                  <td className="p-3 text-right tabular-nums font-semibold">{formatINR(po.totalAmount)}</td>
                  <td className="p-3">{po.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {category === 'Sales' && (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <th className="p-3">Order #</th>
                <th className="p-3">Customer</th>
                <th className="p-3">Delivery Date</th>
                <th className="p-3 text-right">Grand Total</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {scopedOrders.map((so) => (
                <tr key={so.id}>
                  <td className="p-3 font-mono font-semibold">{so.orderNumber}</td>
                  <td className="p-3">{state.customers.find((c) => c.id === so.customerId)?.name}</td>
                  <td className="p-3">{formatDateDDMMYYYY(so.requiredDeliveryDate)}</td>
                  <td className="p-3 text-right tabular-nums font-semibold">{formatINR(so.grandTotal)}</td>
                  <td className="p-3">{so.orderStatus}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {category === 'Dispatch' && (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <th className="p-3">DN #</th>
                <th className="p-3">Driver</th>
                <th className="p-3">Route</th>
                <th className="p-3 text-right">Crates Out / Ret</th>
                <th className="p-3 text-right">Cash Collected</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {scopedDispatches.map((d) => (
                <tr key={d.id}>
                  <td className="p-3 font-mono font-semibold">{d.dnNumber}</td>
                  <td className="p-3">{d.driverName}</td>
                  <td className="p-3">{d.routeName}</td>
                  <td className="p-3 text-right tabular-nums">{d.cratesIssued} / {d.cratesReturned}</td>
                  <td className="p-3 text-right tabular-nums font-semibold">{formatINR(d.cashCollected + d.digitalCollected)}</td>
                  <td className="p-3">{d.deliveryStatus}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {category === 'Finance' && (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <th className="p-3">Invoice #</th>
                <th className="p-3">Customer</th>
                <th className="p-3 text-right">Taxable</th>
                <th className="p-3 text-right">Total Tax</th>
                <th className="p-3 text-right">Grand Total</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {scopedInvoices.map((i) => (
                <tr key={i.id}>
                  <td className="p-3 font-mono font-semibold">{i.invoiceNumber}</td>
                  <td className="p-3">{state.customers.find((c) => c.id === i.customerId)?.name}</td>
                  <td className="p-3 text-right tabular-nums">{formatINR(i.taxableTotal)}</td>
                  <td className="p-3 text-right tabular-nums">{formatINR(i.cgstTotal + i.sgstTotal + i.igstTotal)}</td>
                  <td className="p-3 text-right tabular-nums font-semibold">{formatINR(i.grandTotal)}</td>
                  <td className="p-3">{i.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
