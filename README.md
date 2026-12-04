# SwarnaBake ERP — Multi-Facility Bakery Manufacturing ERP & Interactive Demo

An interactive, frontend-only ERP demonstration application for **SwarnaBake Foods Pvt. Ltd.**, a multi-facility commercial bakery manufacturer operating plants in **Bengaluru (Factory A — `FAC-A`)** and **Pune (Factory B — `FAC-B`)** across Cakes, Biscuits, Toast, and Other Bakery product lines.

> **Demo Disclosure:** This application is a client-side interactive prototype using seeded operational data persisted in browser `localStorage`. No external backend, live database, or external government/payment API is connected.

---

## Tech Stack

- **Framework:** React 19, TypeScript, Vite
- **Routing:** `react-router-dom`
- **Styling:** Tailwind CSS v4 (`Plus Jakarta Sans`, `DM Sans`, `IBM Plex Mono`)
- **Charts & Visualizations:** `recharts`
- **Notifications & Utilities:** `sonner`, `lucide-react`, `date-fns`

---

## Local Setup & Commands

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build production bundle
npm run build
```

---

## Demo User Accounts (Password: `demo123`)

All 12 roles can be launched via one-click role cards on `/login` or by typing their username/email and password `demo123`:

| Role | Name | Email | Facility Scope | Cost BOM Access |
| :--- | :--- | :--- | :--- | :--- |
| Business Owner / Super Admin | Rajeshwar Kulkarni | `owner@swarnabake.in` | All Facilities (`ALL`) | Yes |
| General Manager | Meenakshi Nair | `gm@swarnabake.in` | All Facilities (`ALL`) | Yes |
| Facility Manager (Bengaluru) | Vikram Shetty | `fac.blr@swarnabake.in` | Bengaluru (`FAC-A`) | Restricted |
| Production Manager (Bengaluru) | Arun Deshmukh | `prod.blr@swarnabake.in` | Bengaluru (`FAC-A`) | Restricted |
| Production Supervisor (Bengaluru) | Kavitha Rao | `sup.blr@swarnabake.in` | Bengaluru (`FAC-A`) | Restricted |
| Inventory Manager (Bengaluru) | Suresh Hegde | `inv.blr@swarnabake.in` | Bengaluru (`FAC-A`) | Restricted |
| Warehouse Staff (Pune) | Prakash Jadhav | `wh.pune@swarnabake.in` | Pune (`FAC-B`) | Restricted |
| Purchase Manager | Ananya Iyer | `purchase@swarnabake.in` | All Facilities (`ALL`) | Restricted |
| Sales Manager | Rohan Verma | `sales@swarnabake.in` | All Facilities (`ALL`) | Restricted |
| Accountant | Deepika Menon | `accounts@swarnabake.in` | All Facilities (`ALL`) | Yes |
| HR / Admin | Nandini Joshi | `hr@swarnabake.in` | All Facilities (`ALL`) | Restricted |
| Delivery Personnel (Driver) | Ramesh Gowda | `driver.ramesh@swarnabake.in` | Bengaluru (`FAC-A`) | Restricted |

---

## Architecture Overview

- `src/types/erp.ts`: Strongly typed interfaces covering Master Data, BOMs, Production Plans, Work Orders, Batches, FEFO Allocations, Procurement (PR/PO/GRN/IQC), Sales Orders, Dispatch & Driver PWA Offline Sync, Quality & Recalls, GST Invoices & Cash Reconciliation, HR & Attendance, and Audit Logs.
- `src/constants/permissions.ts`: Role-based module permissions, facility scoping flags, Cost BOM confidentiality guardrails, and dynamic sidebar navigation definitions.
- `src/data/seedCatalog.ts` & `src/data/seedOperations.ts`: Pre-populated dataset including 2 facilities, 12 RBAC users, 25 bakery SKUs, 16 raw/packaging materials, 6 BOMs, 10 suppliers, 40 customers, 52 employees, and full operational batch/order histories.
- `src/contexts/ErpContext.tsx`: Centralized `localStorage`-persisted state engine (`swarnabake_erp_demo_state_v1`) linking Sales Cut-Off, BOM Explosion, FEFO Inventory Deduction, Production FG Batch Creation, Recall Blocking, Offline Driver POD Sync, and GST Invoicing.
- `src/pages/*`: Modular views across Public Landing (`/`), Demo Login (`/login`), Role-Specific Dashboards (`/erp/dashboard`), Production, Inventory/FEFO, Procurement, Sales, Dispatch & Driver PWA, Quality/Recall/FSSAI Labels, Finance, HR, Reports, and Settings.

---

## 4 Interactive Demo Walkthroughs

1. **Daily Cut-Off to Production Dispatch:** Go to **Sales Orders**, trigger **Execute Daily Cut-Off (FAC-A)**, consolidate orders in **Production Planning**, generate and allocate raw materials via FEFO in **Work Orders**, submit finished output in **Production Reporting** to create a new FG batch, and assign dispatch.
2. **FEFO Allocation, Expiry Block & Product Recall:** Go to **FEFO Allocation**, inspect `CAKE-LOT-A1` (2d left), `CAKE-LOT-A2` (6d left), and `CAKE-LOT-EXP-01` (expired). Test the **Manual Override Expiry Block**, run automated FEFO allocation, then open **Product Recall** to trace and block contaminated flour batch `RM-FLR-2026-8812` across downstream cakes and customer dispatches.
3. **Offline Driver POD Sync:** Switch to **Delivery Personnel (`Ramesh Gowda`)** or open **Driver POD (Mobile PWA)**, toggle **Simulate Offline Mode**, capture delivery quantities, crate returns, cash collected, and customer signature into the local sync queue, then toggle **Back Online** and click **Sync Pending Queue**.
4. **Multi-Facility Executive Filtering:** Sign in as **Owner** or **General Manager**, switch the header facility filter between **All Facilities**, **Bengaluru (FAC-A)**, and **Pune (FAC-B)** to inspect live KPIs, Cost BOM margins, and plant charts.

---

## Simulated Integrations Disclosure

The following features operate as frontend-only demo simulations and require server-side services in production:

- **Authentication & Database Persistence:** Simulated with `localStorage` and static demo passwords (`demo123`).
- **GST Portal / IRN / e-Way Bill:** Client-side CGST/SGST/IGST math with mock IRN/EWB ID generation.
- **Offline Driver PWA Sync Queue:** Simulated local queue with idempotency keys rather than an actual Service Worker / IndexedDB background sync.
- **Biometric Attendance & GPS Fleet Tracking:** Seeded status placeholders rather than hardware terminal or live telematics feeds.
- **Thermal FSSAI Label Printing, Cloud File Uploads & Messaging:** Browser print/filename placeholders and `sonner` toast confirmations in place of hardware ZPL/Bluetooth printers, cloud object storage, or WhatsApp/SMS/SMTP gateways.
