import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { hasActionPermission, hasModuleAccess, ROLE_PERMISSIONS } from '../constants/permissions';
import {
  SEED_BOMS,
  SEED_CUSTOMERS,
  SEED_EMPLOYEES,
  SEED_FACILITIES,
  SEED_PRODUCTS,
  SEED_RAW_MATERIALS,
  SEED_SHIFTS,
  SEED_SUPPLIERS,
  SEED_USERS,
} from '../data/seedCatalog';
import {
  SEED_ACTIVITY_LOGS,
  SEED_ATTENDANCE,
  SEED_BATCHES,
  SEED_CASH_SETTLEMENTS,
  SEED_CRATES,
  SEED_DISPATCHES,
  SEED_EXPENSES,
  SEED_FEFO_HISTORY,
  SEED_GRNS,
  SEED_INVOICES,
  SEED_IQC,
  SEED_LEAVES,
  SEED_PAYMENTS,
  SEED_PRODUCTION_PLANS,
  SEED_PRODUCTION_REPORTS,
  SEED_PURCHASE_ORDERS,
  SEED_PURCHASE_REQUESTS,
  SEED_QUALITY_INSPECTIONS,
  SEED_RECALLS,
  SEED_SALES_ORDERS,
  SEED_STOCK_COUNTS,
  SEED_STOCK_MOVEMENTS,
  SEED_WORK_ORDERS,
} from '../data/seedOperations';
import {
  ActionPermission,
  ActivityLogEntry,
  AttendanceRecord,
  BOMDefinition,
  CrateTransaction,
  Customer,
  DemoUser,
  DispatchRecord,
  DispatchStatus,
  DriverCashSettlement,
  EmployeeRecord,
  ExpenseEntry,
  Facility,
  FacilityScope,
  FEFOAllocationRecord,
  GoodsReceiptNote,
  IncomingQC,
  InventoryBatch,
  InvoiceRecord,
  LeaveRequest,
  ModuleKey,
  OfflineSyncQueueItem,
  PaymentEntry,
  ProductMasterItem,
  ProductRecallRecord,
  ProductionPlan,
  ProductionReportEntry,
  PurchaseOrder,
  PurchaseRequest,
  QualityInspectionRecord,
  RawMaterialItem,
  SalesOrder,
  SalesOrderStatus,
  ShiftDefinition,
  StockCountSession,
  StockMovement,
  Supplier,
  WarehouseZone,
  WorkOrder,
} from '../types/erp';
import { DEMO_TODAY_ISO, getDaysToExpiry } from '../utils/formatters';

const STORAGE_KEY = 'swarnabake_erp_demo_state_v1';
const SESSION_KEY = 'swarnabake_erp_session_user_v1';

export interface ErpState {
  facilities: Facility[];
  users: DemoUser[];
  products: ProductMasterItem[];
  rawMaterials: RawMaterialItem[];
  boms: BOMDefinition[];
  suppliers: Supplier[];
  customers: Customer[];
  batches: InventoryBatch[];
  stockMovements: StockMovement[];
  fefoHistory: FEFOAllocationRecord[];
  stockCounts: StockCountSession[];
  productionPlans: ProductionPlan[];
  workOrders: WorkOrder[];
  productionReports: ProductionReportEntry[];
  purchaseRequests: PurchaseRequest[];
  purchaseOrders: PurchaseOrder[];
  grns: GoodsReceiptNote[];
  iqcRecords: IncomingQC[];
  salesOrders: SalesOrder[];
  dispatches: DispatchRecord[];
  offlineSyncQueue: OfflineSyncQueueItem[];
  crateTransactions: CrateTransaction[];
  cashSettlements: DriverCashSettlement[];
  qualityInspections: QualityInspectionRecord[];
  recalls: ProductRecallRecord[];
  invoices: InvoiceRecord[];
  payments: PaymentEntry[];
  expenses: ExpenseEntry[];
  employees: EmployeeRecord[];
  shifts: ShiftDefinition[];
  attendance: AttendanceRecord[];
  leaves: LeaveRequest[];
  activityLogs: ActivityLogEntry[];
}

function getInitialErpState(): ErpState {
  return {
    facilities: SEED_FACILITIES,
    users: SEED_USERS,
    products: SEED_PRODUCTS,
    rawMaterials: SEED_RAW_MATERIALS,
    boms: SEED_BOMS,
    suppliers: SEED_SUPPLIERS,
    customers: SEED_CUSTOMERS,
    batches: SEED_BATCHES,
    stockMovements: SEED_STOCK_MOVEMENTS,
    fefoHistory: SEED_FEFO_HISTORY,
    stockCounts: SEED_STOCK_COUNTS,
    productionPlans: SEED_PRODUCTION_PLANS,
    workOrders: SEED_WORK_ORDERS,
    productionReports: SEED_PRODUCTION_REPORTS,
    purchaseRequests: SEED_PURCHASE_REQUESTS,
    purchaseOrders: SEED_PURCHASE_ORDERS,
    grns: SEED_GRNS,
    iqcRecords: SEED_IQC,
    salesOrders: SEED_SALES_ORDERS,
    dispatches: SEED_DISPATCHES,
    offlineSyncQueue: [],
    crateTransactions: SEED_CRATES,
    cashSettlements: SEED_CASH_SETTLEMENTS,
    qualityInspections: SEED_QUALITY_INSPECTIONS,
    recalls: SEED_RECALLS,
    invoices: SEED_INVOICES,
    payments: SEED_PAYMENTS,
    expenses: SEED_EXPENSES,
    employees: SEED_EMPLOYEES,
    shifts: SEED_SHIFTS,
    attendance: SEED_ATTENDANCE,
    leaves: SEED_LEAVES,
    activityLogs: SEED_ACTIVITY_LOGS,
  };
}

function loadPersistedState(): ErpState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getInitialErpState();
    const parsed = JSON.parse(raw) as ErpState;
    if (!parsed || !Array.isArray(parsed.products) || !Array.isArray(parsed.batches)) {
      return getInitialErpState();
    }
    return parsed;
  } catch {
    return getInitialErpState();
  }
}

export interface ErpContextValue {
  state: ErpState;
  currentUser: DemoUser | null;
  activeFacility: FacilityScope;
  setActiveFacility: (scope: FacilityScope) => void;
  isDriverOfflineMode: boolean;
  setIsDriverOfflineMode: (offline: boolean) => void;
  login: (identifier: string, password: string) => { ok: boolean; user?: DemoUser; error?: string };
  quickDemoLogin: (userId: string) => DemoUser | null;
  logout: () => void;
  canAccess: (module: ModuleKey) => boolean;
  canDo: (module: ModuleKey, action: ActionPermission) => boolean;
  canViewCostBom: boolean;
  resetDemoData: () => void;
  logActivity: (module: string, action: string, details: string, facilityId?: FacilityScope) => void;

  // Scenario 1 & Production
  executeDailyCutoff: (facilityId: 'FAC-A' | 'FAC-B') => number;
  createProductionPlan: (input: {
    facilityId: 'FAC-A' | 'FAC-B';
    productionDate: string;
    shift: 'Morning' | 'Evening' | 'Night';
    line: string;
    supervisorId: string;
    priority: 'Normal' | 'High' | 'Urgent';
    items: { productId: string; targetQty: number; linkedOrderIds: string[] }[];
  }) => ProductionPlan | null;
  generateWorkOrdersFromPlan: (planId: string) => WorkOrder[];
  allocateWorkOrderMaterialsFefo: (woId: string) => { ok: boolean; message: string };
  startWorkOrder: (woId: string) => { ok: boolean; message: string };
  submitProductionReport: (input: {
    workOrderId: string;
    producedQty: number;
    rejectedQty: number;
    wastageQty: number;
    downtimeMinutes: number;
    startTime: string;
    endTime: string;
    remarks: string;
    completeWorkOrder: boolean;
  }) => { ok: boolean; message: string; generatedBatchNumber?: string };

  // Inventory & Scenario 2 FEFO / Recall
  allocateFefoStock: (input: {
    facilityId: 'FAC-A' | 'FAC-B';
    itemId: string;
    itemKind: 'RM' | 'FG';
    requiredQty: number;
    minRemainingDays: number;
    referenceType: 'Sales Order' | 'Work Order' | 'Delivery Note';
    referenceNo: string;
  }) => {
    ok: boolean;
    message: string;
    allocations?: { batchId: string; batchNumber: string; expiryDate: string; qty: number }[];
  };
  attemptManualBatchPick: (batchId: string, minRemainingDays?: number) => { ok: boolean; message: string };
  createStockMovement: (input: {
    facilityId: 'FAC-A' | 'FAC-B';
    targetFacilityId?: 'FAC-A' | 'FAC-B';
    itemId: string;
    itemKind: 'RM' | 'FG';
    batchId: string;
    qty: number;
    movementType: StockMovement['movementType'];
    toWarehouse?: WarehouseZone;
    reason: string;
  }) => { ok: boolean; message: string };
  createStockCount: (session: Omit<StockCountSession, 'id' | 'sessionNumber' | 'status'>) => void;
  approveStockCount: (sessionId: string) => void;
  createProductRecall: (input: {
    targetBatchNumber: string;
    reason: string;
    severity: ProductRecallRecord['severity'];
  }) => { ok: boolean; recall?: ProductRecallRecord; message: string };
  updateRecallStatus: (recallId: string, status: ProductRecallRecord['status']) => void;

  // Master Data & BOM
  saveProduct: (product: ProductMasterItem) => void;
  saveRawMaterial: (material: RawMaterialItem) => void;
  saveBom: (bom: BOMDefinition) => void;

  // Procurement
  createPurchaseRequest: (pr: Omit<PurchaseRequest, 'id' | 'requestNumber' | 'status'>) => void;
  updatePrStatus: (prId: string, status: PurchaseRequest['status']) => void;
  createPurchaseOrder: (po: Omit<PurchaseOrder, 'id' | 'poNumber'>) => void;
  updatePoStatus: (poId: string, status: PurchaseOrder['status']) => void;
  createGrn: (input: {
    poId: string;
    materialId: string;
    receivedQty: number;
    damagedQty: number;
    rejectedQty: number;
    supplierBatchNumber: string;
    mfgDate: string;
    expiryDate: string;
  }) => { ok: boolean; message: string };
  submitIqc: (input: {
    grnId: string;
    acceptedQty: number;
    rejectedQty: number;
    moisturePct: string;
    packagingIntact: boolean;
    coaVerified: boolean;
    result: IncomingQC['result'];
    remarks: string;
  }) => { ok: boolean; message: string };

  // Sales & Dispatch & Scenario 3 Driver PWA
  createCustomer: (customer: Omit<Customer, 'id' | 'code'>) => void;
  createSalesOrder: (order: Omit<SalesOrder, 'id' | 'orderNumber'>) => { ok: boolean; message: string };
  updateSalesOrderStatus: (orderId: string, status: SalesOrderStatus) => void;
  createDispatchFromOrder: (input: {
    salesOrderId: string;
    driverId: string;
    vehicleNumber: string;
    routeName: string;
    cratesIssued: number;
  }) => { ok: boolean; message: string };
  assignDriverToDispatch: (dispatchId: string, driverId: string, vehicleNumber: string, routeName: string) => void;
  markDriverArrived: (dispatchId: string) => void;
  submitDriverPod: (
    dispatchId: string,
    payload: OfflineSyncQueueItem['payload']
  ) => { ok: boolean; queuedOffline: boolean; message: string };
  syncDriverOfflineQueue: () => { syncedCount: number };

  // Quality & Finance & HR & Settings
  createQualityInspection: (qi: Omit<QualityInspectionRecord, 'id' | 'inspectionNumber'>) => void;
  generateInvoiceFromOrder: (salesOrderId: string) => { ok: boolean; invoice?: InvoiceRecord; message: string };
  simulateIrnGeneration: (invoiceId: string) => void;
  recordInvoicePayment: (input: {
    invoiceId: string;
    amount: number;
    mode: PaymentEntry['mode'];
    referenceNo: string;
  }) => { ok: boolean; message: string };
  addExpense: (exp: Omit<ExpenseEntry, 'id' | 'expenseNumber'>) => void;
  settleDriverCash: (settlementId: string, actualCashHanded: number) => void;
  addEmployee: (emp: Omit<EmployeeRecord, 'id' | 'empCode'>) => void;
  updateAttendance: (employeeId: string, status: AttendanceRecord['status']) => void;
  createLeaveRequest: (leave: Omit<LeaveRequest, 'id' | 'status'>) => void;
  updateLeaveStatus: (leaveId: string, status: 'Approved' | 'Rejected') => void;
  saveShift: (shift: ShiftDefinition) => void;
  updateFacility: (facility: Facility) => void;
}

const ErpContext = createContext<ErpContextValue | null>(null);

export const ErpProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<ErpState>(() => loadPersistedState());
  const [currentUser, setCurrentUser] = useState<DemoUser | null>(() => {
    try {
      const savedId = localStorage.getItem(SESSION_KEY);
      if (!savedId) return null;
      return SEED_USERS.find((u) => u.id === savedId) ?? null;
    } catch {
      return null;
    }
  });
  const [activeFacility, setActiveFacilityState] = useState<FacilityScope>(() => {
    try {
      const savedId = localStorage.getItem(SESSION_KEY);
      const u = SEED_USERS.find((usr) => usr.id === savedId);
      return u ? u.facilityScope : 'ALL';
    } catch {
      return 'ALL';
    }
  });
  const [isDriverOfflineMode, setIsDriverOfflineMode] = useState<boolean>(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota issues
    }
  }, [state]);

  const setActiveFacility = (scope: FacilityScope) => {
    if (currentUser && ROLE_PERMISSIONS[currentUser.role].facilityRestricted) {
      setActiveFacilityState(currentUser.facilityScope);
      toast.warning(`Access scoped strictly to ${currentUser.facilityScope} for ${currentUser.roleTitle}.`);
      return;
    }
    setActiveFacilityState(scope);
  };

  const logActivity = (module: string, action: string, details: string, facilityId?: FacilityScope) => {
    const entry: ActivityLogEntry = {
      id: `LOG-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      userId: currentUser?.id ?? 'SYSTEM',
      userName: currentUser?.name ?? 'System',
      roleTitle: currentUser?.roleTitle ?? 'Automated Engine',
      facilityId: facilityId ?? (currentUser?.facilityScope ?? 'ALL'),
      module,
      action,
      details,
    };
    setState((prev) => ({
      ...prev,
      activityLogs: [entry, ...prev.activityLogs].slice(0, 120),
    }));
  };

  const login = (identifier: string, password: string) => {
    const clean = identifier.trim().toLowerCase();
    const matched = state.users.find(
      (u) => u.email.toLowerCase() === clean || u.username.toLowerCase() === clean
    );
    if (!matched || matched.passwordDemo !== password) {
      toast.error('Invalid demo credentials. Select a demo role card or enter demo123.');
      return { ok: false, error: 'Invalid username/email or password' };
    }
    setCurrentUser(matched);
    setActiveFacilityState(matched.facilityScope);
    localStorage.setItem(SESSION_KEY, matched.id);
    toast.success(`Signed in as ${matched.name} (${matched.roleTitle})`);
    return { ok: true, user: matched };
  };

  const quickDemoLogin = (userId: string) => {
    const matched = state.users.find((u) => u.id === userId);
    if (!matched) return null;
    setCurrentUser(matched);
    setActiveFacilityState(matched.facilityScope);
    localStorage.setItem(SESSION_KEY, matched.id);
    toast.success(`Signed in as ${matched.name} (${matched.roleTitle})`);
    return matched;
  };

  const logout = () => {
    setCurrentUser(null);
    localStorage.removeItem(SESSION_KEY);
    toast.info('Logged out of SwarnaBake ERP demo session.');
  };

  const canAccess = (module: ModuleKey) => {
    if (!currentUser) return false;
    return hasModuleAccess(currentUser.role, module);
  };

  const canDo = (module: ModuleKey, action: ActionPermission) => {
    if (!currentUser) return false;
    return hasActionPermission(currentUser.role, module, action);
  };

  const canViewCostBom = useMemo(() => {
    if (!currentUser) return false;
    return ROLE_PERMISSIONS[currentUser.role].canViewCostBom;
  }, [currentUser]);

  const resetDemoData = () => {
    const fresh = getInitialErpState();
    setState(fresh);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    setIsDriverOfflineMode(false);
    toast.success('Demo dataset restored to initial bakery seed state.');
  };

  // --- SCENARIO 1 & PRODUCTION WORKFLOWS ---
  const executeDailyCutoff = (facilityId: 'FAC-A' | 'FAC-B') => {
    let transitionedCount = 0;
    setState((prev) => {
      const updatedOrders = prev.salesOrders.map((so) => {
        if (so.facilityId === facilityId && so.orderStatus === 'Confirmed') {
          transitionedCount += 1;
          return { ...so, orderStatus: 'Pending Production' as SalesOrderStatus };
        }
        return so;
      });
      return { ...prev, salesOrders: updatedOrders };
    });
    if (transitionedCount > 0) {
      logActivity(
        'Sales & Cut-Off',
        `Executed Daily Cut-Off (${facilityId})`,
        `Locked ${transitionedCount} confirmed wholesale orders into Pending Production queue.`,
        facilityId
      );
      toast.success(`Daily cut-off executed: ${transitionedCount} orders locked for ${facilityId} production.`);
    } else {
      toast.info(`No confirmed orders awaiting cut-off in ${facilityId}.`);
    }
    return transitionedCount;
  };

  const createProductionPlan: ErpContextValue['createProductionPlan'] = (input) => {
    if (input.items.length === 0) {
      toast.error('Select at least one product SKU to create a production plan.');
      return null;
    }
    const newPlan: ProductionPlan = {
      id: `PLAN-${Date.now()}`,
      planNumber: `PP-2026-${String(state.productionPlans.length + 1205)}`,
      facilityId: input.facilityId,
      productionDate: input.productionDate,
      shift: input.shift,
      line: input.line,
      supervisorId: input.supervisorId,
      priority: input.priority,
      items: input.items.map((item) => {
        const bom = state.boms.find((b) => b.productId === item.productId && b.active) ?? state.boms[0];
        return {
          productId: item.productId,
          bomId: bom.id,
          targetQty: item.targetQty,
          linkedOrderIds: item.linkedOrderIds,
        };
      }),
      status: 'Confirmed',
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      productionPlans: [newPlan, ...prev.productionPlans],
    }));
    logActivity(
      'Production Planning',
      `Created Plan ${newPlan.planNumber}`,
      `Consolidated ${newPlan.items.length} SKU runs on ${newPlan.line}.`,
      input.facilityId
    );
    toast.success(`Production Plan ${newPlan.planNumber} created.`);
    return newPlan;
  };

  const generateWorkOrdersFromPlan = (planId: string) => {
    const plan = state.productionPlans.find((p) => p.id === planId);
    if (!plan) return [];

    const existingForPlan = state.workOrders.filter((wo) => wo.planId === planId);
    if (existingForPlan.length > 0) {
      toast.info(`Work orders already generated for ${plan.planNumber}.`);
      return existingForPlan;
    }

    const createdWos: WorkOrder[] = plan.items.map((item, idx) => {
      const bom = state.boms.find((b) => b.id === item.bomId) ?? state.boms.find((b) => b.productId === item.productId);
      const product = state.products.find((p) => p.id === item.productId);
      const scale = bom ? item.targetQty / bom.standardOutputQty : 1;
      const materialAllocations = bom
        ? bom.ingredients.map((ing) => ({
            materialId: ing.materialId,
            requiredQty: Number((ing.quantity * scale * (1 + ing.standardLossPct / 100)).toFixed(2)),
            allocatedQty: 0,
            batchAllocations: [],
          }))
        : [];
      const seq = state.workOrders.length + idx + 9905;
      const skuPrefix = product?.sku.split('-')[0] ?? 'BATCH';
      return {
        id: `WO-${Date.now()}-${idx}`,
        woNumber: `WO-2026-${seq}`,
        planId: plan.id,
        facilityId: plan.facilityId,
        productId: item.productId,
        bomId: bom?.id ?? 'BOM-01',
        line: plan.line,
        shift: plan.shift,
        plannedQty: item.targetQty,
        actualQty: 0,
        rejectedQty: 0,
        wastageQty: 0,
        downtimeMinutes: 0,
        supervisorId: plan.supervisorId,
        batchNumber: `${skuPrefix}-LOT-${seq}`,
        startTime: `${plan.productionDate}T06:00`,
        expectedCompletion: `${plan.productionDate}T12:00`,
        status: 'Material Allocation',
        materialAllocations,
        linkedOrderIds: item.linkedOrderIds,
      };
    });

    setState((prev) => ({
      ...prev,
      productionPlans: prev.productionPlans.map((p) => (p.id === planId ? { ...p, status: 'Released' } : p)),
      workOrders: [...createdWos, ...prev.workOrders],
    }));

    logActivity(
      'Work Orders',
      `Exploded BOM & Generated ${createdWos.length} Work Orders`,
      `Plan ${plan.planNumber} converted into shop-floor Work Orders.`,
      plan.facilityId
    );
    toast.success(`${createdWos.length} Work Orders generated from ${plan.planNumber}.`);
    return createdWos;
  };

  const allocateWorkOrderMaterialsFefo = (woId: string) => {
    const wo = state.workOrders.find((w) => w.id === woId);
    if (!wo) return { ok: false, message: 'Work order not found.' };

    // Copy batches to simulate atomic transaction
    const workingBatches = state.batches.map((b) => ({ ...b }));
    const newMovements: StockMovement[] = [];
    const newFefoRecords: FEFOAllocationRecord[] = [];
    const updatedAllocations = wo.materialAllocations.map((alloc) => ({ ...alloc, batchAllocations: [...alloc.batchAllocations] }));

    for (const req of updatedAllocations) {
      let remaining = Number((req.requiredQty - req.allocatedQty).toFixed(2));
      if (remaining <= 0) continue;

      const eligible = workingBatches
        .filter(
          (b) =>
            b.facilityId === wo.facilityId &&
            b.itemId === req.materialId &&
            b.itemKind === 'RM' &&
            b.qualityStatus === 'Passed' &&
            b.availableQty > 0 &&
            getDaysToExpiry(b.expiryDate) >= 0
        )
        .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate) || a.manufacturingDate.localeCompare(b.manufacturingDate));

      const batchPicks: { batchId: string; batchNumber: string; expiryDate: string; qty: number }[] = [];

      for (const batch of eligible) {
        if (remaining <= 0) break;
        const take = Math.min(batch.availableQty, remaining);
        batch.availableQty = Number((batch.availableQty - take).toFixed(2));
        remaining = Number((remaining - take).toFixed(2));

        batchPicks.push({
          batchId: batch.id,
          batchNumber: batch.batchNumber,
          expiryDate: batch.expiryDate,
          qty: take,
        });

        newMovements.push({
          id: `MOV-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: new Date().toISOString(),
          facilityId: wo.facilityId,
          itemId: req.materialId,
          itemKind: 'RM',
          batchId: batch.id,
          batchNumber: batch.batchNumber,
          fromWarehouse: batch.warehouse,
          toWarehouse: 'WIP',
          qtyIn: 0,
          qtyOut: take,
          movementType: 'Production Consumption',
          referenceDoc: wo.woNumber,
          performedBy: currentUser?.name ?? 'Supervisor',
          reason: `Issued to ${wo.woNumber} via FEFO`,
        });
      }

      if (remaining > 0.01) {
        const mat = state.rawMaterials.find((m) => m.id === req.materialId);
        const msg = `Insufficient valid FEFO stock for ${mat?.name ?? req.materialId} (Shortfall: ${remaining} ${mat?.uom ?? ''}).`;
        toast.error(msg);
        return { ok: false, message: msg };
      }

      req.allocatedQty = req.requiredQty;
      req.batchAllocations = [...req.batchAllocations, ...batchPicks];
      newFefoRecords.push({
        id: `FEFO-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        timestamp: new Date().toISOString(),
        facilityId: wo.facilityId,
        referenceType: 'Work Order',
        referenceNo: wo.woNumber,
        itemId: req.materialId,
        itemKind: 'RM',
        requestedQty: req.requiredQty,
        allocatedBatches: batchPicks,
        allocatedBy: currentUser?.name ?? 'Production Manager',
      });
    }

    setState((prev) => ({
      ...prev,
      batches: workingBatches,
      stockMovements: [...newMovements, ...prev.stockMovements],
      fefoHistory: [...newFefoRecords, ...prev.fefoHistory],
      workOrders: prev.workOrders.map((w) =>
        w.id === woId ? { ...w, materialAllocations: updatedAllocations, status: 'Ready for Production' } : w
      ),
    }));

    logActivity(
      'Work Orders',
      `Issued Raw Materials (FEFO) for ${wo.woNumber}`,
      `Allocated ${updatedAllocations.length} BOM materials from earliest-expiring valid lots.`,
      wo.facilityId
    );
    toast.success(`Raw materials issued via FEFO for ${wo.woNumber}. Work Order ready for production.`);
    return { ok: true, message: 'Materials allocated via FEFO.' };
  };

  const startWorkOrder = (woId: string) => {
    const wo = state.workOrders.find((w) => w.id === woId);
    if (!wo) return { ok: false, message: 'Work Order not found.' };
    const unallocated = wo.materialAllocations.some((a) => a.allocatedQty < a.requiredQty);
    if (unallocated) {
      const msg = 'Cannot start Work Order: allocate raw materials via FEFO first.';
      toast.error(msg);
      return { ok: false, message: msg };
    }
    setState((prev) => ({
      ...prev,
      workOrders: prev.workOrders.map((w) => (w.id === woId ? { ...w, status: 'In Progress' } : w)),
    }));
    logActivity('Work Orders', `Started Production ${wo.woNumber}`, `Line ${wo.line} running.`, wo.facilityId);
    toast.success(`${wo.woNumber} is now In Progress.`);
    return { ok: true, message: 'Work Order started.' };
  };

  const submitProductionReport: ErpContextValue['submitProductionReport'] = (input) => {
    const wo = state.workOrders.find((w) => w.id === input.workOrderId);
    if (!wo) return { ok: false, message: 'Work order not found.' };
    if (wo.status === 'Completed' || wo.status === 'Cancelled') {
      const msg = `Work Order ${wo.woNumber} is already ${wo.status} and cannot accept further entries.`;
      toast.error(msg);
      return { ok: false, message: msg };
    }
    if (input.producedQty <= 0) {
      toast.error('Produced quantity must be greater than zero.');
      return { ok: false, message: 'Produced quantity must be > 0.' };
    }
    if (input.rejectedQty + input.wastageQty > input.producedQty) {
      const msg = 'Rejected + Wastage quantity cannot exceed total produced quantity.';
      toast.error(msg);
      return { ok: false, message: msg };
    }

    const netGoodQty = Number((input.producedQty - input.rejectedQty - input.wastageQty).toFixed(2));
    const product = state.products.find((p) => p.id === wo.productId);
    const shelfDays = product?.shelfLifeDays ?? 7;
    const mfgDate = DEMO_TODAY_ISO;
    const expDateObj = new Date(`${mfgDate}T00:00:00`);
    expDateObj.setDate(expDateObj.getDate() + shelfDays);
    const expiryDate = expDateObj.toISOString().slice(0, 10);

    const sourceBatchIds = Array.from(
      new Set(wo.materialAllocations.flatMap((m) => m.batchAllocations.map((b) => b.batchId)))
    );

    const reportEntry: ProductionReportEntry = {
      id: `PR-${Date.now()}`,
      workOrderId: wo.id,
      woNumber: wo.woNumber,
      facilityId: wo.facilityId,
      line: wo.line,
      shift: wo.shift,
      producedQty: input.producedQty,
      rejectedQty: input.rejectedQty,
      wastageQty: input.wastageQty,
      downtimeMinutes: input.downtimeMinutes,
      startTime: input.startTime,
      endTime: input.endTime,
      reportedBy: currentUser?.name ?? 'Supervisor',
      reportedAt: new Date().toISOString(),
      remarks: input.remarks,
    };

    let createdFgBatch: InventoryBatch | null = null;
    let fgMovement: StockMovement | null = null;

    if (input.completeWorkOrder) {
      createdFgBatch = {
        id: `BAT-FG-${Date.now()}`,
        batchNumber: wo.batchNumber,
        itemId: wo.productId,
        itemKind: 'FG',
        facilityId: wo.facilityId,
        warehouse: 'FG',
        manufacturingDate: mfgDate,
        expiryDate,
        receivedDate: mfgDate,
        initialQty: netGoodQty,
        availableQty: netGoodQty,
        reservedQty: 0,
        damagedQty: input.rejectedQty,
        workOrderRef: wo.woNumber,
        sourceMaterialBatchIds: sourceBatchIds,
        qualityStatus: 'Passed',
        unitCost: product?.costPrice ?? 100,
      };
      fgMovement = {
        id: `MOV-FG-${Date.now()}`,
        timestamp: new Date().toISOString(),
        facilityId: wo.facilityId,
        itemId: wo.productId,
        itemKind: 'FG',
        batchId: createdFgBatch.id,
        batchNumber: createdFgBatch.batchNumber,
        fromWarehouse: 'WIP',
        toWarehouse: 'FG',
        qtyIn: netGoodQty,
        qtyOut: 0,
        movementType: 'Finished Goods Receipt',
        referenceDoc: wo.woNumber,
        performedBy: currentUser?.name ?? 'Supervisor',
        reason: `Completed batch ${wo.batchNumber} (${netGoodQty} net units)`,
      };
    }

    setState((prev) => ({
      ...prev,
      productionReports: [reportEntry, ...prev.productionReports],
      batches: createdFgBatch ? [createdFgBatch, ...prev.batches] : prev.batches,
      stockMovements: fgMovement ? [fgMovement, ...prev.stockMovements] : prev.stockMovements,
      workOrders: prev.workOrders.map((w) =>
        w.id === wo.id
          ? {
              ...w,
              actualQty: w.actualQty + netGoodQty,
              rejectedQty: w.rejectedQty + input.rejectedQty,
              wastageQty: w.wastageQty + input.wastageQty,
              downtimeMinutes: w.downtimeMinutes + input.downtimeMinutes,
              status: input.completeWorkOrder ? 'Completed' : 'In Progress',
              completedAt: input.completeWorkOrder ? new Date().toISOString() : undefined,
              remarks: input.remarks,
            }
          : w
      ),
      salesOrders: input.completeWorkOrder
        ? prev.salesOrders.map((so) =>
            wo.linkedOrderIds.includes(so.orderNumber) || wo.linkedOrderIds.includes(so.id)
              ? { ...so, orderStatus: 'Ready for Dispatch' }
              : so
          )
        : prev.salesOrders,
    }));

    logActivity(
      'Production Reporting',
      input.completeWorkOrder ? `Completed ${wo.woNumber} -> Batch ${wo.batchNumber}` : `Logged Output for ${wo.woNumber}`,
      `Produced ${input.producedQty} (Net: ${netGoodQty}, Rejected: ${input.rejectedQty}, Wastage: ${input.wastageQty}).`,
      wo.facilityId
    );
    toast.success(
      input.completeWorkOrder
        ? `Work Order ${wo.woNumber} completed! FG Batch ${wo.batchNumber} (${netGoodQty} units) added to Finished Goods.`
        : `Shift production log recorded for ${wo.woNumber}.`
    );
    return { ok: true, message: 'Production logged.', generatedBatchNumber: createdFgBatch?.batchNumber };
  };

  // --- SCENARIO 2: FEFO ALLOCATION, EXPIRY BLOCK, RECALL ---
  const allocateFefoStock: ErpContextValue['allocateFefoStock'] = (input) => {
    if (input.requiredQty <= 0) {
      toast.error('Requested quantity must be positive.');
      return { ok: false, message: 'Quantity must be > 0.' };
    }
    const eligible = state.batches
      .filter(
        (b) =>
          b.facilityId === input.facilityId &&
          b.itemId === input.itemId &&
          b.itemKind === input.itemKind &&
          b.qualityStatus === 'Passed' &&
          b.availableQty > 0 &&
          getDaysToExpiry(b.expiryDate) >= input.minRemainingDays
      )
      .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate) || a.manufacturingDate.localeCompare(b.manufacturingDate));

    let remaining = input.requiredQty;
    const working = state.batches.map((b) => ({ ...b }));
    const picks: { batchId: string; batchNumber: string; expiryDate: string; qty: number }[] = [];
    const movements: StockMovement[] = [];

    for (const batch of eligible) {
      if (remaining <= 0) break;
      const target = working.find((wb) => wb.id === batch.id)!;
      const take = Math.min(target.availableQty, remaining);
      target.availableQty = Number((target.availableQty - take).toFixed(2));
      target.reservedQty = Number((target.reservedQty + take).toFixed(2));
      remaining = Number((remaining - take).toFixed(2));
      picks.push({
        batchId: target.id,
        batchNumber: target.batchNumber,
        expiryDate: target.expiryDate,
        qty: take,
      });
      movements.push({
        id: `MOV-FEFO-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        timestamp: new Date().toISOString(),
        facilityId: input.facilityId,
        itemId: input.itemId,
        itemKind: input.itemKind,
        batchId: target.id,
        batchNumber: target.batchNumber,
        fromWarehouse: target.warehouse,
        qtyIn: 0,
        qtyOut: take,
        movementType: 'FEFO Dispatch',
        referenceDoc: input.referenceNo,
        performedBy: currentUser?.name ?? 'Warehouse Staff',
        reason: `FEFO allocation (min ${input.minRemainingDays}d shelf-life rule)`,
      });
    }

    if (remaining > 0) {
      const msg = `Insufficient compliant FEFO stock (Min ${input.minRemainingDays} days remaining). Shortfall: ${remaining}. Expired/blocked lots excluded.`;
      toast.error(msg);
      return { ok: false, message: msg };
    }

    const record: FEFOAllocationRecord = {
      id: `FEFO-${Date.now()}`,
      timestamp: new Date().toISOString(),
      facilityId: input.facilityId,
      referenceType: input.referenceType,
      referenceNo: input.referenceNo,
      itemId: input.itemId,
      itemKind: input.itemKind,
      requestedQty: input.requiredQty,
      allocatedBatches: picks,
      allocatedBy: currentUser?.name ?? 'Warehouse Staff',
    };

    setState((prev) => ({
      ...prev,
      batches: working,
      stockMovements: [...movements, ...prev.stockMovements],
      fefoHistory: [record, ...prev.fefoHistory],
    }));

    logActivity(
      'FEFO Allocation',
      `FEFO Pick Confirmed (${input.referenceNo})`,
      `Auto-allocated ${picks.map((p) => `${p.batchNumber} (${p.qty})`).join(', ')}.`,
      input.facilityId
    );
    toast.success(`FEFO allocated ${input.requiredQty} units starting with earliest valid batch ${picks[0].batchNumber}.`);
    return { ok: true, message: 'FEFO allocated.', allocations: picks };
  };

  const attemptManualBatchPick = (batchId: string, minRemainingDays = 0) => {
    const batch = state.batches.find((b) => b.id === batchId);
    if (!batch) return { ok: false, message: 'Batch not found.' };
    const daysLeft = getDaysToExpiry(batch.expiryDate);
    if (daysLeft < 0) {
      const msg = `EXPIRY VIOLATION BLOCK: Batch ${batch.batchNumber} expired ${Math.abs(daysLeft)} day(s) ago (${batch.expiryDate}). FEFO policy prohibits allocation.`;
      toast.error(msg);
      logActivity('FEFO Compliance', `Blocked Expired Batch Pick (${batch.batchNumber})`, msg, batch.facilityId);
      return { ok: false, message: msg };
    }
    if (batch.qualityStatus !== 'Passed') {
      const msg = `QUALITY BLOCK: Batch ${batch.batchNumber} status is "${batch.qualityStatus}" and cannot be allocated.`;
      toast.error(msg);
      return { ok: false, message: msg };
    }
    if (daysLeft < minRemainingDays) {
      const msg = `SHELF-LIFE VIOLATION: Batch ${batch.batchNumber} has ${daysLeft} days left, below customer minimum (${minRemainingDays} days).`;
      toast.error(msg);
      return { ok: false, message: msg };
    }
    return { ok: true, message: `Batch ${batch.batchNumber} is eligible (${daysLeft} days remaining).` };
  };

  const createStockMovement: ErpContextValue['createStockMovement'] = (input) => {
    const batch = state.batches.find((b) => b.id === input.batchId);
    if (!batch) return { ok: false, message: 'Batch not found.' };
    if (input.qty <= 0) {
      toast.error('Movement quantity must be positive.');
      return { ok: false, message: 'Quantity must be > 0.' };
    }
    if (input.movementType !== 'Stock Receipt (GRN)' && input.qty > batch.availableQty) {
      toast.error(`Cannot move ${input.qty}: only ${batch.availableQty} available in ${batch.batchNumber}.`);
      return { ok: false, message: 'Insufficient batch quantity.' };
    }

    const updatedBatches = state.batches.map((b) => {
      if (b.id !== batch.id) return b;
      if (input.movementType === 'Damaged / Scrap') {
        return {
          ...b,
          availableQty: Number((b.availableQty - input.qty).toFixed(2)),
          damagedQty: Number((b.damagedQty + input.qty).toFixed(2)),
          warehouse: 'REJ' as WarehouseZone,
        };
      }
      if (input.movementType === 'Stock Adjustment') {
        return { ...b, availableQty: Number((b.availableQty - input.qty).toFixed(2)) };
      }
      if (input.movementType === 'Stock Transfer' && input.targetFacilityId) {
        return { ...b, availableQty: Number((b.availableQty - input.qty).toFixed(2)) };
      }
      return { ...b, availableQty: Number((b.availableQty - input.qty).toFixed(2)) };
    });

    // If inter-facility stock transfer, create destination batch in TRANSIT or target facility
    if (input.movementType === 'Stock Transfer' && input.targetFacilityId) {
      updatedBatches.unshift({
        ...batch,
        id: `BAT-TRF-${Date.now()}`,
        batchNumber: `${batch.batchNumber}-TRF`,
        facilityId: input.targetFacilityId,
        warehouse: 'TRANSIT',
        initialQty: input.qty,
        availableQty: input.qty,
        reservedQty: 0,
        damagedQty: 0,
        receivedDate: DEMO_TODAY_ISO,
      });
    }

    const mov: StockMovement = {
      id: `MOV-${Date.now()}`,
      timestamp: new Date().toISOString(),
      facilityId: input.facilityId,
      targetFacilityId: input.targetFacilityId,
      itemId: input.itemId,
      itemKind: input.itemKind,
      batchId: batch.id,
      batchNumber: batch.batchNumber,
      fromWarehouse: batch.warehouse,
      toWarehouse: input.toWarehouse ?? (input.movementType === 'Damaged / Scrap' ? 'REJ' : 'TRANSIT'),
      qtyIn: 0,
      qtyOut: input.qty,
      movementType: input.movementType,
      referenceDoc: `STR-${String(Date.now()).slice(-5)}`,
      performedBy: currentUser?.name ?? 'Warehouse Staff',
      reason: input.reason,
    };

    setState((prev) => ({
      ...prev,
      batches: updatedBatches,
      stockMovements: [mov, ...prev.stockMovements],
    }));

    logActivity('Inventory', `${input.movementType} (${batch.batchNumber})`, `${input.qty} units — ${input.reason}`, input.facilityId);
    toast.success(`${input.movementType} recorded for ${batch.batchNumber}.`);
    return { ok: true, message: 'Movement saved.' };
  };

  const createStockCount: ErpContextValue['createStockCount'] = (session) => {
    const newSession: StockCountSession = {
      ...session,
      id: `SC-${Date.now()}`,
      sessionNumber: `CNT-2026-${String(1205 + state.stockCounts.length)}`,
      status: 'Submitted',
    };
    setState((prev) => ({ ...prev, stockCounts: [newSession, ...prev.stockCounts] }));
    logActivity('Physical Stock Count', `Submitted ${newSession.sessionNumber}`, `${newSession.lines.length} items counted.`, session.facilityId);
    toast.success(`Stock count ${newSession.sessionNumber} submitted for approval.`);
  };

  const approveStockCount = (sessionId: string) => {
    setState((prev) => ({
      ...prev,
      stockCounts: prev.stockCounts.map((s) => (s.id === sessionId ? { ...s, status: 'Approved' } : s)),
    }));
    toast.success('Physical stock count approved and reconciled.');
  };

  const createProductRecall: ErpContextValue['createProductRecall'] = (input) => {
    const targetBatch = state.batches.find(
      (b) => b.batchNumber.toLowerCase() === input.targetBatchNumber.trim().toLowerCase()
    );
    if (!targetBatch) {
      toast.error(`Batch "${input.targetBatchNumber}" not found in batch registry.`);
      return { ok: false, message: 'Batch not found.' };
    }

    // Trace affected batches (either the RM batch + all FG batches made from it, or the FG batch itself)
    const affectedBatchIds = new Set<string>([targetBatch.id]);
    const affectedBatchNumbers = new Set<string>([targetBatch.batchNumber]);

    if (targetBatch.itemKind === 'RM') {
      state.batches.forEach((b) => {
        if (b.sourceMaterialBatchIds?.includes(targetBatch.id)) {
          affectedBatchIds.add(b.id);
          affectedBatchNumbers.add(b.batchNumber);
        }
      });
    } else if (targetBatch.sourceMaterialBatchIds?.length) {
      // Also find sibling FG batches sharing contaminated source RM lot if desired, or keep targeted FG batch + mark
      state.batches.forEach((b) => {
        if (b.id === targetBatch.id) {
          affectedBatchIds.add(b.id);
        }
      });
    }

    const impactedDispatches = state.dispatches.filter((d) =>
      d.items.some((i) => affectedBatchNumbers.has(i.batchNumber))
    );
    const affectedCustomerIds = Array.from(new Set(impactedDispatches.map((d) => d.customerId)));
    const affectedOrderNumbers = Array.from(new Set(impactedDispatches.map((d) => d.orderNumber)));

    const recall: ProductRecallRecord = {
      id: `RCL-${Date.now()}`,
      recallNumber: `RCL-2026-${String(101 + state.recalls.length)}`,
      createdAt: new Date().toISOString(),
      initiatedBy: currentUser?.name ?? 'Quality Manager',
      targetBatchNumber: targetBatch.batchNumber,
      sourceMaterialBatch: targetBatch.itemKind === 'RM' ? targetBatch.batchNumber : targetBatch.sourceMaterialBatchIds?.join(', '),
      affectedBatchIds: Array.from(affectedBatchIds),
      affectedCustomerIds,
      affectedOrderNumbers,
      reason: input.reason,
      severity: input.severity,
      status: 'Active Recall',
    };

    setState((prev) => ({
      ...prev,
      recalls: [recall, ...prev.recalls],
      batches: prev.batches.map((b) =>
        affectedBatchIds.has(b.id) ? { ...b, qualityStatus: 'Blocked (Recall)' } : b
      ),
    }));

    logActivity(
      'Quality & Recall',
      `Initiated ${recall.recallNumber} for ${targetBatch.batchNumber}`,
      `Blocked ${affectedBatchIds.size} batch(es); flagged ${affectedOrderNumbers.length} customer order(s).`,
      targetBatch.facilityId
    );
    toast.warning(`Recall ${recall.recallNumber} active: ${affectedBatchIds.size} batch(es) blocked from FEFO allocation.`);
    return { ok: true, recall, message: 'Recall initiated and affected stock blocked.' };
  };

  const updateRecallStatus = (recallId: string, status: ProductRecallRecord['status']) => {
    setState((prev) => ({
      ...prev,
      recalls: prev.recalls.map((r) => (r.id === recallId ? { ...r, status } : r)),
    }));
    toast.success(`Recall status updated to ${status}.`);
  };

  // --- MASTER DATA & BOM ---
  const saveProduct = (product: ProductMasterItem) => {
    setState((prev) => {
      const exists = prev.products.some((p) => p.id === product.id);
      return {
        ...prev,
        products: exists
          ? prev.products.map((p) => (p.id === product.id ? product : p))
          : [product, ...prev.products],
      };
    });
    logActivity('Master Data', `Saved Product ${product.sku}`, product.name);
    toast.success(`Product ${product.sku} saved.`);
  };

  const saveRawMaterial = (material: RawMaterialItem) => {
    setState((prev) => {
      const exists = prev.rawMaterials.some((m) => m.id === material.id);
      return {
        ...prev,
        rawMaterials: exists
          ? prev.rawMaterials.map((m) => (m.id === material.id ? material : m))
          : [material, ...prev.rawMaterials],
      };
    });
    logActivity('Master Data', `Saved Material ${material.code}`, material.name);
    toast.success(`Material ${material.code} saved.`);
  };

  const saveBom = (bom: BOMDefinition) => {
    setState((prev) => {
      const exists = prev.boms.some((b) => b.id === bom.id);
      return {
        ...prev,
        boms: exists ? prev.boms.map((b) => (b.id === bom.id ? bom : b)) : [bom, ...prev.boms],
      };
    });
    logActivity('BOM Management', `Saved BOM ${bom.bomCode}`, `Version ${bom.version} (${bom.ingredients.length} ingredients)`);
    toast.success(`BOM ${bom.bomCode} saved.`);
  };

  // --- PROCUREMENT ---
  const createPurchaseRequest: ErpContextValue['createPurchaseRequest'] = (pr) => {
    const newPr: PurchaseRequest = {
      ...pr,
      id: `PRQ-${Date.now()}`,
      requestNumber: `PR-2026-${String(194 + state.purchaseRequests.length)}`,
      status: 'Pending',
    };
    setState((prev) => ({ ...prev, purchaseRequests: [newPr, ...prev.purchaseRequests] }));
    logActivity('Procurement', `Created ${newPr.requestNumber}`, `Requested ${pr.quantity} units.`, pr.facilityId);
    toast.success(`Purchase Request ${newPr.requestNumber} created.`);
  };

  const updatePrStatus = (prId: string, status: PurchaseRequest['status']) => {
    setState((prev) => ({
      ...prev,
      purchaseRequests: prev.purchaseRequests.map((p) => (p.id === prId ? { ...p, status } : p)),
    }));
    toast.success(`Purchase Request status updated to ${status}.`);
  };

  const createPurchaseOrder: ErpContextValue['createPurchaseOrder'] = (po) => {
    const newPo: PurchaseOrder = {
      ...po,
      id: `PO-${Date.now()}`,
      poNumber: `PO-2026-${String(844 + state.purchaseOrders.length)}`,
    };
    setState((prev) => ({
      ...prev,
      purchaseOrders: [newPo, ...prev.purchaseOrders],
      purchaseRequests: po.linkedPrId
        ? prev.purchaseRequests.map((pr) => (pr.id === po.linkedPrId ? { ...pr, status: 'Converted to PO' } : pr))
        : prev.purchaseRequests,
    }));
    logActivity('Procurement', `Issued ${newPo.poNumber}`, `Total ₹${newPo.totalAmount.toFixed(2)}`, po.facilityId);
    toast.success(`Purchase Order ${newPo.poNumber} created.`);
  };

  const updatePoStatus = (poId: string, status: PurchaseOrder['status']) => {
    setState((prev) => ({
      ...prev,
      purchaseOrders: prev.purchaseOrders.map((p) => (p.id === poId ? { ...p, status } : p)),
    }));
    toast.success(`Purchase Order updated to ${status}.`);
  };

  const createGrn: ErpContextValue['createGrn'] = (input) => {
    const po = state.purchaseOrders.find((p) => p.id === input.poId);
    if (!po) return { ok: false, message: 'Purchase order not found.' };
    if (input.receivedQty <= 0) {
      toast.error('Received quantity must be positive.');
      return { ok: false, message: 'Received quantity must be > 0.' };
    }
    if (input.damagedQty + input.rejectedQty > input.receivedQty) {
      toast.error('Damaged + Rejected quantity cannot exceed received quantity.');
      return { ok: false, message: 'Invalid damaged/rejected split.' };
    }

    const material = state.rawMaterials.find((m) => m.id === input.materialId);
    const grnNumber = `GRN-2026-${String(440 + state.grns.length)}`;
    const newGrn: GoodsReceiptNote = {
      id: `GRN-${Date.now()}`,
      grnNumber,
      poId: po.id,
      poNumber: po.poNumber,
      supplierId: po.supplierId,
      facilityId: po.facilityId,
      receivedDate: DEMO_TODAY_ISO,
      materialId: input.materialId,
      receivedQty: input.receivedQty,
      damagedQty: input.damagedQty,
      rejectedQty: input.rejectedQty,
      supplierBatchNumber: input.supplierBatchNumber,
      mfgDate: input.mfgDate,
      expiryDate: input.expiryDate,
      iqcStatus: 'Pending IQC',
      receivedBy: currentUser?.name ?? 'Warehouse Staff',
    };

    const quarantineBatch: InventoryBatch = {
      id: `BAT-GRN-${Date.now()}`,
      batchNumber: input.supplierBatchNumber,
      itemId: input.materialId,
      itemKind: 'RM',
      facilityId: po.facilityId,
      warehouse: material?.category === 'Packaging' ? 'PM' : 'RM',
      manufacturingDate: input.mfgDate,
      expiryDate: input.expiryDate,
      receivedDate: DEMO_TODAY_ISO,
      initialQty: input.receivedQty,
      availableQty: input.receivedQty - input.rejectedQty - input.damagedQty,
      reservedQty: 0,
      damagedQty: input.damagedQty + input.rejectedQty,
      supplierId: po.supplierId,
      grnRef: grnNumber,
      qualityStatus: 'Pending IQC',
      unitCost: material?.unitCost ?? 50,
    };

    setState((prev) => ({
      ...prev,
      grns: [newGrn, ...prev.grns],
      batches: [quarantineBatch, ...prev.batches],
      purchaseOrders: prev.purchaseOrders.map((p) => {
        if (p.id !== po.id) return p;
        const lines = p.lines.map((l) =>
          l.materialId === input.materialId ? { ...l, receivedQty: l.receivedQty + input.receivedQty } : l
        );
        const allReceived = lines.every((l) => l.receivedQty >= l.quantity);
        return { ...p, lines, status: allReceived ? 'Fully Received' : 'Partially Received' };
      }),
    }));

    logActivity('GRN', `Recorded ${grnNumber}`, `Batch ${input.supplierBatchNumber} awaiting IQC.`, po.facilityId);
    toast.success(`GRN ${grnNumber} recorded. Batch placed in Quarantine pending Incoming QC.`);
    return { ok: true, message: 'GRN recorded.' };
  };

  const submitIqc: ErpContextValue['submitIqc'] = (input) => {
    const grn = state.grns.find((g) => g.id === input.grnId);
    if (!grn) return { ok: false, message: 'GRN not found.' };
    if (input.acceptedQty + input.rejectedQty > grn.receivedQty) {
      toast.error('Accepted + Rejected quantity cannot exceed GRN received quantity.');
      return { ok: false, message: 'Invalid IQC quantities.' };
    }

    const iqcRecord: IncomingQC = {
      id: `IQC-${Date.now()}`,
      iqcNumber: `IQC-2026-${String(315 + state.iqcRecords.length)}`,
      grnId: grn.id,
      grnNumber: grn.grnNumber,
      materialId: grn.materialId,
      supplierId: grn.supplierId,
      facilityId: grn.facilityId,
      batchNumber: grn.supplierBatchNumber,
      inspectionDate: DEMO_TODAY_ISO,
      inspectedQty: grn.receivedQty,
      acceptedQty: input.acceptedQty,
      rejectedQty: input.rejectedQty,
      moisturePct: input.moisturePct,
      packagingIntact: input.packagingIntact,
      coaVerified: input.coaVerified,
      result: input.result,
      inspectorName: currentUser?.name ?? 'QA Chemist',
      remarks: input.remarks,
    };

    const newQStatus =
      input.result === 'Accepted' || input.result === 'Partially Accepted'
        ? 'Passed'
        : input.result === 'On Hold'
        ? 'Hold'
        : 'Rejected';

    const movement: StockMovement | null =
      input.acceptedQty > 0
        ? {
            id: `MOV-IQC-${Date.now()}`,
            timestamp: new Date().toISOString(),
            facilityId: grn.facilityId,
            itemId: grn.materialId,
            itemKind: 'RM',
            batchNumber: grn.supplierBatchNumber,
            toWarehouse: 'RM',
            qtyIn: input.acceptedQty,
            qtyOut: 0,
            movementType: 'Stock Receipt (GRN)',
            referenceDoc: grn.grnNumber,
            performedBy: currentUser?.name ?? 'QA Chemist',
            reason: `IQC ${iqcRecord.iqcNumber}: ${input.result}`,
          }
        : null;

    setState((prev) => ({
      ...prev,
      iqcRecords: [iqcRecord, ...prev.iqcRecords],
      grns: prev.grns.map((g) => (g.id === grn.id ? { ...g, iqcStatus: input.result } : g)),
      batches: prev.batches.map((b) =>
        b.grnRef === grn.grnNumber
          ? {
              ...b,
              availableQty: input.acceptedQty,
              damagedQty: input.rejectedQty,
              qualityStatus: newQStatus,
              warehouse: input.result === 'Rejected' ? 'REJ' : b.warehouse,
            }
          : b
      ),
      stockMovements: movement ? [movement, ...prev.stockMovements] : prev.stockMovements,
    }));

    logActivity('Incoming QC', `${iqcRecord.iqcNumber} (${input.result})`, `GRN ${grn.grnNumber}: ${input.acceptedQty} accepted.`, grn.facilityId);
    toast.success(`IQC ${iqcRecord.iqcNumber} completed (${input.result}). Inventory updated.`);
    return { ok: true, message: 'IQC submitted.' };
  };

  // --- SALES & DISPATCH & SCENARIO 3 DRIVER PWA ---
  const createCustomer: ErpContextValue['createCustomer'] = (customer) => {
    const newCust: Customer = {
      ...customer,
      id: `CUST-${Date.now()}`,
      code: `C-${1041 + state.customers.length}`,
    };
    setState((prev) => ({ ...prev, customers: [newCust, ...prev.customers] }));
    logActivity('Customers', `Added Customer ${newCust.code}`, newCust.name);
    toast.success(`Customer ${newCust.name} added.`);
  };

  const createSalesOrder: ErpContextValue['createSalesOrder'] = (order) => {
    if (!order.lines.length || order.lines.some((l) => l.quantity <= 0)) {
      toast.error('Sales order must contain valid line items with positive quantities.');
      return { ok: false, message: 'Invalid order lines.' };
    }
    const cust = state.customers.find((c) => c.id === order.customerId);
    if (!cust) return { ok: false, message: 'Customer not found.' };

    const creditBreach = cust.currentReceivables + order.grandTotal > cust.creditLimit;
    const newOrder: SalesOrder = {
      ...order,
      id: `SO-${Date.now()}`,
      orderNumber: `SO-${8817 + state.salesOrders.length}`,
      orderStatus: creditBreach ? 'Draft' : order.orderStatus,
      notes: creditBreach
        ? `${order.notes ? `${order.notes} | ` : ''}Auto-held: Credit limit exceeded`
        : order.notes,
    };

    setState((prev) => ({ ...prev, salesOrders: [newOrder, ...prev.salesOrders] }));
    logActivity('Sales Orders', `Created ${newOrder.orderNumber}`, `${cust.name} — ₹${newOrder.grandTotal.toFixed(2)}`, order.facilityId);
    if (creditBreach) {
      toast.warning(`${newOrder.orderNumber} saved as Draft (Credit Limit Check triggered).`);
    } else {
      toast.success(`Sales Order ${newOrder.orderNumber} created.`);
    }
    return { ok: true, message: 'Sales order created.' };
  };

  const updateSalesOrderStatus = (orderId: string, status: SalesOrderStatus) => {
    setState((prev) => ({
      ...prev,
      salesOrders: prev.salesOrders.map((o) => (o.id === orderId ? { ...o, orderStatus: status } : o)),
    }));
    toast.success(`Sales Order status updated to ${status}.`);
  };

  const createDispatchFromOrder: ErpContextValue['createDispatchFromOrder'] = (input) => {
    const so = state.salesOrders.find((o) => o.id === input.salesOrderId);
    const driver = state.users.find((u) => u.id === input.driverId) ?? state.employees.find((e) => e.id === input.driverId);
    if (!so) return { ok: false, message: 'Sales order not found.' };

    const dnNumber = `DN-${9015 + state.dispatches.length}`;
    const totalWeightKg = so.lines.reduce((acc, line) => {
      const p = state.products.find((prd) => prd.id === line.productId);
      return acc + ((p?.weightGrams ?? 400) * line.quantity) / 1000;
    }, 0);

    const newDispatch: DispatchRecord = {
      id: `DISP-${Date.now()}`,
      dnNumber,
      salesOrderId: so.id,
      orderNumber: so.orderNumber,
      customerId: so.customerId,
      facilityId: so.facilityId,
      routeName: input.routeName,
      sequenceNo: state.dispatches.filter((d) => d.driverId === input.driverId).length + 1,
      driverId: input.driverId,
      driverName: driver?.name ?? 'Assigned Driver',
      vehicleNumber: input.vehicleNumber,
      dispatchDate: DEMO_TODAY_ISO,
      totalWeightKg: Number(totalWeightKg.toFixed(1)),
      cratesIssued: input.cratesIssued,
      cratesReturned: 0,
      items: so.lines.map((line) => {
        const bestBatch = state.batches
          .filter(
            (b) =>
              b.facilityId === so.facilityId &&
              b.itemId === line.productId &&
              b.itemKind === 'FG' &&
              b.qualityStatus === 'Passed' &&
              getDaysToExpiry(b.expiryDate) >= 0
          )
          .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))[0];
        return {
          productId: line.productId,
          assignedQty: line.quantity,
          deliveredQty: line.quantity,
          rejectedQty: 0,
          batchNumber: bestBatch?.batchNumber ?? 'FEFO-PENDING',
        };
      }),
      expectedCashAmount: so.grandTotal,
      cashCollected: 0,
      digitalCollected: 0,
      deliveryStatus: 'Ready to Dispatch',
    };

    const crateTx: CrateTransaction = {
      id: `CRT-${Date.now()}`,
      date: DEMO_TODAY_ISO,
      facilityId: so.facilityId,
      customerId: so.customerId,
      dnNumber,
      cratesIssued: input.cratesIssued,
      cratesReturned: 0,
      damagedCrates: 0,
      driverName: newDispatch.driverName,
    };

    setState((prev) => ({
      ...prev,
      dispatches: [newDispatch, ...prev.dispatches],
      crateTransactions: [crateTx, ...prev.crateTransactions],
      customers: prev.customers.map((c) =>
        c.id === so.customerId ? { ...c, activeCrateBalance: c.activeCrateBalance + input.cratesIssued } : c
      ),
      salesOrders: prev.salesOrders.map((o) =>
        o.id === so.id ? { ...o, orderStatus: 'Dispatched' } : o
      ),
    }));

    logActivity('Dispatch', `Assigned ${dnNumber} (${so.orderNumber})`, `Driver: ${newDispatch.driverName} · Vehicle ${input.vehicleNumber}`, so.facilityId);
    toast.success(`Delivery Note ${dnNumber} dispatched to ${newDispatch.driverName}.`);
    return { ok: true, message: 'Dispatched.' };
  };

  const assignDriverToDispatch = (dispatchId: string, driverId: string, vehicleNumber: string, routeName: string) => {
    const driver = state.users.find((u) => u.id === driverId) ?? state.employees.find((e) => e.id === driverId);
    setState((prev) => ({
      ...prev,
      dispatches: prev.dispatches.map((d) =>
        d.id === dispatchId
          ? {
              ...d,
              driverId,
              driverName: driver?.name ?? d.driverName,
              vehicleNumber,
              routeName,
              deliveryStatus: 'Dispatched',
            }
          : d
      ),
    }));
    toast.success('Driver and vehicle updated on Dispatch Board.');
  };

  const markDriverArrived = (dispatchId: string) => {
    setState((prev) => ({
      ...prev,
      dispatches: prev.dispatches.map((d) =>
        d.id === dispatchId ? { ...d, deliveryStatus: 'In Transit', arrivedAt: new Date().toISOString() } : d
      ),
    }));
    toast.info('Marked arrived at customer drop-off location.');
  };

  const applyPodToState = (prev: ErpState, dispatchId: string, payload: OfflineSyncQueueItem['payload']): ErpState => {
    const targetDispatch = prev.dispatches.find((d) => d.id === dispatchId);
    if (!targetDispatch) return prev;

    const updatedDispatches = prev.dispatches.map((d) => {
      if (d.id !== dispatchId) return d;
      return {
        ...d,
        deliveryStatus: payload.deliveryStatus,
        cratesReturned: payload.cratesReturned,
        cashCollected: payload.cashCollected,
        digitalCollected: payload.digitalCollected,
        customerAcknowledgement: payload.customerAcknowledgement,
        signatureDataUrl: payload.signatureDataUrl,
        photoProofFilename: payload.photoProofFilename,
        failureReason: payload.failureReason,
        remarks: payload.remarks,
        completedAt: new Date().toISOString(),
        items: d.items.map((item) => {
          const upd = payload.deliveredItems.find((i) => i.productId === item.productId);
          return upd ? { ...item, deliveredQty: upd.deliveredQty, rejectedQty: upd.rejectedQty } : item;
        }),
      };
    });

    const newCrateTx: CrateTransaction = {
      id: `CRT-POD-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      date: DEMO_TODAY_ISO,
      facilityId: targetDispatch.facilityId,
      customerId: targetDispatch.customerId,
      dnNumber: targetDispatch.dnNumber,
      cratesIssued: 0,
      cratesReturned: payload.cratesReturned,
      damagedCrates: 0,
      driverName: targetDispatch.driverName,
    };

    const existingSettlement = prev.cashSettlements.find(
      (s) => s.driverId === targetDispatch.driverId && s.date === DEMO_TODAY_ISO && s.status === 'Pending'
    );
    const updatedSettlements = existingSettlement
      ? prev.cashSettlements.map((s) =>
          s.id === existingSettlement.id
            ? {
                ...s,
                expectedCash: s.expectedCash + payload.cashCollected,
                digitalTotal: s.digitalTotal + payload.digitalCollected,
              }
            : s
        )
      : [
          {
            id: `SET-${Date.now()}`,
            settlementNumber: `CSH-2026-${String(1204 + prev.cashSettlements.length)}`,
            facilityId: targetDispatch.facilityId,
            driverId: targetDispatch.driverId,
            driverName: targetDispatch.driverName,
            date: DEMO_TODAY_ISO,
            expectedCash: payload.cashCollected,
            actualCashHanded: 0,
            digitalTotal: payload.digitalCollected,
            difference: -payload.cashCollected,
            status: 'Pending' as const,
          },
          ...prev.cashSettlements,
        ];

    return {
      ...prev,
      dispatches: updatedDispatches,
      salesOrders: prev.salesOrders.map((so) =>
        so.id === targetDispatch.salesOrderId
          ? {
              ...so,
              orderStatus: payload.deliveryStatus === 'Delivered' ? 'Delivered' : so.orderStatus,
            }
          : so
      ),
      customers: prev.customers.map((c) =>
        c.id === targetDispatch.customerId
          ? { ...c, activeCrateBalance: Math.max(0, c.activeCrateBalance - payload.cratesReturned) }
          : c
      ),
      crateTransactions: [newCrateTx, ...prev.crateTransactions],
      cashSettlements: updatedSettlements,
    };
  };

  const submitDriverPod: ErpContextValue['submitDriverPod'] = (dispatchId, payload) => {
    const disp = state.dispatches.find((d) => d.id === dispatchId);
    if (!disp) return { ok: false, queuedOffline: false, message: 'Delivery record not found.' };

    for (const item of payload.deliveredItems) {
      const orig = disp.items.find((i) => i.productId === item.productId);
      if (orig && item.deliveredQty + item.rejectedQty > orig.assignedQty) {
        toast.error('Delivered + Rejected quantity cannot exceed assigned quantity.');
        return { ok: false, queuedOffline: false, message: 'Quantity validation failed.' };
      }
    }

    if (isDriverOfflineMode) {
      const qItem: OfflineSyncQueueItem = {
        id: `OFFQ-${Date.now()}`,
        idempotencyKey: `uuid-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        dispatchId,
        dnNumber: disp.dnNumber,
        queuedAt: new Date().toISOString(),
        payload,
        syncState: 'Queued',
      };
      setState((prev) => ({
        ...prev,
        offlineSyncQueue: [...prev.offlineSyncQueue, qItem],
      }));
      toast.warning(`Offline Simulation: POD for ${disp.dnNumber} saved in local queue (Pending Sync).`);
      return { ok: true, queuedOffline: true, message: 'Queued offline.' };
    }

    setState((prev) => applyPodToState(prev, dispatchId, payload));
    logActivity(
      'Driver POD',
      `Completed ${disp.dnNumber} (${payload.deliveryStatus})`,
      `Cash: ₹${payload.cashCollected}, Crates Returned: ${payload.cratesReturned}.`,
      disp.facilityId
    );
    toast.success(`POD submitted for ${disp.dnNumber}. Order, Crate Ledger & Cash Settlement updated.`);
    return { ok: true, queuedOffline: false, message: 'POD submitted.' };
  };

  const syncDriverOfflineQueue = () => {
    const pending = state.offlineSyncQueue.filter((q) => q.syncState === 'Queued');
    if (pending.length === 0) {
      toast.info('No queued offline POD updates to synchronize.');
      return { syncedCount: 0 };
    }
    setState((prev) => {
      let nextState = { ...prev };
      for (const item of pending) {
        nextState = applyPodToState(nextState, item.dispatchId, item.payload);
      }
      nextState.offlineSyncQueue = prev.offlineSyncQueue.map((q) =>
        q.syncState === 'Queued' ? { ...q, syncState: 'Synced' } : q
      );
      return nextState;
    });
    logActivity(
      'Driver PWA Sync',
      `Simulated Offline Queue Synced (${pending.length} PODs)`,
      `Synchronized ${pending.map((p) => p.dnNumber).join(', ')} into ERP ledgers.`
    );
    toast.success(`Simulated Sync Complete: ${pending.length} offline delivery POD(s) reconciled.`);
    return { syncedCount: pending.length };
  };

  // --- QUALITY, FINANCE, HR, SETTINGS ---
  const createQualityInspection: ErpContextValue['createQualityInspection'] = (qi) => {
    const rec: QualityInspectionRecord = {
      ...qi,
      id: `QI-${Date.now()}`,
      inspectionNumber: `QC-${qi.stage.slice(0, 2).toUpperCase()}-2026-${String(914 + state.qualityInspections.length)}`,
    };
    setState((prev) => ({
      ...prev,
      qualityInspections: [rec, ...prev.qualityInspections],
      batches:
        qi.result === 'Failed'
          ? prev.batches.map((b) => (b.batchNumber === qi.batchNumber ? { ...b, qualityStatus: 'Rejected' } : b))
          : prev.batches,
    }));
    logActivity('Quality Control', `Recorded ${rec.inspectionNumber} (${rec.result})`, `Batch ${qi.batchNumber}`, qi.facilityId);
    toast.success(`Inspection ${rec.inspectionNumber} saved (${rec.result}).`);
  };

  const generateInvoiceFromOrder: ErpContextValue['generateInvoiceFromOrder'] = (salesOrderId) => {
    const existing = state.invoices.find((i) => i.salesOrderId === salesOrderId);
    if (existing) {
      toast.info(`Invoice ${existing.invoiceNumber} already exists for this order.`);
      return { ok: true, invoice: existing, message: 'Existing invoice returned.' };
    }
    const so = state.salesOrders.find((o) => o.id === salesOrderId);
    if (!so) return { ok: false, message: 'Sales order not found.' };
    const cust = state.customers.find((c) => c.id === so.customerId);
    const fac = state.facilities.find((f) => f.id === so.facilityId);
    const isInterstate = Boolean(cust && fac && cust.stateCode !== fac.stateCode);

    const lines = so.lines.map((line) => {
      const prd = state.products.find((p) => p.id === line.productId);
      const taxable = Number((line.quantity * line.unitPrice * (1 - line.discountPct / 100)).toFixed(2));
      const gstAmt = Number(((taxable * line.gstRate) / 100).toFixed(2));
      const cgst = isInterstate ? 0 : Number((gstAmt / 2).toFixed(2));
      const sgst = isInterstate ? 0 : Number((gstAmt / 2).toFixed(2));
      const igst = isInterstate ? gstAmt : 0;
      return {
        productId: line.productId,
        hsnCode: prd?.hsnCode ?? '19059010',
        quantity: line.quantity,
        unitPrice: line.unitPrice,
        discountPct: line.discountPct,
        taxableAmount: taxable,
        gstRate: line.gstRate,
        cgst,
        sgst,
        igst,
        lineTotal: Number((taxable + cgst + sgst + igst).toFixed(2)),
      };
    });

    const taxableTotal = Number(lines.reduce((s, l) => s + l.taxableAmount, 0).toFixed(2));
    const cgstTotal = Number(lines.reduce((s, l) => s + l.cgst, 0).toFixed(2));
    const sgstTotal = Number(lines.reduce((s, l) => s + l.sgst, 0).toFixed(2));
    const igstTotal = Number(lines.reduce((s, l) => s + l.igst, 0).toFixed(2));
    const grandTotal = Number((taxableTotal + cgstTotal + sgstTotal + igstTotal).toFixed(2));

    const newInv: InvoiceRecord = {
      id: `INV-${Date.now()}`,
      invoiceNumber: `SB/26-27/${String(842 + state.invoices.length).padStart(4, '0')}`,
      salesOrderId: so.id,
      orderNumber: so.orderNumber,
      customerId: so.customerId,
      facilityId: so.facilityId,
      invoiceDate: DEMO_TODAY_ISO,
      dueDate: '2026-12-24',
      isInterstate,
      lines,
      taxableTotal,
      cgstTotal,
      sgstTotal,
      igstTotal,
      grandTotal,
      paidAmount: 0,
      status: 'Unpaid',
    };

    setState((prev) => ({
      ...prev,
      invoices: [newInv, ...prev.invoices],
      customers: prev.customers.map((c) =>
        c.id === so.customerId ? { ...c, currentReceivables: Number((c.currentReceivables + grandTotal).toFixed(2)) } : c
      ),
    }));
    logActivity('GST Invoicing', `Generated ${newInv.invoiceNumber}`, `Order ${so.orderNumber} — ₹${grandTotal.toFixed(2)}`, so.facilityId);
    toast.success(`GST Invoice ${newInv.invoiceNumber} generated.`);
    return { ok: true, invoice: newInv, message: 'Invoice generated.' };
  };

  const simulateIrnGeneration = (invoiceId: string) => {
    const fakeIrn = `DEMO-IRN-${Math.random().toString(16).slice(2, 14)}-${Date.now().toString(16)}`;
    const fakeEwb = `DEMO-EWB-${String(Math.floor(100000000000 + Math.random() * 899999999999))}`;
    setState((prev) => ({
      ...prev,
      invoices: prev.invoices.map((inv) =>
        inv.id === invoiceId ? { ...inv, irnSimulated: fakeIrn, eWayBillSimulated: fakeEwb } : inv
      ),
    }));
    logActivity('GST Portal (Simulated)', 'Generated Demo IRN & e-Way Bill', `Simulated IRN ${fakeIrn} (Portal Not Connected)`);
    toast.info('Demo Simulation: Mock IRN & e-Way Bill preview generated (GST portal not connected).');
  };

  const recordInvoicePayment: ErpContextValue['recordInvoicePayment'] = (input) => {
    const inv = state.invoices.find((i) => i.id === input.invoiceId);
    if (!inv) return { ok: false, message: 'Invoice not found.' };
    const outstanding = Number((inv.grandTotal - inv.paidAmount).toFixed(2));
    if (input.amount <= 0 || input.amount > outstanding + 0.01) {
      toast.error(`Payment amount must be between ₹1 and ₹${outstanding}.`);
      return { ok: false, message: 'Invalid payment amount.' };
    }
    const newPaid = Number((inv.paidAmount + input.amount).toFixed(2));
    const newStatus: InvoiceRecord['status'] = newPaid >= inv.grandTotal - 0.01 ? 'Paid' : 'Partially Paid';

    const payEntry: PaymentEntry = {
      id: `PAY-${Date.now()}`,
      receiptNumber: `RCPT-2026-${String(513 + state.payments.length)}`,
      invoiceId: inv.id,
      invoiceNumber: inv.invoiceNumber,
      customerId: inv.customerId,
      facilityId: inv.facilityId,
      date: DEMO_TODAY_ISO,
      amount: input.amount,
      mode: input.mode,
      referenceNo: input.referenceNo,
      recordedBy: currentUser?.name ?? 'Accountant',
    };

    setState((prev) => ({
      ...prev,
      payments: [payEntry, ...prev.payments],
      invoices: prev.invoices.map((i) => (i.id === inv.id ? { ...i, paidAmount: newPaid, status: newStatus } : i)),
      salesOrders: prev.salesOrders.map((so) =>
        so.id === inv.salesOrderId ? { ...so, paymentStatus: newStatus === 'Paid' ? 'Paid' : 'Partially Paid' } : so
      ),
      customers: prev.customers.map((c) =>
        c.id === inv.customerId ? { ...c, currentReceivables: Math.max(0, Number((c.currentReceivables - input.amount).toFixed(2))) } : c
      ),
    }));
    logActivity('Finance', `Recorded Payment ${payEntry.receiptNumber}`, `₹${input.amount} against ${inv.invoiceNumber}`, inv.facilityId);
    toast.success(`Payment ₹${input.amount} recorded (${newStatus}).`);
    return { ok: true, message: 'Payment recorded.' };
  };

  const addExpense: ErpContextValue['addExpense'] = (exp) => {
    const newExp: ExpenseEntry = {
      ...exp,
      id: `EXP-${Date.now()}`,
      expenseNumber: `EXP-2026-${String(214 + state.expenses.length)}`,
    };
    setState((prev) => ({ ...prev, expenses: [newExp, ...prev.expenses] }));
    logActivity('Finance', `Logged Expense ${newExp.expenseNumber}`, `${exp.category}: ₹${exp.amount}`, exp.facilityId);
    toast.success(`Expense ${newExp.expenseNumber} recorded.`);
  };

  const settleDriverCash = (settlementId: string, actualCashHanded: number) => {
    setState((prev) => ({
      ...prev,
      cashSettlements: prev.cashSettlements.map((s) => {
        if (s.id !== settlementId) return s;
        const diff = Number((actualCashHanded - s.expectedCash).toFixed(2));
        return {
          ...s,
          actualCashHanded,
          difference: diff,
          status: Math.abs(diff) < 0.01 ? 'Settled' : 'Variance Flagged',
          verifiedBy: currentUser?.name ?? 'Accountant',
        };
      }),
    }));
    toast.success('Driver cash handover reconciled.');
  };

  const addEmployee: ErpContextValue['addEmployee'] = (emp) => {
    const newEmp: EmployeeRecord = {
      ...emp,
      id: `EMP-${Date.now()}`,
      empCode: `SB-${101 + state.employees.length}`,
    };
    setState((prev) => ({ ...prev, employees: [newEmp, ...prev.employees] }));
    toast.success(`Employee ${newEmp.name} (${newEmp.empCode}) added.`);
  };

  const updateAttendance = (employeeId: string, status: AttendanceRecord['status']) => {
    setState((prev) => {
      const exists = prev.attendance.some((a) => a.employeeId === employeeId && a.date === DEMO_TODAY_ISO);
      if (exists) {
        return {
          ...prev,
          attendance: prev.attendance.map((a) =>
            a.employeeId === employeeId && a.date === DEMO_TODAY_ISO ? { ...a, status } : a
          ),
        };
      }
      const emp = prev.employees.find((e) => e.id === employeeId);
      return {
        ...prev,
        attendance: [
          {
            id: `ATT-${Date.now()}`,
            employeeId,
            date: DEMO_TODAY_ISO,
            shiftId: emp?.shiftId ?? 'SHF-A1',
            status,
            checkInTime: status === 'Present' || status === 'Late Arrival' ? '06:05' : undefined,
            source: 'Manual Register Entry',
          },
          ...prev.attendance,
        ],
      };
    });
    toast.success(`Attendance marked as ${status}.`);
  };

  const createLeaveRequest: ErpContextValue['createLeaveRequest'] = (leave) => {
    const newLeave: LeaveRequest = {
      ...leave,
      id: `LV-${Date.now()}`,
      status: 'Pending',
    };
    setState((prev) => ({ ...prev, leaves: [newLeave, ...prev.leaves] }));
    toast.success('Leave application submitted.');
  };

  const updateLeaveStatus = (leaveId: string, status: 'Approved' | 'Rejected') => {
    setState((prev) => ({
      ...prev,
      leaves: prev.leaves.map((l) =>
        l.id === leaveId ? { ...l, status, reviewedBy: currentUser?.name ?? 'HR / Admin' } : l
      ),
    }));
    toast.success(`Leave request ${status.toLowerCase()}.`);
  };

  const saveShift = (shift: ShiftDefinition) => {
    setState((prev) => {
      const exists = prev.shifts.some((s) => s.id === shift.id);
      return {
        ...prev,
        shifts: exists ? prev.shifts.map((s) => (s.id === shift.id ? shift : s)) : [...prev.shifts, shift],
      };
    });
    toast.success(`Shift ${shift.name} updated.`);
  };

  const updateFacility = (facility: Facility) => {
    setState((prev) => ({
      ...prev,
      facilities: prev.facilities.map((f) => (f.id === facility.id ? facility : f)),
    }));
    toast.success(`Facility ${facility.name} updated.`);
  };

  return (
    <ErpContext.Provider
      value={{
        state,
        currentUser,
        activeFacility,
        setActiveFacility,
        isDriverOfflineMode,
        setIsDriverOfflineMode,
        login,
        quickDemoLogin,
        logout,
        canAccess,
        canDo,
        canViewCostBom,
        resetDemoData,
        logActivity,
        executeDailyCutoff,
        createProductionPlan,
        generateWorkOrdersFromPlan,
        allocateWorkOrderMaterialsFefo,
        startWorkOrder,
        submitProductionReport,
        allocateFefoStock,
        attemptManualBatchPick,
        createStockMovement,
        createStockCount,
        approveStockCount,
        createProductRecall,
        updateRecallStatus,
        saveProduct,
        saveRawMaterial,
        saveBom,
        createPurchaseRequest,
        updatePrStatus,
        createPurchaseOrder,
        updatePoStatus,
        createGrn,
        submitIqc,
        createCustomer,
        createSalesOrder,
        updateSalesOrderStatus,
        createDispatchFromOrder,
        assignDriverToDispatch,
        markDriverArrived,
        submitDriverPod,
        syncDriverOfflineQueue,
        createQualityInspection,
        generateInvoiceFromOrder,
        simulateIrnGeneration,
        recordInvoicePayment,
        addExpense,
        settleDriverCash,
        addEmployee,
        updateAttendance,
        createLeaveRequest,
        updateLeaveStatus,
        saveShift,
        updateFacility,
      }}
    >
      {children}
    </ErpContext.Provider>
  );
};

export function useErp(): ErpContextValue {
  const ctx = useContext(ErpContext);
  if (!ctx) throw new Error('useErp must be used inside ErpProvider');
  return ctx;
}
