import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { ProtectedModuleRoute } from './components/auth/ProtectedModuleRoute';
import { SeoHead } from './components/common/SeoHead';
import { ErpLayout } from './components/layout/ErpLayout';
import { ErpProvider } from './contexts/ErpContext';
import { DashboardRouter } from './pages/dashboard/DashboardRouter';
import { DispatchBoardPage } from './pages/dispatch/DispatchBoardPage';
import { DriverPwaPage } from './pages/dispatch/DriverPwaPage';
import { FinancePage } from './pages/finance/FinancePage';
import { HrManagementPage } from './pages/hr/HrManagementPage';
import { BatchManagementPage } from './pages/inventory/BatchManagementPage';
import { FefoAllocationPage } from './pages/inventory/FefoAllocationPage';
import { PhysicalStockCountPage } from './pages/inventory/PhysicalStockCountPage';
import { StockMovementsPage } from './pages/inventory/StockMovementsPage';
import { StockOverviewPage } from './pages/inventory/StockOverviewPage';
import { ProcurementPage } from './pages/procurement/ProcurementPage';
import { BomManagementPage } from './pages/production/BomManagementPage';
import { ProductionPlanningPage } from './pages/production/ProductionPlanningPage';
import { ProductionReportingPage } from './pages/production/ProductionReportingPage';
import { TraceabilityPage } from './pages/production/TraceabilityPage';
import { WorkOrdersPage } from './pages/production/WorkOrdersPage';
import { LandingPage } from './pages/public/LandingPage';
import { LoginPage } from './pages/public/LoginPage';
import { QualityControlPage } from './pages/quality/QualityControlPage';
import { ReportsPage } from './pages/reports/ReportsPage';
import { CustomersPage } from './pages/sales/CustomersPage';
import { SalesOrdersPage } from './pages/sales/SalesOrdersPage';
import { SettingsPage } from './pages/settings/SettingsPage';

export default function App() {
  return (
    <ErpProvider>
      <BrowserRouter>
        <SeoHead />
        <Toaster position="top-right" richColors duration={3500} />
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />

          <Route
            path="/erp"
            element={
              <ProtectedModuleRoute>
                <ErpLayout />
              </ProtectedModuleRoute>
            }
          >
            <Route index element={<Navigate to="/erp/dashboard" replace />} />
            <Route
              path="dashboard"
              element={
                <ProtectedModuleRoute module="dashboard">
                  <DashboardRouter />
                </ProtectedModuleRoute>
              }
            />

            {/* Sales & Customers */}
            <Route
              path="sales/customers"
              element={
                <ProtectedModuleRoute module="customers">
                  <CustomersPage />
                </ProtectedModuleRoute>
              }
            />
            <Route
              path="sales/orders"
              element={
                <ProtectedModuleRoute module="sales_orders">
                  <SalesOrdersPage />
                </ProtectedModuleRoute>
              }
            />
            <Route
              path="sales/invoices"
              element={
                <ProtectedModuleRoute module="invoices">
                  <FinancePage initialTab="invoices" />
                </ProtectedModuleRoute>
              }
            />
            <Route
              path="sales/payments"
              element={
                <ProtectedModuleRoute module="payments">
                  <FinancePage initialTab="payments" />
                </ProtectedModuleRoute>
              }
            />

            {/* Production */}
            <Route
              path="production/planning"
              element={
                <ProtectedModuleRoute module="production_planning">
                  <ProductionPlanningPage />
                </ProtectedModuleRoute>
              }
            />
            <Route
              path="production/work-orders"
              element={
                <ProtectedModuleRoute module="work_orders">
                  <WorkOrdersPage />
                </ProtectedModuleRoute>
              }
            />
            <Route
              path="production/reporting"
              element={
                <ProtectedModuleRoute module="production_reporting">
                  <ProductionReportingPage />
                </ProtectedModuleRoute>
              }
            />
            <Route
              path="production/bom"
              element={
                <ProtectedModuleRoute module="bom_management">
                  <BomManagementPage />
                </ProtectedModuleRoute>
              }
            />
            <Route
              path="production/traceability"
              element={
                <ProtectedModuleRoute module="production_traceability">
                  <TraceabilityPage />
                </ProtectedModuleRoute>
              }
            />

            {/* Inventory & Warehouse */}
            <Route
              path="inventory/stock"
              element={
                <ProtectedModuleRoute module="stock_overview">
                  <StockOverviewPage mode="ALL" />
                </ProtectedModuleRoute>
              }
            />
            <Route
              path="inventory/raw-materials"
              element={
                <ProtectedModuleRoute module="raw_materials">
                  <StockOverviewPage mode="RM" />
                </ProtectedModuleRoute>
              }
            />
            <Route
              path="inventory/finished-goods"
              element={
                <ProtectedModuleRoute module="finished_goods">
                  <StockOverviewPage mode="FG" />
                </ProtectedModuleRoute>
              }
            />
            <Route
              path="inventory/batches"
              element={
                <ProtectedModuleRoute module="batch_management">
                  <BatchManagementPage />
                </ProtectedModuleRoute>
              }
            />
            <Route
              path="inventory/fefo"
              element={
                <ProtectedModuleRoute module="fefo_allocation">
                  <FefoAllocationPage />
                </ProtectedModuleRoute>
              }
            />
            <Route
              path="inventory/transfers"
              element={
                <ProtectedModuleRoute module="stock_transfers">
                  <StockMovementsPage mode="TRANSFER" />
                </ProtectedModuleRoute>
              }
            />
            <Route
              path="inventory/adjustment"
              element={
                <ProtectedModuleRoute module="stock_adjustment">
                  <StockMovementsPage mode="ADJUSTMENT" />
                </ProtectedModuleRoute>
              }
            />
            <Route
              path="inventory/stock-count"
              element={
                <ProtectedModuleRoute module="physical_stock_count">
                  <PhysicalStockCountPage />
                </ProtectedModuleRoute>
              }
            />

            {/* Procurement */}
            <Route
              path="procurement/requests"
              element={
                <ProtectedModuleRoute module="purchase_requests">
                  <ProcurementPage initialTab="requests" />
                </ProtectedModuleRoute>
              }
            />
            <Route
              path="procurement/orders"
              element={
                <ProtectedModuleRoute module="purchase_orders">
                  <ProcurementPage initialTab="orders" />
                </ProtectedModuleRoute>
              }
            />
            <Route
              path="procurement/grn"
              element={
                <ProtectedModuleRoute module="grn">
                  <ProcurementPage initialTab="grn" />
                </ProtectedModuleRoute>
              }
            />
            <Route
              path="procurement/suppliers"
              element={
                <ProtectedModuleRoute module="supplier_management">
                  <ProcurementPage initialTab="suppliers" />
                </ProtectedModuleRoute>
              }
            />
            <Route
              path="procurement/iqc"
              element={
                <ProtectedModuleRoute module="iqc">
                  <ProcurementPage initialTab="iqc" />
                </ProtectedModuleRoute>
              }
            />

            {/* Dispatch & Delivery */}
            <Route
              path="dispatch/board"
              element={
                <ProtectedModuleRoute module="dispatch_board">
                  <DispatchBoardPage initialTab="board" />
                </ProtectedModuleRoute>
              }
            />
            <Route
              path="dispatch/routes"
              element={
                <ProtectedModuleRoute module="delivery_routes">
                  <DispatchBoardPage initialTab="routes" />
                </ProtectedModuleRoute>
              }
            />
            <Route
              path="dispatch/drivers"
              element={
                <ProtectedModuleRoute module="driver_management">
                  <DispatchBoardPage initialTab="drivers" />
                </ProtectedModuleRoute>
              }
            />
            <Route
              path="dispatch/driver-pwa"
              element={
                <ProtectedModuleRoute module="proof_of_delivery">
                  <DriverPwaPage />
                </ProtectedModuleRoute>
              }
            />
            <Route
              path="dispatch/crates"
              element={
                <ProtectedModuleRoute module="crate_management">
                  <DispatchBoardPage initialTab="crates" />
                </ProtectedModuleRoute>
              }
            />
            <Route
              path="dispatch/cash-settlement"
              element={
                <ProtectedModuleRoute module="cash_settlement">
                  <DispatchBoardPage initialTab="settlement" />
                </ProtectedModuleRoute>
              }
            />

            {/* Quality & Compliance */}
            <Route
              path="quality/inspections"
              element={
                <ProtectedModuleRoute module="quality_inspection">
                  <QualityControlPage initialTab="inspections" />
                </ProtectedModuleRoute>
              }
            />
            <Route
              path="quality/recall"
              element={
                <ProtectedModuleRoute module="product_recall">
                  <QualityControlPage initialTab="recall" />
                </ProtectedModuleRoute>
              }
            />
            <Route
              path="quality/labels"
              element={
                <ProtectedModuleRoute module="fssai_labels">
                  <QualityControlPage initialTab="labels" />
                </ProtectedModuleRoute>
              }
            />
            <Route
              path="quality/traceability"
              element={
                <ProtectedModuleRoute module="batch_traceability">
                  <TraceabilityPage />
                </ProtectedModuleRoute>
              }
            />

            {/* Finance */}
            <Route
              path="finance/dashboard"
              element={
                <ProtectedModuleRoute module="finance_dashboard">
                  <FinancePage initialTab="dashboard" />
                </ProtectedModuleRoute>
              }
            />
            <Route
              path="finance/gst-invoices"
              element={
                <ProtectedModuleRoute module="gst_invoices">
                  <FinancePage initialTab="invoices" />
                </ProtectedModuleRoute>
              }
            />
            <Route
              path="finance/expenses"
              element={
                <ProtectedModuleRoute module="expenses">
                  <FinancePage initialTab="expenses" />
                </ProtectedModuleRoute>
              }
            />
            <Route
              path="finance/reconciliation"
              element={
                <ProtectedModuleRoute module="cash_reconciliation">
                  <FinancePage initialTab="reconciliation" />
                </ProtectedModuleRoute>
              }
            />

            {/* HR & Administration */}
            <Route
              path="hr/employees"
              element={
                <ProtectedModuleRoute module="employee_management">
                  <HrManagementPage initialTab="employees" />
                </ProtectedModuleRoute>
              }
            />
            <Route
              path="hr/attendance"
              element={
                <ProtectedModuleRoute module="attendance">
                  <HrManagementPage initialTab="attendance" />
                </ProtectedModuleRoute>
              }
            />
            <Route
              path="hr/shifts"
              element={
                <ProtectedModuleRoute module="shift_management">
                  <HrManagementPage initialTab="shifts" />
                </ProtectedModuleRoute>
              }
            />
            <Route
              path="hr/leaves"
              element={
                <ProtectedModuleRoute module="leave_management">
                  <HrManagementPage initialTab="leaves" />
                </ProtectedModuleRoute>
              }
            />

            {/* Reports */}
            <Route
              path="reports"
              element={
                <ProtectedModuleRoute module="reports">
                  <ReportsPage />
                </ProtectedModuleRoute>
              }
            />

            {/* Settings */}
            <Route
              path="settings/masters"
              element={
                <ProtectedModuleRoute module="product_master">
                  <SettingsPage initialTab="masters" />
                </ProtectedModuleRoute>
              }
            />
            <Route
              path="settings/users"
              element={
                <ProtectedModuleRoute module="users_roles">
                  <SettingsPage initialTab="users" />
                </ProtectedModuleRoute>
              }
            />
            <Route
              path="settings/facilities"
              element={
                <ProtectedModuleRoute module="facilities">
                  <SettingsPage initialTab="facilities" />
                </ProtectedModuleRoute>
              }
            />
            <Route
              path="settings/system"
              element={
                <ProtectedModuleRoute module="system_settings">
                  <SettingsPage initialTab="system" />
                </ProtectedModuleRoute>
              }
            />
            <Route
              path="settings/audit-logs"
              element={
                <ProtectedModuleRoute module="activity_logs">
                  <SettingsPage initialTab="audit-logs" />
                </ProtectedModuleRoute>
              }
            />

            <Route path="*" element={<Navigate to="/erp/dashboard" replace />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ErpProvider>
  );
}
