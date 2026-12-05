import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Building2,
  Download,
  Edit3,
  FileText,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Users,
} from 'lucide-react';
import { DataTable, TableColumn } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ROLE_PERMISSIONS } from '../../constants/permissions';
import { useErp } from '../../contexts/ErpContext';
import {
  ActivityLogEntry,
  Facility,
  ProductCategory,
  ProductMasterItem,
  RawMaterialItem,
} from '../../types/erp';
import { exportRecordsToCsv, formatDateTimeIN, formatINR } from '../../utils/formatters';
import { downloadCapabilitiesPdf } from '../../utils/pdfReport';

type SettingsTab = 'masters' | 'users' | 'facilities' | 'system' | 'audit-logs';

const SIMULATED_INTEGRATIONS = [
  {
    capability: 'Authentication & Database Persistence',
    currentBehavior: 'Browser localStorage (swarnabake_erp_demo_state_v1) + 12 seeded RBAC profiles',
    productionRequirement: 'Backend API with JWT / OAuth2, server-side RBAC, and PostgreSQL / Cloud SQL',
  },
  {
    capability: 'GST Portal, IRN & e-Way Bill Generation',
    currentBehavior: 'Client-side CGST/SGST/IGST math + simulated IRN/EWB preview IDs',
    productionRequirement: 'NIC / GST Suvidha Provider (GSP) API integration with digital signature',
  },
  {
    capability: 'Driver Offline PWA & Background Sync',
    currentBehavior: 'Simulated Online/Offline toggle queueing POD payloads locally with idempotency keys',
    productionRequirement: 'Service Worker + IndexedDB + Background Sync API against REST reconciliation endpoint',
  },
  {
    capability: 'Biometric Plant Attendance',
    currentBehavior: 'Manual Register Entry & Biometric Placeholder status badges',
    productionRequirement: 'Webhook/polling sync from plant biometric terminals (eSSL / ZKTeco)',
  },
  {
    capability: 'GPS Fleet Tracking & Notifications',
    currentBehavior: 'Static Bengaluru & Pune route assignments + UI toast confirmations',
    productionRequirement: 'Telematics GPS stream + WhatsApp Business API / SMS / SMTP gateway',
  },
  {
    capability: 'FSSAI Thermal & Bluetooth Label Printing',
    currentBehavior: 'Printable 100mm × 75mm preview modal using browser print dialog',
    productionRequirement: 'ZPL / ESC-POS driver bridge or WebBluetooth thermal printer service',
  },
  {
    capability: 'Payment Gateway & File Storage',
    currentBehavior: 'Manual receipt reference entry and filename placeholders for POD photos',
    productionRequirement: 'Razorpay / PayU webhooks and S3 / GCS signed media uploads',
  },
];

export const SettingsPage: React.FC<{ initialTab: SettingsTab }> = ({ initialTab }) => {
  const {
    state,
    currentUser,
    activeFacility,
    canAccess,
    canDo,
    canViewCostBom,
    saveProduct,
    saveRawMaterial,
    updateFacility,
    resetDemoData,
    quickDemoLogin,
  } = useErp();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);
  const [masterSubTab, setMasterSubTab] = useState<'FG' | 'RM'>('FG');

  // Product modal state
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductMasterItem | null>(null);
  const [pSku, setPSku] = useState('');
  const [pName, setPName] = useState('');
  const [pCategory, setPCategory] = useState<ProductCategory>('Cakes');
  const [pUom, setPUom] = useState<ProductMasterItem['uom']>('Packs');
  const [pWeight, setPWeight] = useState(250);
  const [pSellingPrice, setPSellingPrice] = useState(120);
  const [pCostPrice, setPCostPrice] = useState(80);
  const [pShelfLife, setPShelfLife] = useState(7);
  const [pGst, setPGst] = useState<0 | 5 | 12 | 18>(18);
  const [pHsn, setPHsn] = useState('19059010');
  const [pStorage, setPStorage] = useState<ProductMasterItem['storageConditions']>('Ambient');
  const [pAllergens, setPAllergens] = useState('Wheat (Gluten)');
  const [pIngredients, setPIngredients] = useState('Refined Wheat Flour, Sugar, Vegetable Fat');
  const [pFssaiCat, setPFssaiCat] = useState('7.2 Fine Bakery Wares');
  const [pFssaiLic, setPFssaiLic] = useState('11223344000918');
  const [pIsVeg, setPIsVeg] = useState(true);
  const [pIsFefo, setPIsFefo] = useState(true);
  const [pActive, setPActive] = useState(true);

  // Raw Material modal state
  const [rmModalOpen, setRmModalOpen] = useState(false);
  const [editingRm, setEditingRm] = useState<RawMaterialItem | null>(null);
  const [mCode, setMCode] = useState('');
  const [mName, setMName] = useState('');
  const [mCategory, setMCategory] = useState<RawMaterialItem['category']>('Flour & Grains');
  const [mUom, setMUom] = useState<RawMaterialItem['uom']>('Kg');
  const [mUnitCost, setMUnitCost] = useState(45);
  const [mMinStock, setMMinStock] = useState(250);
  const [mReorder, setMReorder] = useState(400);
  const [mShelfLife, setMShelfLife] = useState(120);
  const [mHsn, setMHsn] = useState('11010000');
  const [mGst, setMGst] = useState<0 | 5 | 12 | 18>(5);
  const [mStorage, setMStorage] = useState<RawMaterialItem['storageConditions']>('Dry Cool (<22°C)');
  const [mSupplierId, setMSupplierId] = useState(state.suppliers[0]?.id ?? 'SUP-01');
  const [mActive, setMActive] = useState(true);

  // Facility modal state
  const [facilityModalOpen, setFacilityModalOpen] = useState(false);
  const [editingFacility, setEditingFacility] = useState<Facility | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const availableTabs = useMemo(() => {
    const all: { id: SettingsTab; label: string; allowed: boolean }[] = [
      { id: 'masters', label: 'Product & Material Master', allowed: canAccess('product_master') },
      { id: 'users', label: 'Users & Roles (RBAC)', allowed: canAccess('users_roles') },
      { id: 'facilities', label: 'Facilities', allowed: canAccess('facilities') },
      { id: 'system', label: 'System & Demo Controls', allowed: canAccess('system_settings') },
      { id: 'audit-logs', label: 'Activity Logs', allowed: canAccess('activity_logs') },
    ];
    return all.filter((t) => t.allowed);
  }, [canAccess]);

  const openProductModal = (prod?: ProductMasterItem) => {
    if (prod) {
      setEditingProduct(prod);
      setPSku(prod.sku);
      setPName(prod.name);
      setPCategory(prod.category);
      setPUom(prod.uom);
      setPWeight(prod.weightGrams);
      setPSellingPrice(prod.sellingPrice);
      setPCostPrice(prod.costPrice);
      setPShelfLife(prod.shelfLifeDays);
      setPGst(prod.gstRate);
      setPHsn(prod.hsnCode);
      setPStorage(prod.storageConditions);
      setPAllergens(prod.allergens.join(', '));
      setPIngredients(prod.ingredientsSummary);
      setPFssaiCat(prod.fssaiCategory);
      setPFssaiLic(prod.fssaiLicense);
      setPIsVeg(prod.isVeg);
      setPIsFefo(prod.isFefoManaged);
      setPActive(prod.active);
    } else {
      setEditingProduct(null);
      setPSku(`BAK-${100 + state.products.length + 1}`);
      setPName('');
      setPCategory('Cakes');
      setPUom('Packs');
      setPWeight(250);
      setPSellingPrice(140);
      setPCostPrice(88);
      setPShelfLife(7);
      setPGst(18);
      setPHsn('19059010');
      setPStorage('Ambient');
      setPAllergens('Wheat (Gluten), Milk');
      setPIngredients('Refined Wheat Flour, Sugar, Edible Vegetable Fat, Cocoa');
      setPFssaiCat('7.2 Fine Bakery Wares');
      setPFssaiLic('11223344000918');
      setPIsVeg(true);
      setPIsFefo(true);
      setPActive(true);
    }
    setProductModalOpen(true);
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pSku.trim() || !pName.trim() || !pHsn.trim()) {
      toast.error('SKU code, product name, and HSN code are required.');
      return;
    }
    if (pShelfLife <= 0 || pSellingPrice <= 0) {
      toast.error('Shelf life days and selling price must be greater than zero.');
      return;
    }
    saveProduct({
      id: editingProduct?.id ?? `PRD-${Date.now()}`,
      sku: pSku.trim().toUpperCase(),
      name: pName.trim(),
      category: pCategory,
      itemType: 'FG',
      uom: pUom,
      weightGrams: Number(pWeight),
      sellingPrice: Number(pSellingPrice),
      costPrice: Number(pCostPrice),
      shelfLifeDays: Number(pShelfLife),
      storageConditions: pStorage,
      gstRate: pGst,
      hsnCode: pHsn.trim(),
      fssaiCategory: pFssaiCat.trim(),
      fssaiLicense: pFssaiLic.trim(),
      allergens: pAllergens
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      ingredientsSummary: pIngredients.trim(),
      isVeg: pIsVeg,
      isFefoManaged: pIsFefo,
      active: pActive,
    });
    setProductModalOpen(false);
  };

  const openRmModal = (rm?: RawMaterialItem) => {
    if (rm) {
      setEditingRm(rm);
      setMCode(rm.code);
      setMName(rm.name);
      setMCategory(rm.category);
      setMUom(rm.uom);
      setMUnitCost(rm.unitCost);
      setMMinStock(rm.minStock);
      setMReorder(rm.reorderLevel);
      setMShelfLife(rm.shelfLifeDays);
      setMHsn(rm.hsnCode);
      setMGst(rm.gstRate);
      setMStorage(rm.storageConditions);
      setMSupplierId(rm.defaultSupplierId);
      setMActive(rm.active);
    } else {
      setEditingRm(null);
      setMCode(`RM-${String(state.rawMaterials.length + 1).padStart(3, '0')}`);
      setMName('');
      setMCategory('Flour & Grains');
      setMUom('Kg');
      setMUnitCost(48);
      setMMinStock(300);
      setMReorder(500);
      setMShelfLife(120);
      setMHsn('11010000');
      setMGst(5);
      setMStorage('Dry Cool (<22°C)');
      setMSupplierId(state.suppliers[0]?.id ?? 'SUP-01');
      setMActive(true);
    }
    setRmModalOpen(true);
  };

  const handleSaveRm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mCode.trim() || !mName.trim() || !mHsn.trim()) {
      toast.error('Material code, name, and HSN code are required.');
      return;
    }
    if (mShelfLife <= 0 || mUnitCost < 0) {
      toast.error('Shelf life must be positive and unit cost cannot be negative.');
      return;
    }
    saveRawMaterial({
      id: editingRm?.id ?? `RM-${Date.now()}`,
      code: mCode.trim().toUpperCase(),
      name: mName.trim(),
      category: mCategory,
      uom: mUom,
      unitCost: Number(mUnitCost),
      minStock: Number(mMinStock),
      reorderLevel: Number(mReorder),
      shelfLifeDays: Number(mShelfLife),
      storageConditions: mStorage,
      defaultSupplierId: mSupplierId,
      hsnCode: mHsn.trim(),
      gstRate: mGst,
      active: mActive,
    });
    setRmModalOpen(false);
  };

  const canEditMasters = canDo('product_master', 'edit');
  const canEditFacilities = canDo('facilities', 'edit');

  const productColumns: TableColumn<ProductMasterItem>[] = [
    {
      key: 'sku',
      header: 'SKU & Product',
      sortable: true,
      sortValue: (r) => r.sku,
      render: (r) => (
        <div>
          <span className="font-mono text-xs font-semibold text-slate-900">{r.sku}</span>
          <p className="text-xs text-slate-700 font-medium">{r.name}</p>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      sortable: true,
      sortValue: (r) => r.category,
      render: (r) => (
        <div className="text-xs text-slate-700">
          <p className="font-medium">{r.category}</p>
          <p className="text-slate-500">{r.weightGrams}g · {r.uom}</p>
        </div>
      ),
    },
    {
      key: 'price',
      header: canViewCostBom ? 'Selling / Cost' : 'Selling Price',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.sellingPrice,
      render: (r) => (
        <div className="text-right tabular-nums">
          <p className="text-xs font-semibold text-slate-900">{formatINR(r.sellingPrice)}</p>
          {canViewCostBom && <p className="text-[11px] text-slate-500">Cost: {formatINR(r.costPrice)}</p>}
        </div>
      ),
    },
    {
      key: 'shelf',
      header: 'Shelf Life & Storage',
      sortable: true,
      sortValue: (r) => r.shelfLifeDays,
      render: (r) => (
        <div className="text-xs">
          <p className="font-semibold text-slate-800 tabular-nums">{r.shelfLifeDays} days</p>
          <p className="text-slate-500">{r.storageConditions}</p>
        </div>
      ),
    },
    {
      key: 'tax',
      header: 'HSN & GST',
      render: (r) => (
        <div className="text-xs">
          <span className="font-mono text-slate-700">{r.hsnCode}</span>
          <p className="text-slate-500">{r.gstRate}% GST · {r.isFefoManaged ? 'FEFO' : 'Standard'}</p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <StatusBadge status={r.active ? 'Active' : 'Inactive'} />,
    },
    ...(canEditMasters
      ? [
          {
            key: 'actions',
            header: 'Action',
            align: 'right' as const,
            render: (r: ProductMasterItem) => (
              <button
                type="button"
                onClick={() => openProductModal(r)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md whitespace-nowrap"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
            ),
          },
        ]
      : []),
  ];

  const rmColumns: TableColumn<RawMaterialItem>[] = [
    {
      key: 'code',
      header: 'Code & Material',
      sortable: true,
      sortValue: (r) => r.code,
      render: (r) => (
        <div>
          <span className="font-mono text-xs font-semibold text-slate-900">{r.code}</span>
          <p className="text-xs text-slate-700 font-medium">{r.name}</p>
        </div>
      ),
    },
    {
      key: 'cat',
      header: 'Category',
      render: (r) => (
        <div className="text-xs text-slate-700">
          <p>{r.category}</p>
          <p className="text-slate-500">UOM: {r.uom}</p>
        </div>
      ),
    },
    {
      key: 'cost',
      header: 'Unit Cost',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.unitCost,
      render: (r) => <span className="text-xs font-semibold text-slate-900 tabular-nums">{formatINR(r.unitCost)}</span>,
    },
    {
      key: 'thresholds',
      header: 'Min / Reorder',
      align: 'right',
      render: (r) => (
        <span className="text-xs text-slate-700 tabular-nums">
          {r.minStock} / {r.reorderLevel} {r.uom}
        </span>
      ),
    },
    {
      key: 'shelf',
      header: 'Shelf Life',
      render: (r) => (
        <div className="text-xs">
          <p className="font-medium text-slate-800">{r.shelfLifeDays} days</p>
          <p className="text-slate-500">{r.storageConditions}</p>
        </div>
      ),
    },
    {
      key: 'tax',
      header: 'HSN / GST',
      render: (r) => (
        <span className="text-xs font-mono text-slate-700">
          {r.hsnCode} ({r.gstRate}%)
        </span>
      ),
    },
    ...(canEditMasters
      ? [
          {
            key: 'actions',
            header: 'Action',
            align: 'right' as const,
            render: (r: RawMaterialItem) => (
              <button
                type="button"
                onClick={() => openRmModal(r)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md whitespace-nowrap"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
            ),
          },
        ]
      : []),
  ];

  const logColumns: TableColumn<ActivityLogEntry>[] = [
    {
      key: 'ts',
      header: 'Timestamp',
      sortable: true,
      sortValue: (r) => r.timestamp,
      render: (r) => <span className="text-xs text-slate-600 whitespace-nowrap tabular-nums">{formatDateTimeIN(r.timestamp)}</span>,
    },
    {
      key: 'user',
      header: 'User & Role',
      render: (r) => (
        <div className="text-xs">
          <p className="font-semibold text-slate-900">{r.userName}</p>
          <p className="text-slate-500">{r.roleTitle}</p>
        </div>
      ),
    },
    {
      key: 'fac',
      header: 'Scope',
      render: (r) => <span className="font-mono text-xs text-slate-700">{r.facilityId}</span>,
    },
    {
      key: 'mod',
      header: 'Module & Action',
      render: (r) => (
        <div className="text-xs">
          <p className="font-medium text-slate-800">{r.module}</p>
          <p className="text-[#1F6FEB] font-semibold">{r.action}</p>
        </div>
      ),
    },
    {
      key: 'det',
      header: 'Audit Details',
      render: (r) => <p className="text-xs text-slate-600 max-w-md">{r.details}</p>,
    },
  ];

  const filteredLogs = useMemo(
    () =>
      state.activityLogs.filter(
        (l) => activeFacility === 'ALL' || l.facilityId === 'ALL' || l.facilityId === activeFacility
      ),
    [state.activityLogs, activeFacility]
  );

  return (
    <div>
      <PageHeader
        title="Administration & Master Configuration"
        description="Maintain product & material masters, review the 12-role RBAC matrix, configure plant cut-offs, manage demo persistence, and inspect audit logs."
        breadcrumbs={[{ label: 'Settings' }]}
        actions={
          activeTab === 'masters' && canEditMasters ? (
            <button
              type="button"
              onClick={() => (masterSubTab === 'FG' ? openProductModal() : openRmModal())}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-[#1F6FEB] rounded-lg hover:bg-[#1a5fd0] whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>{masterSubTab === 'FG' ? 'Add Product SKU' : 'Add Raw Material'}</span>
            </button>
          ) : activeTab === 'audit-logs' ? (
            <button
              type="button"
              onClick={() =>
                exportRecordsToCsv(
                  'swarnabake_activity_logs.csv',
                  filteredLogs.map((l) => ({
                    Timestamp: l.timestamp,
                    User: l.userName,
                    Role: l.roleTitle,
                    Facility: l.facilityId,
                    Module: l.module,
                    Action: l.action,
                    Details: l.details,
                  }))
                )
              }
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>Export Audit CSV</span>
            </button>
          ) : null
        }
      />

      {availableTabs.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5 mb-5 border-b border-slate-200 pb-3">
          {availableTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                navigate(`/erp/settings/${tab.id}`);
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-[#1F6FEB] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {activeTab === 'masters' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMasterSubTab('FG')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md border whitespace-nowrap ${
                masterSubTab === 'FG'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              Finished Goods SKUs ({state.products.length})
            </button>
            <button
              type="button"
              onClick={() => setMasterSubTab('RM')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md border whitespace-nowrap ${
                masterSubTab === 'RM'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              Raw & Packaging Materials ({state.rawMaterials.length})
            </button>
          </div>

          {masterSubTab === 'FG' ? (
            <DataTable
              data={state.products}
              columns={productColumns}
              keyExtractor={(r) => r.id}
              searchPlaceholder="Search product SKU, name, HSN..."
              searchFilter={(r, q) =>
                r.sku.toLowerCase().includes(q) ||
                r.name.toLowerCase().includes(q) ||
                r.category.toLowerCase().includes(q) ||
                r.hsnCode.includes(q)
              }
            />
          ) : (
            <DataTable
              data={state.rawMaterials}
              columns={rmColumns}
              keyExtractor={(r) => r.id}
              searchPlaceholder="Search material code, name, category..."
              searchFilter={(r, q) =>
                r.code.toLowerCase().includes(q) ||
                r.name.toLowerCase().includes(q) ||
                r.category.toLowerCase().includes(q)
              }
            />
          )}
        </div>
      )}

      {activeTab === 'users' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Users className="w-5 h-5 text-[#1F6FEB]" />
                <div>
                  <h2 className="text-base font-bold text-slate-900">Active Demo User Accounts ({state.users.length})</h2>
                  <p className="text-xs text-slate-500">All seeded demo accounts use password <span className="font-mono font-semibold text-slate-800">demo123</span>. Client-side RBAC is active.</p>
                </div>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <th className="px-4 py-2.5">User & Contact</th>
                    <th className="px-4 py-2.5">Username / Email</th>
                    <th className="px-4 py-2.5">Role Title</th>
                    <th className="px-4 py-2.5">Facility Scope</th>
                    <th className="px-4 py-2.5">Department</th>
                    <th className="px-4 py-2.5 text-right">Session Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {state.users.map((u) => {
                    const isSelf = currentUser?.id === u.id;
                    return (
                      <tr key={u.id} className={isSelf ? 'bg-blue-50/40' : 'hover:bg-slate-50'}>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-900">{u.name}</p>
                          <p className="text-slate-500">{u.phone}</p>
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-700">
                          <p>{u.username}</p>
                          <p className="text-[11px] text-slate-500">{u.email}</p>
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-800">{u.roleTitle}</td>
                        <td className="px-4 py-3 font-mono text-slate-700">{u.facilityScope}</td>
                        <td className="px-4 py-3 text-slate-600">{u.department}</td>
                        <td className="px-4 py-3 text-right">
                          {isSelf ? (
                            <StatusBadge status="Active Session" tone="success" />
                          ) : (
                            <button
                              type="button"
                              onClick={() => quickDemoLogin(u.id)}
                              className="px-2.5 py-1 text-xs font-semibold text-[#1F6FEB] bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 whitespace-nowrap"
                            >
                              Switch Role
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-[#1A7F37]" />
              <div>
                <h2 className="text-base font-bold text-slate-900">12-Role RBAC & Cost BOM Confidentiality Matrix</h2>
                <p className="text-xs text-slate-500">Module access and sensitive recipe Cost BOM pricing are enforced per role profile.</p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <th className="px-4 py-2.5">Role Profile</th>
                    <th className="px-4 py-2.5">Facility Restriction</th>
                    <th className="px-4 py-2.5">Cost BOM Pricing</th>
                    <th className="px-4 py-2.5">Landing Route</th>
                    <th className="px-4 py-2.5 text-right">Authorized Modules</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {Object.values(ROLE_PERMISSIONS).map((rp) => (
                    <tr key={rp.role} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5">
                        <p className="font-semibold text-slate-900">{rp.label}</p>
                        <p className="font-mono text-[11px] text-slate-500">{rp.role}</p>
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusBadge
                          status={rp.facilityRestricted ? 'Single Plant Locked' : 'Multi-Facility (All)'}
                          tone={rp.facilityRestricted ? 'warning' : 'info'}
                        />
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusBadge
                          status={rp.canViewCostBom ? 'Cost Visible' : 'Hidden (Qty Only)'}
                          tone={rp.canViewCostBom ? 'success' : 'neutral'}
                        />
                      </td>
                      <td className="px-4 py-2.5 font-mono text-slate-600">{rp.defaultRoute}</td>
                      <td className="px-4 py-2.5 text-right font-semibold tabular-nums text-slate-800">
                        {Object.keys(rp.modules).length}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'facilities' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {state.facilities.map((fac) => (
            <div key={fac.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700">
                      <Building2 className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900">{fac.name}</h3>
                      <p className="text-xs text-slate-500 font-mono">{fac.code} · {fac.city}, {fac.state}</p>
                    </div>
                  </div>
                  <StatusBadge status={fac.active ? 'Active' : 'Inactive'} />
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-xs border-t border-slate-100 pt-4">
                  <div className="col-span-2">
                    <dt className="text-slate-500">Plant Address</dt>
                    <dd className="font-medium text-slate-800 mt-0.5">{fac.address}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">GSTIN</dt>
                    <dd className="font-mono font-semibold text-slate-800 mt-0.5">{fac.gstin}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">FSSAI License</dt>
                    <dd className="font-mono font-semibold text-slate-800 mt-0.5">{fac.fssaiLicense}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Daily Order Cut-Off</dt>
                    <dd className="font-semibold text-slate-900 mt-0.5 tabular-nums">{fac.dailyCutoffTime} hrs</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Oven Capacity / Shift</dt>
                    <dd className="font-semibold text-slate-900 mt-0.5 tabular-nums">{fac.ovenCapacityKgPerShift.toLocaleString('en-IN')} kg</dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-slate-500">Active Production Lines</dt>
                    <dd className="font-medium text-slate-800 mt-0.5">{fac.lines.join(' · ')}</dd>
                  </div>
                </dl>
              </div>

              {canEditFacilities && (
                <div className="pt-3 border-t border-slate-100 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingFacility({ ...fac });
                      setFacilityModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit Plant Settings</span>
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {activeTab === 'system' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-amber-50 border border-amber-200 text-[#B35900] flex items-center justify-center shrink-0">
                <Sliders className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">Demo State Persistence & Reset</h2>
                <p className="text-xs text-slate-600 mt-1 max-w-2xl">
                  All transactions (Production Plans, Work Orders, FEFO Picks, Recalls, Offline POD Sync, GST Invoices) persist in browser <span className="font-mono">localStorage</span>. Reset to restore the original bakery dataset anytime.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={downloadCapabilitiesPdf}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap shrink-0"
              >
                <FileText className="w-4 h-4 text-[#1F6FEB]" />
                <span>Download Module Guide (PDF)</span>
              </button>
              <button
                type="button"
                onClick={resetDemoData}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#CF222E] hover:bg-[#b01c26] rounded-lg whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset Demo Data</span>
              </button>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="text-base font-bold text-slate-900">Simulated Integrations vs. Production Architecture</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Transparent disclosure of frontend demo simulations versus future backend integrations.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <th className="px-4 py-2.5">Capability / Integration</th>
                    <th className="px-4 py-2.5">Current Demo Simulation</th>
                    <th className="px-4 py-2.5">Production Backend Requirement</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {SIMULATED_INTEGRATIONS.map((row) => (
                    <tr key={row.capability} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-semibold text-slate-900">{row.capability}</td>
                      <td className="px-4 py-3 text-slate-600">{row.currentBehavior}</td>
                      <td className="px-4 py-3 text-slate-700">{row.productionRequirement}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'audit-logs' && (
        <DataTable
          data={filteredLogs}
          columns={logColumns}
          keyExtractor={(r) => r.id}
          searchPlaceholder="Search user, module, action, or details..."
          searchFilter={(r, q) =>
            r.userName.toLowerCase().includes(q) ||
            r.module.toLowerCase().includes(q) ||
            r.action.toLowerCase().includes(q) ||
            r.details.toLowerCase().includes(q)
          }
          pageSize={15}
        />
      )}

      {/* Product Modal */}
      <Modal
        open={productModalOpen}
        onClose={() => setProductModalOpen(false)}
        title={editingProduct ? `Edit Product ${editingProduct.sku}` : 'Create Finished Goods SKU'}
        subtitle="Configure bakery SKU specifications, shelf life, HSN/GST tax rate, and FSSAI declaration metadata."
        footer={
          <>
            <button
              type="button"
              onClick={() => setProductModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="product-master-form"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#1F6FEB] rounded-lg hover:bg-[#1a5fd0]"
            >
              Save Product SKU
            </button>
          </>
        }
      >
        <form id="product-master-form" onSubmit={handleSaveProduct} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">SKU Code</label>
            <input
              type="text"
              value={pSku}
              onChange={(e) => setPSku(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
              required
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Product Name</label>
            <input
              type="text"
              value={pName}
              onChange={(e) => setPName(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              required
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Category</label>
            <select
              value={pCategory}
              onChange={(e) => setPCategory(e.target.value as ProductCategory)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              <option value="Cakes">Cakes</option>
              <option value="Biscuits">Biscuits</option>
              <option value="Toast">Toast</option>
              <option value="Other Bakery">Other Bakery</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">UOM</label>
              <select
                value={pUom}
                onChange={(e) => setPUom(e.target.value as ProductMasterItem['uom'])}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                <option value="Packs">Packs</option>
                <option value="Boxes">Boxes</option>
                <option value="Kg">Kg</option>
                <option value="Loaves">Loaves</option>
                <option value="Units">Units</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Net Weight (g)</label>
              <input
                type="number"
                min={1}
                value={pWeight}
                onChange={(e) => setPWeight(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Selling Price (₹)</label>
            <input
              type="number"
              min={1}
              step="0.01"
              value={pSellingPrice}
              onChange={(e) => setPSellingPrice(Number(e.target.value))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg tabular-nums"
            />
          </div>
          {canViewCostBom && (
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Standard Cost Price (₹)</label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={pCostPrice}
                onChange={(e) => setPCostPrice(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
          )}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Shelf Life (Days)</label>
            <input
              type="number"
              min={1}
              value={pShelfLife}
              onChange={(e) => setPShelfLife(Number(e.target.value))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg tabular-nums"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Storage Conditions</label>
            <select
              value={pStorage}
              onChange={(e) => setPStorage(e.target.value as ProductMasterItem['storageConditions'])}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              <option value="Ambient">Ambient</option>
              <option value="Chilled (2-6°C)">Chilled (2-6°C)</option>
              <option value="Dry Cool (<22°C)">Dry Cool (&lt;22°C)</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">HSN Code</label>
            <input
              type="text"
              value={pHsn}
              onChange={(e) => setPHsn(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">GST Rate (%)</label>
            <select
              value={pGst}
              onChange={(e) => setPGst(Number(e.target.value) as 0 | 5 | 12 | 18)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              <option value={0}>0%</option>
              <option value={5}>5%</option>
              <option value={12}>12%</option>
              <option value={18}>18%</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-700 mb-1">Allergens (comma-separated)</label>
            <input
              type="text"
              value={pAllergens}
              onChange={(e) => setPAllergens(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-700 mb-1">Ingredients Summary (FSSAI Label)</label>
            <textarea
              rows={2}
              value={pIngredients}
              onChange={(e) => setPIngredients(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
          <div className="sm:col-span-2 flex flex-wrap items-center gap-5 pt-1">
            <label className="inline-flex items-center gap-2 font-medium text-slate-700">
              <input type="checkbox" checked={pIsVeg} onChange={(e) => setPIsVeg(e.target.checked)} />
              <span>100% Vegetarian (Green Dot)</span>
            </label>
            <label className="inline-flex items-center gap-2 font-medium text-slate-700">
              <input type="checkbox" checked={pIsFefo} onChange={(e) => setPIsFefo(e.target.checked)} />
              <span>Enforce FEFO Dispatch</span>
            </label>
            <label className="inline-flex items-center gap-2 font-medium text-slate-700">
              <input type="checkbox" checked={pActive} onChange={(e) => setPActive(e.target.checked)} />
              <span>Active SKU</span>
            </label>
          </div>
        </form>
      </Modal>

      {/* Raw Material Modal */}
      <Modal
        open={rmModalOpen}
        onClose={() => setRmModalOpen(false)}
        title={editingRm ? `Edit Material ${editingRm.code}` : 'Add Raw / Packaging Material'}
        subtitle="Configure reorder thresholds, shelf life, unit cost, and GST metadata."
        footer={
          <>
            <button
              type="button"
              onClick={() => setRmModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="rm-master-form"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#1F6FEB] rounded-lg hover:bg-[#1a5fd0]"
            >
              Save Material
            </button>
          </>
        }
      >
        <form id="rm-master-form" onSubmit={handleSaveRm} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Material Code</label>
            <input
              type="text"
              value={mCode}
              onChange={(e) => setMCode(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
              required
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Material Name</label>
            <input
              type="text"
              value={mName}
              onChange={(e) => setMName(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              required
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Category</label>
            <select
              value={mCategory}
              onChange={(e) => setMCategory(e.target.value as RawMaterialItem['category'])}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              <option value="Flour & Grains">Flour & Grains</option>
              <option value="Sweeteners">Sweeteners</option>
              <option value="Dairy & Fats">Dairy & Fats</option>
              <option value="Cocoa & Flavors">Cocoa & Flavors</option>
              <option value="Yeast & Improvers">Yeast & Improvers</option>
              <option value="Packaging">Packaging</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">UOM</label>
            <select
              value={mUom}
              onChange={(e) => setMUom(e.target.value as RawMaterialItem['uom'])}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              <option value="Kg">Kg</option>
              <option value="Litre">Litre</option>
              <option value="Rolls">Rolls</option>
              <option value="Cartons">Cartons</option>
              <option value="Units">Units</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Unit Cost (₹)</label>
            <input
              type="number"
              min={0}
              step="0.01"
              value={mUnitCost}
              onChange={(e) => setMUnitCost(Number(e.target.value))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg tabular-nums"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Shelf Life (Days)</label>
            <input
              type="number"
              min={1}
              value={mShelfLife}
              onChange={(e) => setMShelfLife(Number(e.target.value))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg tabular-nums"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Minimum Stock</label>
            <input
              type="number"
              min={0}
              value={mMinStock}
              onChange={(e) => setMMinStock(Number(e.target.value))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg tabular-nums"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Reorder Level</label>
            <input
              type="number"
              min={0}
              value={mReorder}
              onChange={(e) => setMReorder(Number(e.target.value))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg tabular-nums"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">HSN Code</label>
            <input
              type="text"
              value={mHsn}
              onChange={(e) => setMHsn(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">GST Rate (%)</label>
            <select
              value={mGst}
              onChange={(e) => setMGst(Number(e.target.value) as 0 | 5 | 12 | 18)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              <option value={0}>0%</option>
              <option value={5}>5%</option>
              <option value={12}>12%</option>
              <option value={18}>18%</option>
            </select>
          </div>
        </form>
      </Modal>

      {/* Facility Modal */}
      <Modal
        open={facilityModalOpen}
        onClose={() => setFacilityModalOpen(false)}
        title={editingFacility ? `Edit ${editingFacility.name}` : 'Edit Facility'}
        footer={
          <>
            <button
              type="button"
              onClick={() => setFacilityModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (editingFacility) {
                  updateFacility(editingFacility);
                  setFacilityModalOpen(false);
                }
              }}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#1F6FEB] rounded-lg hover:bg-[#1a5fd0]"
            >
              Save Plant Settings
            </button>
          </>
        }
      >
        {editingFacility && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Facility Name</label>
              <input
                type="text"
                value={editingFacility.name}
                onChange={(e) => setEditingFacility({ ...editingFacility, name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Address</label>
              <input
                type="text"
                value={editingFacility.address}
                onChange={(e) => setEditingFacility({ ...editingFacility, address: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">GSTIN</label>
              <input
                type="text"
                value={editingFacility.gstin}
                onChange={(e) => setEditingFacility({ ...editingFacility, gstin: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">FSSAI License</label>
              <input
                type="text"
                value={editingFacility.fssaiLicense}
                onChange={(e) => setEditingFacility({ ...editingFacility, fssaiLicense: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Daily Order Cut-Off (HH:mm)</label>
              <input
                type="time"
                value={editingFacility.dailyCutoffTime}
                onChange={(e) => setEditingFacility({ ...editingFacility, dailyCutoffTime: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Oven Capacity (Kg / Shift)</label>
              <input
                type="number"
                min={100}
                value={editingFacility.ovenCapacityKgPerShift}
                onChange={(e) =>
                  setEditingFacility({ ...editingFacility, ovenCapacityKgPerShift: Number(e.target.value) })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
