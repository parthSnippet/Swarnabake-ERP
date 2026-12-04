export type RoleId =
  | 'OWNER'
  | 'GENERAL_MANAGER'
  | 'FACILITY_MANAGER'
  | 'PRODUCTION_MANAGER'
  | 'PRODUCTION_SUPERVISOR'
  | 'INVENTORY_MANAGER'
  | 'WAREHOUSE_STAFF'
  | 'PURCHASE_MANAGER'
  | 'SALES_MANAGER'
  | 'ACCOUNTANT'
  | 'HR_ADMIN'
  | 'DELIVERY_PERSONNEL';

export type ModuleKey =
  | 'dashboard'
  | 'customers'
  | 'sales_orders'
  | 'invoices'
  | 'payments'
  | 'production_planning'
  | 'work_orders'
  | 'production_reporting'
  | 'bom_management'
  | 'production_traceability'
  | 'stock_overview'
  | 'raw_materials'
  | 'finished_goods'
  | 'batch_management'
  | 'fefo_allocation'
  | 'stock_transfers'
  | 'stock_adjustment'
  | 'physical_stock_count'
  | 'purchase_requests'
  | 'purchase_orders'
  | 'grn'
  | 'supplier_management'
  | 'iqc'
  | 'dispatch_board'
  | 'delivery_routes'
  | 'driver_management'
  | 'proof_of_delivery'
  | 'crate_management'
  | 'cash_settlement'
  | 'quality_inspection'
  | 'product_recall'
  | 'fssai_labels'
  | 'batch_traceability'
  | 'finance_dashboard'
  | 'gst_invoices'
  | 'expenses'
  | 'cash_reconciliation'
  | 'employee_management'
  | 'attendance'
  | 'shift_management'
  | 'leave_management'
  | 'reports'
  | 'users_roles'
  | 'facilities'
  | 'product_master'
  | 'system_settings'
  | 'activity_logs';

export type ActionPermission = 'view' | 'create' | 'edit' | 'approve' | 'delete' | 'cost_bom';

export type FacilityScope = 'ALL' | 'FAC-A' | 'FAC-B';

export interface Facility {
  id: 'FAC-A' | 'FAC-B';
  code: string;
  name: string;
  city: string;
  state: string;
  stateCode: string;
  address: string;
  gstin: string;
  fssaiLicense: string;
  dailyCutoffTime: string;
  ovenCapacityKgPerShift: number;
  lines: string[];
  active: boolean;
}

export interface DemoUser {
  id: string;
  username: string;
  email: string;
  passwordDemo: string;
  name: string;
  role: RoleId;
  roleTitle: string;
  facilityScope: FacilityScope;
  assignedRoutes?: string[];
  department: string;
  phone: string;
}

export type ProductCategory = 'Cakes' | 'Biscuits' | 'Toast' | 'Other Bakery';

export type ItemType = 'FG' | 'RM' | 'PM';

export interface ProductMasterItem {
  id: string;
  sku: string;
  name: string;
  category: ProductCategory;
  itemType: 'FG';
  uom: 'Packs' | 'Boxes' | 'Kg' | 'Loaves' | 'Units';
  weightGrams: number;
  sellingPrice: number;
  costPrice: number;
  shelfLifeDays: number;
  storageConditions: 'Ambient' | 'Chilled (2-6°C)' | 'Dry Cool (<22°C)';
  gstRate: 0 | 5 | 12 | 18;
  hsnCode: string;
  fssaiCategory: string;
  fssaiLicense: string;
  allergens: string[];
  ingredientsSummary: string;
  isVeg: boolean;
  isFefoManaged: boolean;
  active: boolean;
}

export interface RawMaterialItem {
  id: string;
  code: string;
  name: string;
  category: 'Flour & Grains' | 'Sweeteners' | 'Dairy & Fats' | 'Cocoa & Flavors' | 'Yeast & Improvers' | 'Packaging';
  uom: 'Kg' | 'Litre' | 'Rolls' | 'Cartons' | 'Units';
  unitCost: number;
  minStock: number;
  reorderLevel: number;
  shelfLifeDays: number;
  storageConditions: 'Dry Cool (<22°C)' | 'Chilled (2-6°C)' | 'Ambient';
  defaultSupplierId: string;
  hsnCode: string;
  gstRate: 0 | 5 | 12 | 18;
  active: boolean;
}

export interface BOMIngredient {
  materialId: string;
  quantity: number;
  uom: string;
  standardLossPct: number;
  step: 'Mixing' | 'Proofing' | 'Portioning' | 'Baking' | 'Decoration' | 'Packaging';
}

export interface BOMDefinition {
  id: string;
  bomCode: string;
  productId: string;
  version: string;
  standardOutputQty: number;
  standardYieldPct: number;
  routingSteps: string[];
  ingredients: BOMIngredient[];
  effectiveDate: string;
  active: boolean;
}

export type WorkOrderStatus =
  | 'Draft'
  | 'Pending Approval'
  | 'Approved'
  | 'Material Allocation'
  | 'Ready for Production'
  | 'In Progress'
  | 'Completed'
  | 'On Hold'
  | 'Cancelled';

export interface ProductionPlan {
  id: string;
  planNumber: string;
  facilityId: 'FAC-A' | 'FAC-B';
  productionDate: string;
  shift: 'Morning' | 'Evening' | 'Night';
  line: string;
  supervisorId: string;
  priority: 'Normal' | 'High' | 'Urgent';
  items: {
    productId: string;
    bomId: string;
    targetQty: number;
    linkedOrderIds: string[];
  }[];
  status: 'Draft' | 'Confirmed' | 'Released';
  createdAt: string;
}

export interface WorkOrderMaterialAllocation {
  materialId: string;
  requiredQty: number;
  allocatedQty: number;
  batchAllocations: {
    batchId: string;
    batchNumber: string;
    qty: number;
    expiryDate: string;
  }[];
}

export interface WorkOrder {
  id: string;
  woNumber: string;
  planId: string;
  facilityId: 'FAC-A' | 'FAC-B';
  productId: string;
  bomId: string;
  line: string;
  shift: 'Morning' | 'Evening' | 'Night';
  plannedQty: number;
  actualQty: number;
  rejectedQty: number;
  wastageQty: number;
  downtimeMinutes: number;
  supervisorId: string;
  batchNumber: string;
  startTime: string;
  expectedCompletion: string;
  completedAt?: string;
  status: WorkOrderStatus;
  materialAllocations: WorkOrderMaterialAllocation[];
  linkedOrderIds: string[];
  remarks?: string;
}

export interface ProductionReportEntry {
  id: string;
  workOrderId: string;
  woNumber: string;
  facilityId: 'FAC-A' | 'FAC-B';
  line: string;
  shift: 'Morning' | 'Evening' | 'Night';
  producedQty: number;
  rejectedQty: number;
  wastageQty: number;
  downtimeMinutes: number;
  startTime: string;
  endTime: string;
  reportedBy: string;
  reportedAt: string;
  remarks: string;
}

export type WarehouseZone = 'RM' | 'PM' | 'WIP' | 'FG' | 'REJ' | 'TRANSIT';

export type BatchQualityStatus = 'Passed' | 'Pending IQC' | 'Hold' | 'Rejected' | 'Blocked (Recall)';

export interface InventoryBatch {
  id: string;
  batchNumber: string;
  itemId: string;
  itemKind: 'RM' | 'FG';
  facilityId: 'FAC-A' | 'FAC-B';
  warehouse: WarehouseZone;
  manufacturingDate: string;
  expiryDate: string;
  receivedDate: string;
  initialQty: number;
  availableQty: number;
  reservedQty: number;
  damagedQty: number;
  supplierId?: string;
  grnRef?: string;
  workOrderRef?: string;
  sourceMaterialBatchIds?: string[];
  qualityStatus: BatchQualityStatus;
  unitCost: number;
}

export interface StockMovement {
  id: string;
  timestamp: string;
  facilityId: 'FAC-A' | 'FAC-B';
  targetFacilityId?: 'FAC-A' | 'FAC-B';
  itemId: string;
  itemKind: 'RM' | 'FG';
  batchId?: string;
  batchNumber?: string;
  fromWarehouse?: WarehouseZone;
  toWarehouse?: WarehouseZone;
  qtyIn: number;
  qtyOut: number;
  movementType:
    | 'Stock Receipt (GRN)'
    | 'Production Consumption'
    | 'Finished Goods Receipt'
    | 'Stock Transfer'
    | 'Stock Adjustment'
    | 'Damaged / Scrap'
    | 'FEFO Dispatch';
  referenceDoc: string;
  performedBy: string;
  reason?: string;
}

export interface FEFOAllocationRecord {
  id: string;
  timestamp: string;
  facilityId: 'FAC-A' | 'FAC-B';
  referenceType: 'Sales Order' | 'Work Order' | 'Delivery Note';
  referenceNo: string;
  itemId: string;
  itemKind: 'RM' | 'FG';
  requestedQty: number;
  allocatedBatches: {
    batchId: string;
    batchNumber: string;
    expiryDate: string;
    qty: number;
  }[];
  allocatedBy: string;
}

export interface StockCountSession {
  id: string;
  sessionNumber: string;
  facilityId: 'FAC-A' | 'FAC-B';
  warehouse: WarehouseZone;
  countDate: string;
  countedBy: string;
  status: 'Draft' | 'Submitted' | 'Approved';
  lines: {
    itemId: string;
    itemKind: 'RM' | 'FG';
    systemQty: number;
    physicalQty: number;
    variance: number;
    reason: string;
  }[];
}

export interface Supplier {
  id: string;
  code: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  gstin: string;
  city: string;
  state: string;
  paymentTermsDays: number;
  rating: number;
  categories: string[];
  active: boolean;
}

export interface PurchaseRequest {
  id: string;
  requestNumber: string;
  facilityId: 'FAC-A' | 'FAC-B';
  requestedBy: string;
  materialId: string;
  quantity: number;
  requiredDate: string;
  priority: 'Normal' | 'High' | 'Urgent';
  reason: string;
  status: 'Pending' | 'Approved' | 'Converted to PO' | 'Rejected';
}

export type PurchaseOrderStatus =
  | 'Draft'
  | 'Pending Approval'
  | 'Approved'
  | 'Sent to Supplier'
  | 'Partially Received'
  | 'Fully Received'
  | 'Closed'
  | 'Cancelled';

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplierId: string;
  facilityId: 'FAC-A' | 'FAC-B';
  orderDate: string;
  expectedDelivery: string;
  paymentTerms: string;
  lines: {
    materialId: string;
    quantity: number;
    receivedQty: number;
    unitPrice: number;
    gstRate: number;
  }[];
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  status: PurchaseOrderStatus;
  linkedPrId?: string;
}

export interface GoodsReceiptNote {
  id: string;
  grnNumber: string;
  poId: string;
  poNumber: string;
  supplierId: string;
  facilityId: 'FAC-A' | 'FAC-B';
  receivedDate: string;
  materialId: string;
  receivedQty: number;
  damagedQty: number;
  rejectedQty: number;
  supplierBatchNumber: string;
  mfgDate: string;
  expiryDate: string;
  iqcStatus: 'Pending IQC' | 'Accepted' | 'Partially Accepted' | 'Rejected' | 'On Hold';
  receivedBy: string;
}

export interface IncomingQC {
  id: string;
  iqcNumber: string;
  grnId: string;
  grnNumber: string;
  materialId: string;
  supplierId: string;
  facilityId: 'FAC-A' | 'FAC-B';
  batchNumber: string;
  inspectionDate: string;
  inspectedQty: number;
  acceptedQty: number;
  rejectedQty: number;
  moisturePct: string;
  packagingIntact: boolean;
  coaVerified: boolean;
  result: 'Accepted' | 'Partially Accepted' | 'Rejected' | 'On Hold';
  inspectorName: string;
  remarks: string;
}

export interface Customer {
  id: string;
  code: string;
  name: string;
  category: 'Distributor' | 'Retail Chain' | 'Institutional Contractor' | 'Direct Outlet';
  contactPerson: string;
  phone: string;
  email: string;
  billingAddress: string;
  shippingAddress: string;
  city: string;
  state: string;
  stateCode: string;
  gstin: string;
  creditLimit: number;
  currentReceivables: number;
  paymentTermsDays: number;
  minRemainingShelfLifeDays: number;
  activeCrateBalance: number;
  routeName: string;
  active: boolean;
}

export type SalesOrderStatus =
  | 'Draft'
  | 'Confirmed'
  | 'Pending Production'
  | 'Ready for Dispatch'
  | 'Partially Dispatched'
  | 'Dispatched'
  | 'Delivered'
  | 'Cancelled';

export interface SalesOrderLine {
  productId: string;
  quantity: number;
  unitPrice: number;
  discountPct: number;
  gstRate: number;
}

export interface SalesOrder {
  id: string;
  orderNumber: string;
  customerId: string;
  facilityId: 'FAC-A' | 'FAC-B';
  orderDate: string;
  requiredDeliveryDate: string;
  lines: SalesOrderLine[];
  subtotal: number;
  gstTotal: number;
  grandTotal: number;
  paymentStatus: 'Unpaid' | 'Partially Paid' | 'Paid';
  orderStatus: SalesOrderStatus;
  creditHoldOverride?: boolean;
  reservedBatchRefs?: { productId: string; batchNumber: string; qty: number }[];
  notes?: string;
}

export type DispatchStatus =
  | 'Pending Dispatch'
  | 'Ready to Dispatch'
  | 'Dispatched'
  | 'In Transit'
  | 'Delivered'
  | 'Failed Delivery';

export interface DispatchRecord {
  id: string;
  dnNumber: string;
  salesOrderId: string;
  orderNumber: string;
  customerId: string;
  facilityId: 'FAC-A' | 'FAC-B';
  routeName: string;
  sequenceNo: number;
  driverId: string;
  driverName: string;
  vehicleNumber: string;
  dispatchDate: string;
  totalWeightKg: number;
  cratesIssued: number;
  cratesReturned: number;
  items: {
    productId: string;
    assignedQty: number;
    deliveredQty: number;
    rejectedQty: number;
    batchNumber: string;
  }[];
  expectedCashAmount: number;
  cashCollected: number;
  digitalCollected: number;
  deliveryStatus: DispatchStatus;
  arrivedAt?: string;
  completedAt?: string;
  customerAcknowledgement?: string;
  signatureDataUrl?: string;
  photoProofFilename?: string;
  failureReason?: string;
  remarks?: string;
}

export interface OfflineSyncQueueItem {
  id: string;
  idempotencyKey: string;
  dispatchId: string;
  dnNumber: string;
  queuedAt: string;
  payload: {
    deliveryStatus: DispatchStatus;
    deliveredItems: { productId: string; deliveredQty: number; rejectedQty: number }[];
    cashCollected: number;
    digitalCollected: number;
    cratesReturned: number;
    customerAcknowledgement: string;
    signatureDataUrl?: string;
    photoProofFilename?: string;
    failureReason?: string;
    remarks?: string;
  };
  syncState: 'Queued' | 'Syncing' | 'Synced' | 'Failed';
}

export interface CrateTransaction {
  id: string;
  date: string;
  facilityId: 'FAC-A' | 'FAC-B';
  customerId: string;
  dnNumber: string;
  cratesIssued: number;
  cratesReturned: number;
  damagedCrates: number;
  driverName: string;
}

export interface DriverCashSettlement {
  id: string;
  settlementNumber: string;
  facilityId: 'FAC-A' | 'FAC-B';
  driverId: string;
  driverName: string;
  date: string;
  expectedCash: number;
  actualCashHanded: number;
  digitalTotal: number;
  difference: number;
  status: 'Pending' | 'Settled' | 'Variance Flagged';
  verifiedBy?: string;
}

export interface QualityInspectionRecord {
  id: string;
  inspectionNumber: string;
  stage: 'Raw Materials' | 'In-Process Production' | 'Finished Goods' | 'Packaging' | 'Dispatch';
  itemId: string;
  itemKind: 'RM' | 'FG';
  batchNumber: string;
  facilityId: 'FAC-A' | 'FAC-B';
  inspectionDate: string;
  inspectorName: string;
  parametersSummary: string;
  result: 'Passed' | 'Conditional' | 'Failed';
  remarks: string;
  attachmentLabel?: string;
}

export interface ProductRecallRecord {
  id: string;
  recallNumber: string;
  createdAt: string;
  initiatedBy: string;
  targetBatchNumber: string;
  sourceMaterialBatch?: string;
  affectedBatchIds: string[];
  affectedCustomerIds: string[];
  affectedOrderNumbers: string[];
  reason: string;
  severity: 'Class I (Critical)' | 'Class II (Precautionary)';
  status: 'Active Recall' | 'Stock Quarantined' | 'Closed';
}

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  salesOrderId: string;
  orderNumber: string;
  customerId: string;
  facilityId: 'FAC-A' | 'FAC-B';
  invoiceDate: string;
  dueDate: string;
  isInterstate: boolean;
  lines: {
    productId: string;
    hsnCode: string;
    quantity: number;
    unitPrice: number;
    discountPct: number;
    taxableAmount: number;
    gstRate: number;
    cgst: number;
    sgst: number;
    igst: number;
    lineTotal: number;
  }[];
  taxableTotal: number;
  cgstTotal: number;
  sgstTotal: number;
  igstTotal: number;
  grandTotal: number;
  paidAmount: number;
  status: 'Unpaid' | 'Partially Paid' | 'Paid';
  irnSimulated?: string;
  eWayBillSimulated?: string;
}

export interface PaymentEntry {
  id: string;
  receiptNumber: string;
  invoiceId: string;
  invoiceNumber: string;
  customerId: string;
  facilityId: 'FAC-A' | 'FAC-B';
  date: string;
  amount: number;
  mode: 'Cash' | 'UPI' | 'NEFT/RTGS' | 'Cheque';
  referenceNo: string;
  recordedBy: string;
}

export interface ExpenseEntry {
  id: string;
  expenseNumber: string;
  facilityId: 'FAC-A' | 'FAC-B';
  date: string;
  category: 'Fuel & Diesel' | 'Oven Gas & Power' | 'Packaging Freight' | 'Plant Maintenance' | 'Cold Storage';
  vendorOrPayee: string;
  amount: number;
  paymentMode: 'Bank Transfer' | 'Cash' | 'UPI';
  approvedBy: string;
}

export interface EmployeeRecord {
  id: string;
  empCode: string;
  name: string;
  phone: string;
  email: string;
  designation: string;
  department: 'Production' | 'Warehouse' | 'Quality' | 'Dispatch' | 'Sales' | 'Finance' | 'HR & Admin';
  facilityId: 'FAC-A' | 'FAC-B';
  joiningDate: string;
  employmentStatus: 'Active' | 'Probation' | 'On Leave' | 'Inactive';
  shiftId: string;
  reportingManager: string;
}

export interface ShiftDefinition {
  id: string;
  name: 'Morning Shift' | 'Evening Shift' | 'Night Shift';
  startTime: string;
  endTime: string;
  facilityId: 'FAC-A' | 'FAC-B';
  supervisorName: string;
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  date: string;
  shiftId: string;
  status: 'Present' | 'Absent' | 'Half Day' | 'Leave' | 'Late Arrival';
  checkInTime?: string;
  source: 'Manual Register Entry' | 'Biometric Placeholder';
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  leaveType: 'Casual Leave' | 'Sick Leave' | 'Earned Leave';
  startDate: string;
  endDate: string;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  reviewedBy?: string;
}

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  roleTitle: string;
  facilityId: FacilityScope;
  module: string;
  action: string;
  details: string;
}
