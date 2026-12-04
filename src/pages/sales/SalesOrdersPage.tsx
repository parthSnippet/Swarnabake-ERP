import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, FileText, Plus, Truck } from 'lucide-react';
import { useErp } from '../../contexts/ErpContext';
import { SalesOrder } from '../../types/erp';
import { DataTable, TableColumn } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DEMO_TODAY_ISO, formatDateDDMMYYYY, formatINR } from '../../utils/formatters';

export const SalesOrdersPage: React.FC = () => {
  const {
    state,
    activeFacility,
    canDo,
    executeDailyCutoff,
    createSalesOrder,
    generateInvoiceFromOrder,
    createDispatchFromOrder,
  } = useErp();
  const navigate = useNavigate();

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [createOpen, setCreateOpen] = useState(false);

  const [custId, setCustId] = useState(state.customers[0].id);
  const [facId, setFacId] = useState<'FAC-A' | 'FAC-B'>(activeFacility === 'FAC-B' ? 'FAC-B' : 'FAC-A');
  const [prdId, setPrdId] = useState(state.products[0].id);
  const [qty, setQty] = useState(40);
  const [deliveryDate, setDeliveryDate] = useState('2026-12-05');

  const canCreate = canDo('sales_orders', 'create');
  const canCutoff = canDo('sales_orders', 'approve');

  const rows = useMemo(() => {
    return state.salesOrders.filter(
      (so) =>
        (activeFacility === 'ALL' || so.facilityId === activeFacility) &&
        (statusFilter === 'ALL' || so.orderStatus === statusFilter)
    );
  }, [state.salesOrders, activeFacility, statusFilter]);

  const handleCreateOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const prd = state.products.find((p) => p.id === prdId);
    if (!prd || qty <= 0) return;
    const subtotal = qty * prd.sellingPrice;
    const gstTotal = Number(((subtotal * prd.gstRate) / 100).toFixed(2));
    const res = createSalesOrder({
      customerId: custId,
      facilityId: facId,
      orderDate: DEMO_TODAY_ISO,
      requiredDeliveryDate: deliveryDate,
      lines: [{ productId: prd.id, quantity: qty, unitPrice: prd.sellingPrice, discountPct: 0, gstRate: prd.gstRate }],
      subtotal,
      gstTotal,
      grandTotal: subtotal + gstTotal,
      paymentStatus: 'Unpaid',
      orderStatus: 'Confirmed',
    });
    if (res.ok) setCreateOpen(false);
  };

  const columns: TableColumn<SalesOrder>[] = [
    {
      key: 'num',
      header: 'Order #',
      sortable: true,
      sortValue: (r) => r.orderNumber,
      render: (r) => (
        <div>
          <p className="font-mono font-bold text-slate-900">{r.orderNumber}</p>
          <p className="text-[11px] text-slate-500">
            {r.facilityId} · Del: {formatDateDDMMYYYY(r.requiredDeliveryDate)}
          </p>
        </div>
      ),
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (r) => {
        const c = state.customers.find((cust) => cust.id === r.customerId);
        return (
          <div>
            <p className="font-medium text-slate-900">{c?.name ?? r.customerId}</p>
            <p className="text-[11px] text-slate-500">
              {r.lines.map((l) => `${state.products.find((p) => p.id === l.productId)?.sku} × ${l.quantity}`).join(', ')}
            </p>
          </div>
        );
      },
    },
    {
      key: 'total',
      header: 'Grand Total',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.grandTotal,
      render: (r) => <span className="font-semibold text-slate-900">{formatINR(r.grandTotal)}</span>,
    },
    {
      key: 'status',
      header: 'Order Status',
      render: (r) => <StatusBadge status={r.orderStatus} />,
    },
    {
      key: 'payment',
      header: 'Payment',
      render: (r) => <StatusBadge status={r.paymentStatus} />,
    },
    {
      key: 'actions',
      header: 'Workflow Actions',
      align: 'right',
      render: (r) => (
        <div className="inline-flex items-center gap-1.5">
          {r.orderStatus === 'Ready for Dispatch' && (
            <button
              type="button"
              onClick={() =>
                createDispatchFromOrder({
                  salesOrderId: r.id,
                  driverId: 'USR-12',
                  vehicleNumber: 'KA-01-EA-4412',
                  routeName: 'North Bengaluru',
                  cratesIssued: 5,
                })
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#1F6FEB] bg-blue-50 border border-blue-200 rounded hover:bg-blue-100"
            >
              <Truck className="w-3.5 h-3.5" />
              <span>Dispatch</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              const res = generateInvoiceFromOrder(r.id);
              if (res.ok) navigate('/erp/finance/gst-invoices');
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Invoice</span>
          </button>
        </div>
      ),
    },
  ];

  const cutoffTargetFacility: 'FAC-A' | 'FAC-B' = activeFacility === 'FAC-B' ? 'FAC-B' : 'FAC-A';

  return (
    <div>
      <PageHeader
        title="O1 · Sales Orders & Daily Cut-Off Control"
        description="Manage distributor and contractor orders, enforce credit checks, and trigger daily production cut-off consolidation."
        breadcrumbs={[{ label: 'Sales & Customers' }, { label: 'Sales Orders' }]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {canCutoff && (
              <button
                type="button"
                onClick={() => {
                  const count = executeDailyCutoff(cutoffTargetFacility);
                  if (count > 0) {
                    navigate('/erp/production/planning');
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Execute Daily Cut-Off ({cutoffTargetFacility})</span>
              </button>
            )}
            {canCreate && (
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1F6FEB] rounded-lg hover:bg-[#1a5fd0]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Sales Order</span>
              </button>
            )}
          </div>
        }
      />

      <DataTable
        data={rows}
        columns={columns}
        keyExtractor={(r) => r.id}
        searchPlaceholder="Search order number or customer..."
        searchFilter={(r, q) =>
          r.orderNumber.toLowerCase().includes(q) ||
          (state.customers.find((c) => c.id === r.customerId)?.name.toLowerCase().includes(q) ?? false)
        }
        filterSlot={
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs bg-white border border-slate-300 rounded-lg px-2.5 py-1.5"
          >
            <option value="ALL">All Order Statuses</option>
            <option value="Draft">Draft (Held)</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Pending Production">Pending Production</option>
            <option value="Ready for Dispatch">Ready for Dispatch</option>
            <option value="Dispatched">Dispatched</option>
            <option value="Delivered">Delivered</option>
          </select>
        }
      />

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Sales Order">
        <form onSubmit={handleCreateOrder} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Customer *</label>
              <select value={custId} onChange={(e) => setCustId(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg">
                {state.customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} (Credit Avail: {formatINR(Math.max(0, c.creditLimit - c.currentReceivables))})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Dispatch Facility</label>
              <select value={facId} onChange={(e) => setFacId(e.target.value as 'FAC-A' | 'FAC-B')} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg">
                {state.facilities.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Bakery Product SKU *</label>
              <select value={prdId} onChange={(e) => setPrdId(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg">
                {state.products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.sku} — {p.name} (₹{p.sellingPrice} + {p.gstRate}% GST)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Quantity *</label>
              <input type="number" min={1} required value={qty} onChange={(e) => setQty(Number(e.target.value))} className="w-full px-3 py-2 text-sm font-bold border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Required Delivery Date</label>
            <input type="date" required value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 text-xs border border-slate-300 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-[#1F6FEB] rounded-lg">Confirm Order</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
