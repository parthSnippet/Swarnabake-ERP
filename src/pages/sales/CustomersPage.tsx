import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { useErp } from '../../contexts/ErpContext';
import { Customer } from '../../types/erp';
import { DataTable, TableColumn } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { formatINR } from '../../utils/formatters';

export const CustomersPage: React.FC = () => {
  const { state, canDo, createCustomer } = useErp();
  const [modalOpen, setModalOpen] = useState(false);

  const [name, setName] = useState('');
  const [category, setCategory] = useState<Customer['category']>('Distributor');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('Bengaluru');
  const [stateName, setStateName] = useState('Karnataka');
  const [gstin, setGstin] = useState('29AABCS9999A1Z5');
  const [creditLimit, setCreditLimit] = useState(250000);
  const [minShelfDays, setMinShelfDays] = useState(3);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.includes('@') || phone.trim().length < 8) {
      toast.error('Please enter valid customer name, email, and phone number.');
      return;
    }
    createCustomer({
      name,
      category,
      contactPerson: contactPerson || 'Procurement Desk',
      phone,
      email,
      billingAddress: `${city}, ${stateName}`,
      shippingAddress: `${city}, ${stateName}`,
      city,
      state: stateName,
      stateCode: stateName === 'Maharashtra' ? '27' : '29',
      gstin,
      creditLimit,
      currentReceivables: 0,
      paymentTermsDays: 15,
      minRemainingShelfLifeDays: minShelfDays,
      activeCrateBalance: 0,
      routeName: stateName === 'Maharashtra' ? 'Pune Central' : 'North Bengaluru',
      active: true,
    });
    setModalOpen(false);
    setName('');
  };

  const columns: TableColumn<Customer>[] = [
    { key: 'code', header: 'Code', render: (r) => <span className="font-mono font-semibold">{r.code}</span> },
    {
      key: 'name',
      header: 'Customer / Distributor',
      sortable: true,
      sortValue: (r) => r.name,
      render: (r) => (
        <div>
          <p className="font-semibold text-slate-900">{r.name}</p>
          <p className="text-[11px] text-slate-500">
            {r.category} · {r.city} · Route: {r.routeName}
          </p>
        </div>
      ),
    },
    { key: 'gstin', header: 'GSTIN', render: (r) => <span className="font-mono text-xs">{r.gstin}</span> },
    {
      key: 'credit',
      header: 'Credit Limit / AR',
      align: 'right',
      render: (r) => (
        <div>
          <p className="font-semibold text-slate-900">{formatINR(r.currentReceivables)}</p>
          <p className="text-[11px] text-slate-500">Limit: {formatINR(r.creditLimit)}</p>
        </div>
      ),
    },
    {
      key: 'crates',
      header: 'Crates Held',
      align: 'right',
      render: (r) => <span className="font-mono font-medium">{r.activeCrateBalance}</span>,
    },
    {
      key: 'shelf',
      header: 'Min Shelf-Life',
      align: 'right',
      render: (r) => <span>{r.minRemainingShelfLifeDays}d</span>,
    },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.active ? 'Active' : 'Inactive'} /> },
  ];

  return (
    <div>
      <PageHeader
        title="Customer & Trade Partner Directory"
        description="40 wholesale distributors, retail chains, institutional contractors, and outlets with credit caps, crate balances, and FEFO shelf-life rules."
        breadcrumbs={[{ label: 'Sales & Customers' }, { label: 'Customer Management' }]}
        actions={
          canDo('customers', 'create') && (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1F6FEB] rounded-lg"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Customer</span>
            </button>
          )
        }
      />

      <DataTable
        data={state.customers}
        columns={columns}
        keyExtractor={(r) => r.id}
        searchPlaceholder="Search customer name, city, or GSTIN..."
        searchFilter={(r, q) =>
          r.name.toLowerCase().includes(q) || r.city.toLowerCase().includes(q) || r.gstin.toLowerCase().includes(q)
        }
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Customer Profile">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Business Name *</label>
              <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value as Customer['category'])} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg">
                <option value="Distributor">Distributor</option>
                <option value="Retail Chain">Retail Chain</option>
                <option value="Institutional Contractor">Institutional Contractor</option>
                <option value="Direct Outlet">Direct Outlet</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Contact Person</label>
              <input type="text" value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Phone *</label>
              <input type="text" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98..." className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email *</label>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
              <input type="text" value={city} onChange={(e) => setCity(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">State</label>
              <select value={stateName} onChange={(e) => setStateName(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg">
                <option value="Karnataka">Karnataka (29)</option>
                <option value="Maharashtra">Maharashtra (27)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">GSTIN</label>
              <input type="text" value={gstin} onChange={(e) => setGstin(e.target.value)} className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Credit Limit (₹)</label>
              <input type="number" min={0} value={creditLimit} onChange={(e) => setCreditLimit(Number(e.target.value))} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Min Shelf-Life Rule (Days)</label>
              <input type="number" min={1} value={minShelfDays} onChange={(e) => setMinShelfDays(Number(e.target.value))} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs border border-slate-300 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-[#1F6FEB] rounded-lg">Save Customer</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
