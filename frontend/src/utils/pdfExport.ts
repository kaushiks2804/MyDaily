import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { ChecklistCellState, ChecklistDetail } from '../types';

export function exportChecklistToPdf(checklist: ChecklistDetail) {
  const isWide = checklist.columns.length > 10;
  const doc = new jsPDF({
    orientation: isWide ? 'landscape' : 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const stateMap = new Map<string, ChecklistCellState>();
  checklist.cells.forEach((c) => {
    const st: ChecklistCellState = c.state || (c.checked ? 'DONE' : 'EMPTY');
    if (st !== 'EMPTY') stateMap.set(`${c.rowId}:${c.columnId}`, st);
  });

  doc.setFillColor(222, 239, 224);
  doc.rect(0, 0, pageWidth, 24, 'F');

  doc.setTextColor(29, 39, 30);
  doc.setFontSize(15);
  doc.setFont('helvetica', 'bold');
  doc.text(checklist.title, 12, 11);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(79, 94, 80);
  const metaParts = [`Period: ${checklist.startDate} to ${checklist.endDate}`];
  if (checklist.category) metaParts.push(`Category: ${checklist.category}`);
  metaParts.push(
    `Done: ${checklist.checkedBoxes}/${checklist.totalBoxes} (${checklist.completionPercentage}%)`
  );
  if (checklist.failedBoxes > 0) metaParts.push(`Missed: ${checklist.failedBoxes}`);
  doc.text(metaParts.join('   |   '), 12, 18);

  if (checklist.description) {
    doc.setFontSize(8.5);
    doc.setTextColor(96, 112, 95);
    doc.text(checklist.description.slice(0, 180), 12, 29);
  }

  const head = [['Habit / Item', ...checklist.columns.map((c) => c.label), 'Done', '%']];

  const body = checklist.rows.map((row) => [
    row.label,
    ...checklist.columns.map((col) => {
      const st = stateMap.get(`${row.id}:${col.id}`) || 'EMPTY';
      return st === 'DONE' ? '✓' : st === 'FAILED' ? 'X' : '';
    }),
    `${row.checkedCount}/${row.totalCount}`,
    `${row.completionPercentage}%`,
  ]);

  const startY = checklist.description ? 34 : 29;
  const colFontSize = checklist.columns.length > 24 ? 6.5 : checklist.columns.length > 14 ? 7.5 : 8.5;

  autoTable(doc, {
    startY,
    head,
    body,
    theme: 'grid',
    margin: { left: 10, right: 10, bottom: 12 },
    styles: {
      fontSize: colFontSize,
      cellPadding: checklist.columns.length > 24 ? 1.4 : 2.2,
      halign: 'center',
      valign: 'middle',
      lineColor: [181, 194, 170],
      lineWidth: 0.2,
      textColor: [29, 39, 30],
    },
    headStyles: {
      fillColor: [69, 125, 82],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: colFontSize,
    },
    columnStyles: {
      0: {
        halign: 'left',
        fontStyle: 'bold',
        cellWidth: isWide ? 36 : 46,
      },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index > 0 && data.column.index <= checklist.columns.length) {
        if (data.cell.raw === '✓') {
          data.cell.styles.fillColor = [221, 240, 224];
          data.cell.styles.textColor = [47, 136, 86];
          data.cell.styles.fontStyle = 'bold';
        } else if (data.cell.raw === 'X') {
          data.cell.styles.fillColor = [252, 228, 225];
          data.cell.styles.textColor = [204, 72, 64];
          data.cell.styles.fontStyle = 'bold';
        }
      }
    },
    didDrawPage: (data) => {
      doc.setFontSize(7.5);
      doc.setTextColor(119, 135, 119);
      doc.text(
        `MyDaily Habit Tracker  •  Exported ${new Date().toLocaleDateString()}  •  Page ${data.pageNumber}`,
        12,
        doc.internal.pageSize.getHeight() - 6
      );
    },
  });

  const safeName =
    checklist.title
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'checklist';
  doc.save(`${safeName}.pdf`);
}
