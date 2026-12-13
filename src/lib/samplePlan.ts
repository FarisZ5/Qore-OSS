import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import QRCode from 'qrcode';

export async function downloadSamplePlan() {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const qr = await QRCode.toDataURL('https://www.youtube.com/results?search_query=bodyweight+squat+tutorial', { width: 180, margin: 1 });
  const dark: [number, number, number] = [15, 15, 15];
  const grey: [number, number, number] = [102, 102, 102];

  doc.setFillColor(...dark);
  doc.rect(0, 0, 210, 74, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(30);
  doc.text('QORE', 18, 24);
  doc.setFontSize(11);
  doc.text('STRENGTH FOUNDATION', 18, 43);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(205, 205, 205);
  doc.text('Fictional sample client plan', 18, 52);
  doc.text('Coach: Alex Carter  ·  Client: Maya Chen', 18, 62);

  doc.setTextColor(...dark);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text('PROGRAM OVERVIEW', 18, 91);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(...grey);
  const intro = 'A three-day strength plan for a fictional intermediate client with full-gym access. Review exercise selection, loads and progression for the individual client before delivery.';
  doc.text(doc.splitTextToSize(intro, 174), 18, 101);

  autoTable(doc, {
    startY: 119,
    head: [['DAY 1 · LOWER BODY', 'SETS', 'REPS', 'RPE']],
    body: [
      ['Back Squat', '4', '6–8', '7'],
      ['Romanian Deadlift', '3', '8–10', '7'],
      ['Reverse Lunge', '3', '10 / side', '8'],
      ['Standing Calf Raise', '3', '12–15', '8'],
    ],
    theme: 'grid',
    headStyles: { fillColor: dark, textColor: [255, 255, 255], fontSize: 9 },
    bodyStyles: { fontSize: 9, cellPadding: 4 },
    columnStyles: { 0: { cellWidth: 104 } },
    margin: { left: 18, right: 18 },
  });

  const finalY = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 170;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...dark);
  doc.text('COACHING NOTES', 18, finalY + 16);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...grey);
  doc.text(doc.splitTextToSize('Use a controlled tempo. Stop the set if technique changes or pain occurs. Progress only after the target repetitions are completed with the prescribed effort.', 132), 18, finalY + 25);
  doc.addImage(qr, 'PNG', 166, finalY + 12, 25, 25);
  doc.setFontSize(7);
  doc.text('Example tutorial QR', 166, finalY + 40);

  doc.setFillColor(244, 244, 244);
  doc.rect(0, 267, 210, 30, 'F');
  doc.setTextColor(...grey);
  doc.setFontSize(7.5);
  const disclaimer = 'SAMPLE ONLY — All names and details are fictional. Qore does not provide medical advice. Workout content must be reviewed by a qualified professional and adapted to the client before use.';
  doc.text(doc.splitTextToSize(disclaimer, 174), 18, 279);
  doc.save('qore-fictional-sample-client-plan.pdf');
}
