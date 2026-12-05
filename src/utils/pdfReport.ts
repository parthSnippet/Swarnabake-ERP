import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { MODULE_CAPABILITIES } from '../data/moduleCapabilities';
import { SEED_USERS } from '../data/seedCatalog';

export function buildCapabilitiesPdfDoc(): jsPDF {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'pt',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Header Banner
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, pageWidth, 68, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text('SwarnaBake ERP — Complete Tab & Feature Capabilities Report', 36, 30);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225);
  doc.text(
    'Multi-Facility Bakery Manufacturing ERP (Bengaluru Factory A & Pune Factory B) · Interactive Demo Guide · Reference Date: 04-12-2026',
    36,
    49
  );

  // Executive Summary Strip
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('1. Tab-by-Tab Functional Guide (What Works in Each Module)', 36, 92);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    'Every sidebar module below operates interactively in the browser using localStorage state. Transactions flow end-to-end from Sales Cut-Off -> Production -> FEFO Inventory -> Driver POD -> GST Finance.',
    36,
    106
  );

  // Main Tab Capabilities Table
  autoTable(doc, {
    startY: 118,
    margin: { left: 36, right: 36, bottom: 38 },
    head: [['Section', 'Tab Name', 'Route', 'What It Is (Purpose)', 'What Works Interactively', 'Mode']],
    body: MODULE_CAPABILITIES.map((m) => [
      m.section,
      m.tabName,
      m.route,
      m.purpose,
      m.workingFeatures,
      m.statusTag,
    ]),
    styles: {
      font: 'helvetica',
      fontSize: 7.6,
      cellPadding: 4.5,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.5,
      valign: 'top',
    },
    headStyles: {
      fillColor: [31, 111, 235],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: 86, fontStyle: 'bold' },
      1: { cellWidth: 96, fontStyle: 'bold' },
      2: { cellWidth: 132, font: 'courier', fontSize: 6.8 },
      3: { cellWidth: 155 },
      4: { cellWidth: 215 },
      5: { cellWidth: 75 },
    },
    didParseCell: (hookData) => {
      if (hookData.section === 'body' && hookData.column.index === 5) {
        const val = String(hookData.cell.raw ?? '');
        if (val === 'Live Demo State') {
          hookData.cell.styles.textColor = [26, 127, 55];
          hookData.cell.styles.fontStyle = 'bold';
        } else if (val === 'Simulated Integration') {
          hookData.cell.styles.textColor = [179, 89, 0];
          hookData.cell.styles.fontStyle = 'bold';
        } else {
          hookData.cell.styles.textColor = [31, 111, 235];
          hookData.cell.styles.fontStyle = 'bold';
        }
      }
    },
  });

  // Page 2+: 4 End-to-End Walkthroughs & 12 Demo Roles
  doc.addPage();
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('2. Four Recommended End-to-End Walkthrough Scenarios', 36, 42);

  autoTable(doc, {
    startY: 52,
    margin: { left: 36, right: 36 },
    head: [['Scenario', 'Recommended Role', 'Tabs Involved', 'Step-by-Step What Happens']],
    body: [
      [
        '1. Daily Cut-Off to Production Dispatch',
        'Sales Manager -> Production Mgr -> Supervisor',
        'Sales Orders -> Production Planning -> Work Orders -> Production Reporting -> Dispatch Board',
        'Lock 5 Confirmed Factory A orders via Daily Cut-Off, consolidate into a Production Plan, explode BOM & issue RM via FEFO, complete Work Order to mint FG batch & mark orders Ready for Dispatch.',
      ],
      [
        '2. FEFO Allocation, Expiry Block & Product Recall',
        'Warehouse Staff / Quality Manager',
        'FEFO Allocation -> Batch Management -> Batch Traceability -> Product Recall',
        'Observe CAKE-LOT-A1 (2d left) auto-picked ahead of CAKE-LOT-A2 (6d left); attempt manual pick on expired CAKE-LOT-EXP-01 to trigger Expiry Block; recall RM-FLR-2026-8812 to block downstream cakes.',
      ],
      [
        '3. Offline Driver POD Sync & Ledger Settlement',
        'Delivery Personnel (Ramesh Gowda) -> Accountant',
        'Driver POD (Mobile PWA) -> Crate Management -> Cash Reconciliation',
        'Toggle Simulated Offline Mode, record delivered/rejected items, cash & crate returns into local sync queue, switch Back Online, and click Sync Pending Queue to update Crate & Cash Settlement ledgers.',
      ],
      [
        '4. Multi-Facility Executive Filtering & Cost BOM',
        'Business Owner / General Manager',
        'Dashboard -> BOM Management -> Financial Dashboard -> Reports',
        'Switch header plant selector between All Facilities, Factory A (BLR), and Factory B (PNQ) to recalculate KPIs & charts; inspect confidential Cost BOM pricing hidden from factory/warehouse roles.',
      ],
    ],
    styles: {
      font: 'helvetica',
      fontSize: 8,
      cellPadding: 5,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.5,
      valign: 'top',
    },
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    columnStyles: {
      0: { cellWidth: 145, fontStyle: 'bold' },
      1: { cellWidth: 130 },
      2: { cellWidth: 185 },
      3: { cellWidth: 300 },
    },
  });

  const afterWalkthroughY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 22;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text('3. Demo Role Accounts & Permissions Summary (Password: demo123)', 36, afterWalkthroughY);

  autoTable(doc, {
    startY: afterWalkthroughY + 10,
    margin: { left: 36, right: 36, bottom: 38 },
    head: [['Name', 'Role Title', 'Email / Login', 'Plant Scope', 'Department']],
    body: SEED_USERS.map((u) => [
      u.name,
      u.roleTitle,
      u.email,
      u.facilityScope,
      u.department,
    ]),
    styles: {
      font: 'helvetica',
      fontSize: 7.8,
      cellPadding: 4,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.5,
    },
    headStyles: {
      fillColor: [26, 127, 55],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
  });

  // Page numbers & disclaimer footer across all pages
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      'SwarnaBake Foods Pvt. Ltd. · Frontend Interactive ERP Prototype (localStorage persistence; external portals simulated)',
      36,
      pageHeight - 18
    );
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - 36, pageHeight - 18, { align: 'right' });
  }

  return doc;
}

export function downloadCapabilitiesPdf(): void {
  const doc = buildCapabilitiesPdfDoc();
  doc.save('SwarnaBake_ERP_Module_Capabilities_Report.pdf');
}
