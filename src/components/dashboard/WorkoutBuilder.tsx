import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Plus, Trash2, Dumbbell, FileText, Loader2, ChevronDown, Check, Sparkles, Search, Upload, Image as ImageIcon, X } from 'lucide-react';
import { GOAL_OPTIONS } from '../../data/exercises';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import QRCode from 'qrcode';
import { usePlanUsage } from '../../hooks/usePlanUsage';
import { supabase } from '../../lib/supabaseClient';
import { useAuth } from '../../hooks/useAuth';
import ExercisePicker from './ExercisePicker';
import { trackEvent } from '../../lib/analytics';

export interface SupabaseExercise {
  id: string;
  name: string;
  body_part: string;
  equipment: string;
  image_url: string;
}

// ─── Profile Avatar Options / Muscle Groups ───────────────────────────────────

export const BUILDER_CATEGORIES = [
  { value: 'back', label: 'Back' },
  { value: 'biceps', label: 'Biceps' },
  { value: 'calves', label: 'Calves' },
  { value: 'cardio', label: 'Cardio' },
  { value: 'chest', label: 'Chest' },
  { value: 'forearms', label: 'Forearms' },
  { value: 'hamstrings', label: 'Hamstrings' },
  { value: 'hips', label: 'Hips' },
  { value: 'neck', label: 'Neck' },
  { value: 'quadriceps', label: 'Quadriceps' },
  { value: 'shoulders', label: 'Shoulders' },
  { value: 'thighs', label: 'Thighs' },
  { value: 'triceps', label: 'Triceps' },
  { value: 'upper arms', label: 'Upper Arms' },
  { value: 'waist', label: 'Waist' },
];

export function getExerciseVideoUrl(ex: SupabaseExercise): string {
  const searchQuery = encodeURIComponent(`${ex.name} exercise tutorial`);
  return `https://www.youtube.com/results?search_query=${searchQuery}`;
}

// ─── Types ───────────────────────────────────────────────────────────────────

interface Exercise {
  id: string;
  name: string;
  sets: number;
  reps: string;
  notes: string;
}

interface WorkoutSection {
  id: string;
  category: string;
  exercises: Exercise[];
}

// ─── Utility ─────────────────────────────────────────────────────────────────

function generateId(): string {
  return `id-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

function createEmptyExercise(): Exercise {
  return { id: generateId(), name: '', sets: 3, reps: '8-12', notes: '' };
}

function createEmptySection(): WorkoutSection {
  return { id: generateId(), category: '', exercises: [createEmptyExercise()] };
}

// ─── PDF Helpers ─────────────────────────────────────────────────────────────

export interface ImageDataResult {
  data: string;
  width: number;
  height: number;
}

/**
 * Load an image URL or Base64 Data URI.
 * Returns the base64 string and original dimensions.
 */
async function loadImageData(url: string): Promise<ImageDataResult | null> {
  if (!url) return null;
  if (url.startsWith('data:')) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        resolve({
          data: url,
          width: img.naturalWidth || 100,
          height: img.naturalHeight || 100,
        });
      };
      img.onerror = () => resolve(null);
      img.src = url;
    });
  }

  const isSameOriginOrSafeUrl = url.startsWith('/') || (typeof window !== 'undefined' && url.startsWith(window.location.origin));
  if (!isSameOriginOrSafeUrl) {
    // Avoid routing external third-party URLs through third-party image proxies.
    return null;
  }

  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    const blob = await response.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64data = reader.result as string;
        const img = new Image();
        img.onload = () => {
          resolve({
            data: base64data,
            width: img.naturalWidth,
            height: img.naturalHeight,
          });
        };
        img.onerror = () => {
          resolve(null);
        };
        img.src = base64data;
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch (err) {
    console.error('Failed to load image:', url, err);
    return null;
  }
}

/** Format a date as "Month Day, Year" */
function formatDate(date: Date): string {
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

// ─── PDF Color Palette ───────────────────────────────────────────────────────
const PDF = {
  black: [14, 14, 16] as [number, number, number],
  darkGray: [32, 32, 36] as [number, number, number],
  medGray: [110, 110, 118] as [number, number, number],
  lightGray: [160, 160, 168] as [number, number, number],
  bgGray: [248, 249, 251] as [number, number, number],
  cardBg: [244, 244, 246] as [number, number, number],
  white: [255, 255, 255] as [number, number, number],
  // Brand accents
  lime: [213, 246, 2] as [number, number, number], // #D5F602 Signature Qore Lime
  accent: [37, 99, 235] as [number, number, number], // Royal Blue
  amber: [245, 158, 11] as [number, number, number],
  emerald: [16, 185, 129] as [number, number, number],
  red: [239, 68, 68] as [number, number, number],
  divider: [228, 228, 232] as [number, number, number],
};

// ─── PDF Drawing Utilities ───────────────────────────────────────────────────

function drawPageBackground(doc: jsPDF, pageWidth: number, pageHeight: number) {
  doc.setFillColor(...PDF.white);
  doc.rect(0, 0, pageWidth, pageHeight, 'F');
}

function drawTopBand(doc: jsPDF, pageWidth: number) {
  doc.setFillColor(...PDF.black);
  doc.rect(0, 0, pageWidth, 20, 'F');
  
  // Signature QORE Lime Accent Line
  doc.setFillColor(...PDF.lime);
  doc.rect(0, 19.3, pageWidth, 0.7, 'F');
}

function drawHeaderLogos(
  doc: jsPDF,
  logoQore: ImageDataResult | null,
  customLogo: ImageDataResult | null,
  x: number,
  y: number,
  height: number,
  centered = false
) {
  if (customLogo) {
    const qoreH = height;
    const qoreW = logoQore ? (logoQore.width / logoQore.height) * qoreH : qoreH * 2.2;
    const customH = height;
    const customW = (customLogo.width / customLogo.height) * customH;
    const sepW = 6;
    const totalW = qoreW + sepW + customW;

    const startX = centered ? x - totalW / 2 : x;

    // 1. QORE logo
    if (logoQore) {
      doc.addImage(logoQore.data, 'PNG', startX, y, qoreW, qoreH, undefined, 'FAST');
    } else {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(height > 8 ? 20 : 10);
      doc.setTextColor(...PDF.white);
      doc.text('QORE', startX, y + qoreH * 0.8);
    }

    // 2. Elegant separator line
    doc.setDrawColor(80, 80, 80);
    doc.setLineWidth(0.4);
    const lineX = startX + qoreW + sepW / 2;
    doc.line(lineX, y + 1, lineX, y + height - 1);

    // 3. Custom Coach Logo
    try {
      doc.addImage(customLogo.data, 'PNG', startX + qoreW + sepW, y, customW, customH, undefined, 'FAST');
    } catch {
      // ignore
    }
  } else {
    // Single QORE logo
    if (logoQore) {
      const qoreH = height;
      const qoreW = (logoQore.width / logoQore.height) * qoreH;
      const startX = centered ? x - qoreW / 2 : x;
      doc.addImage(logoQore.data, 'PNG', startX, y, qoreW, qoreH, undefined, 'FAST');
    } else {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(height > 8 ? 28 : 10);
      doc.setTextColor(...PDF.white);
      if (centered) {
        doc.text('QORE', x, y + height * 0.8, { align: 'center' });
      } else {
        doc.text('QORE', x, y + height * 0.8);
      }
    }
  }
}

function drawFooter(
  doc: jsPDF,
  pageWidth: number,
  pageHeight: number,
  margin: number,
  coachName?: string
) {
  const footerY = pageHeight - 10;
  // Divider
  doc.setDrawColor(...PDF.divider);
  doc.setLineWidth(0.3);
  doc.line(margin, footerY - 4, pageWidth - margin, footerY - 4);
  // Text
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(...PDF.lightGray);
  const coachCredit = coachName?.trim() ? ` · Coach: ${coachName.trim()}` : '';
  doc.text(`Powered by QORE Fitness Architecture · qore.fit${coachCredit}`, margin, footerY);
  doc.text(`Page ${doc.getNumberOfPages()}`, pageWidth - margin, footerY, { align: 'right' });
}

function drawSectionDivider(doc: jsPDF, y: number, margin: number, pageWidth: number): number {
  doc.setDrawColor(...PDF.divider);
  doc.setLineWidth(0.3);
  doc.line(margin, y, pageWidth - margin, y);
  return y + 6;
}

// ─── PDF Generation ──────────────────────────────────────────────────────────

interface ExercisePayload {
  exerciseData: SupabaseExercise;
  sets: number;
  reps: string;
  notes: string;
  blockIndex: number;
  blockCategory: string;
  indexInPlan: number;
}

async function generateWorkoutPDF(
  clientName: string,
  coachName: string,
  workoutGoal: string,
  sections: WorkoutSection[],
  supabaseExercises: SupabaseExercise[],
  customLogoDataUri?: string | null
): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 18;
  const contentWidth = pageWidth - margin * 2;

  // ── Collect valid exercises ────────────────────────────────────────────
  const exercises: ExercisePayload[] = [];
  let globalIdx = 0;
  sections.forEach((sec, sIdx) => {
    sec.exercises.forEach((ex) => {
      if (!ex.name) return; // name acts as Supabase ID here
      
      // Match by ID, or fallback to matching by Name (case-insensitive) in case AI generated a name
      const data = supabaseExercises.find(
        (e) => e.id === ex.name || e.name.toLowerCase() === ex.name.toLowerCase()
      );
      
      if (!data) return;
      globalIdx++;
      exercises.push({
        exerciseData: data,
        sets: ex.sets,
        reps: ex.reps,
        notes: ex.notes,
        blockIndex: sIdx + 1,
        blockCategory: sec.category
          ? BUILDER_CATEGORIES.find((c) => c.value === sec.category)?.label || sec.category
          : 'General',
        indexInPlan: globalIdx,
      });
    });
  });

  if (exercises.length === 0) return;

  const goalLabel = GOAL_OPTIONS.find((g) => g.value === workoutGoal)?.label || workoutGoal;

  // ── Pre-load all images, QR codes, and logos in parallel ──────────────
  const imagePromises = exercises.map((ex) =>
    ex.exerciseData.image_url ? loadImageData(ex.exerciseData.image_url) : Promise.resolve(null)
  );
  const qrPromises = exercises.map((ex) =>
    QRCode.toDataURL(getExerciseVideoUrl(ex.exerciseData), {
      width: 300,
      margin: 2,
      color: { dark: '#141416', light: '#ffffff' },
      errorCorrectionLevel: 'M',
    }).catch(() => null)
  );

  const [images, qrCodes, logoQore2, customLogoImg] = await Promise.all([
    Promise.all(imagePromises),
    Promise.all(qrPromises),
    loadImageData('/qore2.png'),
    customLogoDataUri ? loadImageData(customLogoDataUri) : Promise.resolve(null)
  ]);

  // Stats
  const totalExercises = exercises.length;
  const totalSetsCount = exercises.reduce((sum, ex) => sum + ex.sets, 0);
  const uniqueBlocks = new Set(exercises.map((e) => e.blockIndex)).size;

  // ════════════════════════════════════════════════════════════════════════
  // PAGE 1: COVER PAGE
  // ════════════════════════════════════════════════════════════════════════

  drawPageBackground(doc, pageWidth, pageHeight);

  // Full-width dark hero band at the top
  doc.setFillColor(...PDF.black);
  doc.rect(0, 0, pageWidth, 92, 'F');

  // Top Neon Lime Accent Bar
  doc.setFillColor(...PDF.lime);
  doc.rect(0, 0, pageWidth, 2.5, 'F');

  // Dual Logo Lockup (QORE + Personal Coach Logo)
  const heroLogoH = 14;
  drawHeaderLogos(doc, logoQore2, customLogoImg, pageWidth / 2, 22, heroLogoH, true);

  // Subtitle
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...PDF.lime);
  doc.text('ELITE WORKOUT ARCHITECTURE', pageWidth / 2, 45, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...PDF.lightGray);
  doc.text('PRECISION TRAINING & PROGRAMMING PROTOCOL', pageWidth / 2, 51, { align: 'center' });

  // Neon Lime subtle separator
  doc.setFillColor(...PDF.lime);
  doc.roundedRect(pageWidth / 2 - 20, 58, 40, 1, 0.5, 0.5, 'F');

  // Date on cover
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(140, 140, 140);
  doc.text(`ISSUED: ${formatDate(new Date()).toUpperCase()}`, pageWidth / 2, 68, { align: 'center' });

  // ── Client Info Card (below hero band) ─────────────────────────────────
  let y = 106;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...PDF.medGray);
  doc.text('PREPARED FOR CLIENT', margin, y);
  y += 7;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(24);
  doc.setTextColor(...PDF.black);
  doc.text(clientName, margin, y);
  y += 12;

  // Info grid: Goal / Coach / Date
  doc.setFillColor(...PDF.cardBg);
  doc.roundedRect(margin, y, contentWidth, 24, 3, 3, 'F');

  // Subtle border
  doc.setDrawColor(...PDF.divider);
  doc.setLineWidth(0.3);
  doc.roundedRect(margin, y, contentWidth, 24, 3, 3, 'S');

  const gridColW = contentWidth / 3;
  const gridItems = [
    { label: 'PRIMARY GOAL', value: goalLabel },
    { label: 'HEAD COACH', value: coachName.trim() || 'Qore Certified Trainer' },
    { label: 'TRAINING BLOCKS', value: `${uniqueBlocks} Focused Block${uniqueBlocks > 1 ? 's' : ''}` },
  ];
  gridItems.forEach((item, i) => {
    const gx = margin + i * gridColW + 8;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(...PDF.medGray);
    doc.text(item.label, gx, y + 8);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...PDF.black);
    doc.text(item.value, gx, y + 16);
  });

  y += 34;

  // 3 Performance Stats Cards
  const statsItems = [
    { label: 'TOTAL EXERCISES', value: totalExercises.toString(), color: PDF.accent },
    { label: 'TOTAL VOLUME SETS', value: totalSetsCount.toString(), color: PDF.emerald },
    { label: 'MUSCLE GROUPS', value: uniqueBlocks.toString(), color: PDF.amber },
  ];
  const statCardW = (contentWidth - 8) / 3;
  const statCardH = 22;

  statsItems.forEach((stat, i) => {
    const sx = margin + i * (statCardW + 4);
    doc.setFillColor(...PDF.cardBg);
    doc.roundedRect(sx, y, statCardW, statCardH, 2.5, 2.5, 'F');

    // Left accent bar
    doc.setFillColor(...stat.color);
    doc.roundedRect(sx, y, 2.5, statCardH, 1, 1, 'F');

    // Subtle border
    doc.setDrawColor(...PDF.divider);
    doc.setLineWidth(0.2);
    doc.roundedRect(sx, y, statCardW, statCardH, 2.5, 2.5, 'S');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(...PDF.black);
    doc.text(stat.value, sx + 9, y + 12);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(...PDF.medGray);
    doc.text(stat.label, sx + 9, y + 18);
  });

  y += statCardH + 12;

  // Quick summary list of exercises on cover
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...PDF.black);
  doc.text('Protocol Exercise Sequence', margin, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...PDF.medGray);
  doc.text('Estimated workout load & volume distribution', margin, y + 4.5);
  y += 10;

  exercises.forEach((ex, i) => {
    if (y > pageHeight - 25) return; // safety
    
    // Light alternating zebra row
    if (i % 2 === 0) {
      doc.setFillColor(250, 250, 252);
      doc.roundedRect(margin, y - 4, contentWidth, 6.5, 1, 1, 'F');
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...PDF.accent);
    doc.text(`${String(i + 1).padStart(2, '0')}`, margin + 3, y);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...PDF.black);
    doc.text(ex.exerciseData.name, margin + 12, y);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...PDF.medGray);
    doc.text(ex.blockCategory, margin + 85, y);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...PDF.darkGray);
    doc.text(`${ex.sets} Sets × ${ex.reps}`, pageWidth - margin - 3, y, { align: 'right' });

    y += 7;
  });

  drawFooter(doc, pageWidth, pageHeight, margin, coachName);

  // ════════════════════════════════════════════════════════════════════════
  // PAGE 2: OVERVIEW TABLE
  // ════════════════════════════════════════════════════════════════════════

  doc.addPage();
  drawPageBackground(doc, pageWidth, pageHeight);
  drawTopBand(doc, pageWidth);

  y = 12;
  drawHeaderLogos(doc, logoQore2, customLogoImg, margin, y - 4, 6, false);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...PDF.white);
  doc.text(`${clientName} · ${goalLabel}`, pageWidth - margin, y, { align: 'right' });

  y += 18;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(...PDF.black);
  doc.text('Complete Workout Overview Matrix', margin, y);

  y += 4;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...PDF.medGray);
  doc.text('Full exercise sequence, movement parameters, and coach notes.', margin, y + 4);
  y += 12;

  // Summary Table
  const tableBody = exercises.map((ex, i) => [
    String(i + 1).padStart(2, '0'),
    ex.blockCategory,
    ex.exerciseData.name,
    ex.exerciseData.equipment || 'Standard',
    `${ex.sets}`,
    ex.reps,
    ex.notes || 'Standard tempo (2-0-2)',
  ]);

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['#', 'BLOCK', 'EXERCISE', 'EQUIPMENT', 'SETS', 'REPS', 'TRAINER NOTES']],
    body: tableBody,
    theme: 'grid',
    headStyles: {
      fillColor: PDF.black,
      textColor: PDF.white,
      fontStyle: 'bold',
      fontSize: 7.5,
      cellPadding: 4,
      halign: 'left',
    },
    bodyStyles: {
      fontSize: 8,
      cellPadding: 3.5,
      textColor: [40, 40, 40],
      lineColor: PDF.divider,
      lineWidth: 0.2,
    },
    alternateRowStyles: {
      fillColor: [249, 250, 251],
    },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center', fontStyle: 'bold', textColor: PDF.accent },
      1: { cellWidth: 22, fontStyle: 'bold' },
      4: { cellWidth: 12, halign: 'center', fontStyle: 'bold' },
      5: { cellWidth: 16, halign: 'center', fontStyle: 'bold' },
    },
  });

  drawFooter(doc, pageWidth, pageHeight, margin, coachName);

  // ════════════════════════════════════════════════════════════════════════
  // PAGES 3+: DETAILED EXERCISE BREAKDOWN
  // ════════════════════════════════════════════════════════════════════════

  for (let i = 0; i < exercises.length; i++) {
    const ex = exercises[i];
    const imgData = images[i];
    const qrData = qrCodes[i];

    doc.addPage();
    drawPageBackground(doc, pageWidth, pageHeight);
    drawTopBand(doc, pageWidth);

    y = 12;

    // Top Header with dual logos
    drawHeaderLogos(doc, logoQore2, customLogoImg, margin, y - 4, 6, false);

    // Exercise counter badge on top right
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...PDF.lime);
    doc.text(`EXERCISE ${i + 1} OF ${exercises.length}`, pageWidth - margin, y, { align: 'right' });

    y += 16;

    // Block Category Pill Badge
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    const badgeText = `BLOCK ${ex.blockIndex} · ${ex.blockCategory.toUpperCase()}`;
    const badgeWidth = doc.getTextWidth(badgeText) + 8;
    doc.setFillColor(...PDF.black);
    doc.roundedRect(margin, y - 4, badgeWidth, 6.5, 1.5, 1.5, 'F');
    
    // Tiny lime indicator in badge
    doc.setFillColor(...PDF.lime);
    doc.circle(margin + 4, y - 0.7, 1, 'F');
    
    doc.setTextColor(...PDF.white);
    doc.text(badgeText, margin + 7, y - 0.2);

    y += 9;

    // Exercise Title
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    doc.setTextColor(...PDF.black);
    const titleLines = doc.splitTextToSize(ex.exerciseData.name, contentWidth);
    doc.text(titleLines, margin, y);
    y += titleLines.length * 7.5 + 1;

    // Equipment & Body Part Subtitle
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...PDF.medGray);
    doc.text(`${ex.exerciseData.equipment} · Target: ${ex.exerciseData.body_part}`, margin, y);
    y += 7;

    y = drawSectionDivider(doc, y, margin, pageWidth);
    y += 2;

    // Image + QR Row
    const mediaY = y;
    const imgW = contentWidth * 0.58;
    const qrColW = contentWidth * 0.38;
    const qrColX = margin + imgW + contentWidth * 0.04;
    const imgH = 62;

    // Exercise Image card
    doc.setFillColor(...PDF.cardBg);
    doc.roundedRect(margin, mediaY, imgW, imgH, 3, 3, 'F');
    doc.setDrawColor(...PDF.divider);
    doc.setLineWidth(0.3);
    doc.roundedRect(margin, mediaY, imgW, imgH, 3, 3, 'S');

    if (imgData) {
      try {
        const boxW = imgW - 6;
        const boxH = imgH - 6;
        const scale = Math.min(boxW / imgData.width, boxH / imgData.height);
        const finalW = imgData.width * scale;
        const finalH = imgData.height * scale;
        const offsetX = margin + 3 + (boxW - finalW) / 2;
        const offsetY = mediaY + 3 + (boxH - finalH) / 2;
        doc.addImage(imgData.data, 'PNG', offsetX, offsetY, finalW, finalH, undefined, 'FAST');
      } catch {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(...PDF.lightGray);
        doc.text('Exercise preview unavailable', margin + imgW / 2, mediaY + imgH / 2, { align: 'center' });
      }
    } else {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...PDF.lightGray);
      doc.text('Exercise preview unavailable', margin + imgW / 2, mediaY + imgH / 2, { align: 'center' });
    }

    // QR Code Card
    doc.setFillColor(...PDF.cardBg);
    doc.roundedRect(qrColX, mediaY, qrColW, imgH, 3, 3, 'F');
    doc.setDrawColor(...PDF.divider);
    doc.setLineWidth(0.3);
    doc.roundedRect(qrColX, mediaY, qrColW, imgH, 3, 3, 'S');

    const qrSize = 34;
    const qrImgX = qrColX + (qrColW - qrSize) / 2;
    const qrImgY = mediaY + 4;

    if (qrData) {
      try {
        doc.addImage(qrData, 'PNG', qrImgX, qrImgY, qrSize, qrSize);
      } catch {
        // ignore
      }
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...PDF.black);
    doc.text('SCAN FOR VIDEO TUTORIAL', qrColX + qrColW / 2, qrImgY + qrSize + 7, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(...PDF.medGray);
    doc.text('Watch correct execution & form', qrColX + qrColW / 2, qrImgY + qrSize + 12, { align: 'center' });

    y = mediaY + imgH + 8;

    // 3 Performance Metrics Cards
    const metricH = 20;
    const metricW = (contentWidth - 6) / 3;
    const metrics = [
      { label: 'PRESCRIBED SETS', value: `${ex.sets} Sets`, color: PDF.accent },
      { label: 'TARGET REPS', value: `${ex.reps} Reps`, color: PDF.emerald },
      { label: 'REST & TEMPO', value: '60–90s Rest', color: PDF.amber },
    ];

    metrics.forEach((m, mi) => {
      const mx = margin + mi * (metricW + 3);
      doc.setFillColor(...PDF.cardBg);
      doc.roundedRect(mx, y, metricW, metricH, 2.5, 2.5, 'F');

      // Colored left accent
      doc.setFillColor(...m.color);
      doc.roundedRect(mx, y, 2.5, metricH, 1, 1, 'F');

      // Border
      doc.setDrawColor(...PDF.divider);
      doc.setLineWidth(0.2);
      doc.roundedRect(mx, y, metricW, metricH, 2.5, 2.5, 'S');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.5);
      doc.setTextColor(...PDF.medGray);
      doc.text(m.label, mx + 8, y + 6.5);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(...PDF.black);
      doc.text(m.value, mx + 8, y + 14.5);
    });

    y += metricH + 8;

    // Trainer Notes Card
    const noteText = ex.notes || 'Focus on controlled eccentric phase, full range of motion, and maintaining core engagement throughout the movement.';
    const noteLines = doc.splitTextToSize(noteText, contentWidth - 20);
    const noteH = 12 + noteLines.length * 4.5;

    doc.setFillColor(254, 252, 232); // Amber light
    doc.roundedRect(margin, y, contentWidth, noteH, 2.5, 2.5, 'F');

    doc.setFillColor(...PDF.amber);
    doc.roundedRect(margin, y, 2.5, noteH, 1, 1, 'F');

    doc.setDrawColor(254, 240, 138);
    doc.setLineWidth(0.3);
    doc.roundedRect(margin, y, contentWidth, noteH, 2.5, 2.5, 'S');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(180, 83, 9);
    doc.text('COACHING & EXECUTION GUIDANCE', margin + 8, y + 6);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(113, 63, 18);
    doc.text(noteLines, margin + 8, y + 12);

    drawFooter(doc, pageWidth, pageHeight, margin, coachName);
  }

  // ── Save ───────────────────────────────────────────────────────────────
  const safeClientName = clientName.replace(/[^a-zA-Z0-9 ]/g, '').replace(/\s+/g, '_');
  doc.save(`${safeClientName}_Workout_Qore.pdf`);
}

// ─── Sub-Components ──────────────────────────────────────────────────────────

interface ExerciseRowProps {
  key?: React.Key;
  exercise: Exercise;
  index: number;
  sectionId: string;
  category: string;
  supabaseExercises: SupabaseExercise[];
  onUpdate: (sectionId: string, exId: string, field: keyof Exercise, value: string | number) => void;
  onRemove: (sectionId: string, exId: string) => void;
  canRemove: boolean;
}

function ExerciseRow({
  exercise,
  index,
  sectionId,
  category,
  supabaseExercises,
  onUpdate,
  onRemove,
  canRemove,
}: ExerciseRowProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  
  // Handle AI generation edge-case where exercise.name might actually be the literal string name instead of UUID
  const exerciseData = exercise.name 
    ? supabaseExercises.find(e => e.id === exercise.name || e.name.toLowerCase() === exercise.name.toLowerCase()) 
    : null;

  // Filter exercises based on the section's category (using body_part loosely matching category)
  const availableExercises = category
    ? supabaseExercises.filter(ex => {
        const cat = category.toLowerCase();
        const bp = (ex.body_part || '').toLowerCase();
        
        // Substring / Exact match
        if (bp === cat || bp.includes(cat) || cat.includes(bp)) return true;
        
        // Custom fallback rules for overlapping body parts
        if (cat === 'upper arms') {
          return bp.includes('arm') || bp.includes('bicep') || bp.includes('tricep');
        }
        if (cat === 'thighs') {
          return bp.includes('quad') || bp.includes('hamstring') || bp.includes('leg') || bp.includes('thigh');
        }
        if (cat === 'calves') {
          return bp.includes('calf') || bp.includes('calves') || bp.includes('lower leg');
        }
        
        return false;
      })
    : supabaseExercises;

  return (
    <div className="bg-gray-50/50 dark:bg-[#111111]/80 backdrop-blur-xl border border-black/5 dark:border-white/5 rounded-2xl sm:rounded-3xl p-4 sm:p-6 mb-4 flex flex-col md:flex-row gap-4 sm:gap-6 shadow-sm relative transition-all hover:shadow-md hover:border-black/10 dark:hover:border-white/10 group">

      {/* Left side on desktop, top row layout on mobile */}
      <div className="flex items-center md:items-stretch gap-4 md:flex-col md:w-48 flex-shrink-0">
        {/* Video / Placeholder Thumbnail */}
        <div className="w-16 h-16 md:w-full md:h-48 rounded-xl sm:rounded-2xl overflow-hidden bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/5 relative flex-shrink-0 flex items-center justify-center text-[#6F6F6F] dark:text-gray-400">
          {exerciseData ? (
            exerciseData.image_url ? (
              <img
                src={exerciseData.image_url}
                alt={exerciseData.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-black/10 dark:bg-white/10 flex items-center justify-center">
                <Dumbbell size={24} className="opacity-30" />
              </div>
            )
          ) : (
            <div className="flex flex-col items-center justify-center gap-1">
              <Dumbbell size={20} className="opacity-40" />
              <span className="text-[10px] font-medium font-inter hidden md:inline">No selection</span>
            </div>
          )}
        </div>

        {/* Mobile-only header details */}
        <div className="flex-1 md:hidden flex flex-col gap-1 min-w-0">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-[#000000] dark:bg-white text-white dark:text-black flex items-center justify-center text-xs font-semibold shadow-sm shrink-0">
              {index + 1}
            </div>
            <h3 className="font-semibold text-gray-900 dark:text-white text-sm truncate">
              {exerciseData ? exerciseData.name : 'Select Exercise'}
            </h3>
          </div>
          {exerciseData && (
            <span className="text-[10px] text-gray-400 dark:text-gray-500 uppercase tracking-wider font-semibold font-inter truncate">
              {exerciseData.body_part} • {exerciseData.equipment}
            </span>
          )}
        </div>

        {/* Mobile-only Remove Button */}
        <button
          onClick={() => onRemove(sectionId, exercise.id)}
          disabled={!canRemove}
          className="md:hidden w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors disabled:opacity-30 disabled:cursor-not-allowed shrink-0"
          title="Remove exercise"
        >
          <Trash2 size={16} />
        </button>
      </div>

      {/* Content (Right side) */}
      <div className="flex-1 flex flex-col gap-4">

        {/* Desktop-only Header with Number and Remove Button */}
        <div className="hidden md:flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-[#000000] dark:bg-white text-white dark:text-black flex items-center justify-center text-sm font-semibold shadow-sm">
              {index + 1}
            </div>
            <h3 className="font-semibold text-gray-900 dark:text-white text-base">
              {exerciseData ? exerciseData.name : 'Select an Exercise'}
            </h3>
          </div>
          <button
            onClick={() => onRemove(sectionId, exercise.id)}
            disabled={!canRemove}
            className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            title="Remove exercise"
          >
            <Trash2 size={16} />
          </button>
        </div>

        {/* Fields */}
        <div className="flex flex-col gap-4 font-inter">
          {/* Exercise Select */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-[#6F6F6F] dark:text-gray-400 uppercase tracking-wider">
              Exercise
            </label>
            <div className="relative">
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="exercise-picker-trigger shadow-sm"
                id={`exercise-name-${exercise.id}`}
              >
                <div className="exercise-picker-trigger-content">
                  {exerciseData ? (
                    <>
                      <div className="exercise-picker-trigger-thumb">
                        {exerciseData.image_url ? (
                          <img src={exerciseData.image_url} alt={exerciseData.name} />
                        ) : (
                          <Dumbbell size={14} className="opacity-50" />
                        )}
                      </div>
                      <span className="exercise-picker-trigger-text">{exerciseData.name}</span>
                    </>
                  ) : (
                    <span className="exercise-picker-trigger-placeholder">Select exercise…</span>
                  )}
                </div>
                <Search size={14} className="text-gray-400" />
              </button>

              <ExercisePicker
                isOpen={pickerOpen}
                onClose={() => setPickerOpen(false)}
                onSelect={(val) => onUpdate(sectionId, exercise.id, 'name', val)}
                selectedExerciseId={exercise.name}
                availableExercises={availableExercises}
              />
            </div>
          </div>

          {/* Sets and Reps Row */}
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-[#6F6F6F] dark:text-gray-400 uppercase tracking-wider">
                Sets
              </label>
              <input
                type="number"
                min={1}
                max={20}
                value={exercise.sets}
                onChange={(e) => onUpdate(sectionId, exercise.id, 'sets', parseInt(e.target.value) || 1)}
                className="w-full h-11 px-4 bg-white dark:bg-[#0a0a0a] border border-black/10 dark:border-white/10 rounded-xl outline-none focus:border-black dark:focus:border-white focus:ring-2 focus:ring-black/5 dark:focus:ring-white/10 transition-all text-sm font-medium text-gray-900 dark:text-white shadow-sm"
                id={`exercise-sets-${exercise.id}`}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-[#6F6F6F] dark:text-gray-400 uppercase tracking-wider">
                Reps
              </label>
              <input
                type="text"
                value={exercise.reps}
                onChange={(e) => onUpdate(sectionId, exercise.id, 'reps', e.target.value)}
                placeholder="e.g. 8-12"
                className="w-full h-11 px-4 bg-white dark:bg-[#0a0a0a] border border-black/10 dark:border-white/10 rounded-xl outline-none focus:border-black dark:focus:border-white focus:ring-2 focus:ring-black/5 dark:focus:ring-white/10 transition-all text-sm font-medium text-gray-900 dark:text-white shadow-sm placeholder:text-gray-400 dark:placeholder:text-gray-600"
                id={`exercise-reps-${exercise.id}`}
              />
            </div>
          </div>

          {/* Notes */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-[#6F6F6F] dark:text-gray-400 uppercase tracking-wider">
              Trainer Notes
            </label>
            <input
              type="text"
              value={exercise.notes}
              onChange={(e) => onUpdate(sectionId, exercise.id, 'notes', e.target.value)}
              placeholder="Optional notes…"
              className="w-full h-11 px-4 bg-white dark:bg-[#0a0a0a] border border-black/10 dark:border-white/10 rounded-xl outline-none focus:border-black dark:focus:border-white focus:ring-2 focus:ring-black/5 dark:focus:ring-white/10 transition-all text-sm font-medium text-gray-900 dark:text-white shadow-sm placeholder:text-gray-400 dark:placeholder:text-gray-600"
              id={`exercise-notes-${exercise.id}`}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main WorkoutBuilder Component ───────────────────────────────────────────

export default function WorkoutBuilder() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  
  // Pre-fill from router state if navigating from clients page
  const [clientName, setClientName] = useState(location.state?.clientName || '');
  const [coachName, setCoachName] = useState('');

  React.useEffect(() => {
    if (user && !coachName) {
      setCoachName(user.user_metadata?.full_name || user.email?.split('@')[0] || '');
    }
  }, [user, coachName]);
  
  // Map our UI goals to the internal builder goals
  const initialGoal = location.state?.goal;
  const mapGoal = (g?: string) => {
    if (!g) return '';
    const lower = g.toLowerCase();
    if (lower.includes('bulk')) return 'hypertrophy';
    if (lower.includes('cut')) return 'fat-loss';
    if (lower.includes('maintain') || lower.includes('recomp')) return 'general';
    return '';
  };
  
  const [workoutGoal, setWorkoutGoal] = useState(mapGoal(initialGoal) || '');
  const [customLogo, setCustomLogo] = useState<string | null>(() => {
    try {
      return localStorage.getItem('qore_custom_coach_logo') || null;
    } catch {
      return null;
    }
  });

  const handleCustomLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      alert('Please upload an image smaller than 2MB.');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result as string;
      setCustomLogo(base64);
      try {
        localStorage.setItem('qore_custom_coach_logo', base64);
      } catch (err) {
        console.warn('Could not save custom logo:', err);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveCustomLogo = () => {
    setCustomLogo(null);
    try {
      localStorage.removeItem('qore_custom_coach_logo');
    } catch (err) {
      console.warn('Could not remove custom logo:', err);
    }
  };

  const [sections, setSections] = useState<WorkoutSection[]>(
    location.state?.sections || [createEmptySection()]
  );
  const [supabaseExercises, setSupabaseExercises] = useState<SupabaseExercise[]>([]);
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);

  React.useEffect(() => {
    const fetchAllExercises = async () => {
      const allData: SupabaseExercise[] = [];
      let from = 0;
      const step = 1000;
      while (true) {
        const { data, error } = await supabase
          .from('exercises')
          .select('id, name, body_part, equipment, image_url')
          .order('name', { ascending: true })
          .range(from, from + step - 1);
        if (error || !data) break;
        allData.push(...data);
        if (data.length < step) break;
        from += step;
      }
      setSupabaseExercises(allData);
    };
    fetchAllExercises();
  }, []);

  const { effectiveTier: subscriptionTier, hasPaidAccess: canExportPdf } = usePlanUsage();

  // ── Handlers ────────────────────────────────────────────────────────────

  const addSection = useCallback(() => {
    setSections((prev) => [...prev, createEmptySection()]);
  }, []);

  const removeSection = useCallback((id: string) => {
    setSections((prev) => prev.filter((sec) => sec.id !== id));
  }, []);

  const updateSectionCategory = useCallback((id: string, category: string) => {
    setSections((prev) =>
      prev.map((sec) => (sec.id === id ? { ...sec, category: category as any } : sec))
    );
  }, []);

  const addExerciseToSection = useCallback((sectionId: string) => {
    setSections((prev) =>
      prev.map((sec) =>
        sec.id === sectionId ? { ...sec, exercises: [...sec.exercises, createEmptyExercise()] } : sec
      )
    );
  }, []);

  const removeExerciseFromSection = useCallback((sectionId: string, exId: string) => {
    setSections((prev) =>
      prev.map((sec) =>
        sec.id === sectionId
          ? { ...sec, exercises: sec.exercises.filter((ex) => ex.id !== exId) }
          : sec
      )
    );
  }, []);

  const updateExercise = useCallback(
    (sectionId: string, exId: string, field: keyof Exercise, value: string | number) => {
      setSections((prev) =>
        prev.map((sec) =>
          sec.id === sectionId
            ? {
              ...sec,
              exercises: sec.exercises.map((ex) =>
                ex.id === exId ? { ...ex, [field]: value } : ex
              ),
            }
            : sec
        )
      );
    },
    []
  );

  const handleExport = useCallback(async () => {
    if (!canExportPdf) {
      alert('A current paid plan or trial is required to export workout PDFs.');
      navigate('/dashboard/subscription');
      return;
    }

    // Validate
    if (!clientName.trim()) {
      alert('Please enter a client name.');
      return;
    }
    if (!workoutGoal) {
      alert('Please select a workout goal.');
      return;
    }

    const allExercises = sections.flatMap(sec => sec.exercises);
    const validExercises = allExercises.filter((ex) => ex.name);

    if (validExercises.length === 0) {
      alert('Please add at least one exercise.');
      return;
    }

    setIsExporting(true);
    trackEvent('pdf_export_started', { tier: subscriptionTier });
    setExportSuccess(false);

    try {
      await generateWorkoutPDF(clientName, coachName, workoutGoal, sections, supabaseExercises, customLogo);
      trackEvent('pdf_export_completed', { tier: subscriptionTier });

      // ── Save plan record to Supabase for dashboard stats ──
      if (user?.id) {
        const validExercises = sections.flatMap(sec =>
          sec.exercises
            .filter(ex => ex.name)
            .map(ex => ({
              name: ex.name,
              sets: ex.sets,
              reps: ex.reps,
              category: sec.category || 'uncategorized',
            }))
        );
        const totalSetsCount = validExercises.reduce((sum, ex) => sum + ex.sets, 0);

        // Compute a simple quality score (0-100) based on plan completeness
        let score = 0;
        if (clientName.trim()) score += 15;
        if (coachName.trim()) score += 10;
        if (workoutGoal) score += 15;
        const uniqueCategories = new Set(sections.map(s => s.category).filter(Boolean));
        score += Math.min(uniqueCategories.size * 10, 20); // up to 20 for variety
        score += Math.min(validExercises.length * 5, 25);  // up to 25 for exercise count
        const hasNotes = sections.some(s => s.exercises.some(e => e.notes.trim()));
        if (hasNotes) score += 10;
        if (totalSetsCount >= 10) score += 5;
        score = Math.min(score, 100);

        supabase
          .from('workout_plans')
          .insert({
            coach_id: user.id,
            client_name: clientName.trim(),
            coach_name: coachName.trim(),
            goal: workoutGoal,
            exercises: validExercises,
            total_exercises: validExercises.length,
            total_sets: totalSetsCount,
            score,
          })
          .then(({ error }) => {
            if (error) console.error('Failed to save plan record:', error);
          });
      }

      setExportSuccess(true);
      // Auto-dismiss success toast after 4 seconds
      setTimeout(() => setExportSuccess(false), 4000);
    } catch (error) {
      console.error('PDF generation failed:', error);
      alert('PDF generation failed. Please try again.');
    } finally {
      setIsExporting(false);
    }
  }, [clientName, coachName, workoutGoal, sections, canExportPdf, navigate, user, supabaseExercises, customLogo, subscriptionTier]);

  // ── Computed ────────────────────────────────────────────────────────────

  const allExercises = sections.flatMap((sec) => sec.exercises);
  const filledExercises = allExercises.filter((ex) => ex.name).length;
  const totalSets = allExercises.reduce((sum, ex) => sum + (ex.name ? ex.sets : 0), 0);

  // ── Render ──────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-8 pb-12 animate-fade-rise">
      {/* Page Title */}
      <div className="mb-2">
        <h1 className="font-instrument text-4xl text-[#000000] dark:text-white tracking-tight mb-2">Workout Builder</h1>
        <p className="font-inter text-[#6F6F6F] dark:text-gray-400 text-sm max-w-2xl">
          Design custom workout plans, generate branded PDFs, and create scannable QR codes for your clients.
        </p>
      </div>

      {/* ── Client Details Card ─────────────────────────────────────────── */}
      <section className="bg-white dark:bg-[#0a0a0a] border border-black/10 dark:border-white/10 rounded-2xl sm:rounded-3xl p-4 sm:p-8 shadow-sm transition-all hover:shadow-md" id="client-details-section">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-gray-50 dark:bg-[#111111] border border-black/5 dark:border-white/5 flex items-center justify-center text-[#000000] dark:text-white">
            <FileText size={18} />
          </div>
          <div>
            <h2 className="font-inter font-semibold text-gray-900 dark:text-white text-lg">Client Details</h2>
            <p className="font-inter text-xs text-[#6F6F6F] dark:text-gray-400">Enter the client info for this workout plan</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 font-inter">
          <div className="flex flex-col gap-2">
            <label htmlFor="client-name" className="text-xs font-semibold text-[#6F6F6F] dark:text-gray-400 uppercase tracking-wider">
              Client Name
            </label>
            <input
              id="client-name"
              type="text"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="e.g. Ahmed Al-Mansour"
              className="w-full h-12 px-4 bg-gray-50/50 dark:bg-[#111111] border border-black/10 dark:border-white/10 rounded-xl outline-none focus:border-black dark:focus:border-white focus:ring-2 focus:ring-black/5 dark:focus:ring-white/10 transition-all text-sm font-medium text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-600"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="coach-name" className="text-xs font-semibold text-[#6F6F6F] dark:text-gray-400 uppercase tracking-wider">
              Coach Name
            </label>
            <input
              id="coach-name"
              type="text"
              value={coachName}
              onChange={(e) => setCoachName(e.target.value)}
              placeholder="e.g. Coach Sarah"
              className="w-full h-12 px-4 bg-gray-50/50 dark:bg-[#111111] border border-black/10 dark:border-white/10 rounded-xl outline-none focus:border-black dark:focus:border-white focus:ring-2 focus:ring-black/5 dark:focus:ring-white/10 transition-all text-sm font-medium text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-600"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="workout-goal" className="text-xs font-semibold text-[#6F6F6F] dark:text-gray-400 uppercase tracking-wider">
              Workout Goal
            </label>
            <div className="relative">
              <select
                id="workout-goal"
                value={workoutGoal}
                onChange={(e) => setWorkoutGoal(e.target.value)}
                className="w-full h-12 px-4 bg-gray-50/50 dark:bg-[#111111] border border-black/10 dark:border-white/10 rounded-xl outline-none focus:border-black dark:focus:border-white focus:ring-2 focus:ring-black/5 dark:focus:ring-white/10 transition-all appearance-none text-sm font-medium text-gray-900 dark:text-white"
              >
                <option value="">Select a goal...</option>
                {GOAL_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={16} />
            </div>
          </div>
        </div>

        {/* ── Custom Branding / Logo Row ─────────────────────────── */}
        <div className="mt-6 pt-6 border-t border-black/5 dark:border-white/5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-semibold text-[#6F6F6F] dark:text-gray-400 uppercase tracking-wider block mb-1">
              Custom Coach / Gym Logo (Optional)
            </span>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Your logo will appear alongside the QORE logo on your exported PDF cover & header.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {customLogo ? (
              <div className="flex items-center gap-3 bg-gray-50 dark:bg-[#111111] p-2 pr-3 rounded-xl border border-black/10 dark:border-white/10">
                <div className="w-10 h-10 rounded-lg bg-white dark:bg-black p-1 flex items-center justify-center border border-black/5 dark:border-white/5 overflow-hidden">
                  <img src={customLogo} alt="Custom Logo" className="w-full h-full object-contain" />
                </div>
                <div className="flex flex-col">
                  <span className="text-xs font-medium text-gray-900 dark:text-white">Custom Logo Active</span>
                  <span className="text-[10px] text-emerald-500 font-semibold">QORE × Your Brand</span>
                </div>
                <button
                  type="button"
                  onClick={handleRemoveCustomLogo}
                  className="w-7 h-7 ml-2 rounded-lg flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
                  title="Remove logo"
                >
                  <X size={14} />
                </button>
              </div>
            ) : (
              <label className="cursor-pointer flex items-center gap-2 px-4 py-2.5 bg-gray-50 dark:bg-[#111111] hover:bg-gray-100 dark:hover:bg-[#1a1a1a] border border-dashed border-black/20 dark:border-white/20 rounded-xl text-xs font-semibold text-gray-800 dark:text-gray-200 transition-all hover:border-black/40 dark:hover:border-white/40">
                <Upload size={14} className="text-gray-500" />
                <span>Attach Personal Logo</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/svg+xml,image/webp"
                  onChange={handleCustomLogoUpload}
                  className="hidden"
                />
              </label>
            )}
          </div>
        </div>
      </section>

      {/* ── Exercise Sections ──────────────────────────────────────────── */}
      <div className="flex flex-col gap-6">
        <div className="flex items-center gap-3 px-2">
          <h2 className="font-inter font-semibold text-[#000000] dark:text-white text-lg">Workout Plan</h2>
          <span className="font-inter text-xs text-[#6F6F6F] dark:text-gray-400 bg-gray-100 dark:bg-[#171717] px-2.5 py-1 rounded-lg">
            {sections.length} block{sections.length !== 1 ? 's' : ''} · {filledExercises} exercise{filledExercises !== 1 ? 's' : ''} · {totalSets} sets
          </span>
        </div>

        {sections.map((section, sIndex) => (
          <section key={section.id} className="bg-white dark:bg-[#0a0a0a] border border-black/10 dark:border-white/10 rounded-2xl sm:rounded-3xl p-4 sm:p-8 shadow-sm transition-all hover:shadow-md">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 md:mb-8">
              <div className="flex items-start md:items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gray-50 dark:bg-[#111111] border border-black/5 dark:border-white/5 flex items-center justify-center text-[#000000] dark:text-white shrink-0 mt-1 md:mt-0">
                  <Dumbbell size={18} />
                </div>
                <div>
                  <div className="flex items-center gap-3 flex-wrap">
                    <h2 className="font-inter font-semibold text-gray-900 dark:text-white text-lg">Workout Block {sIndex + 1}</h2>
                    {sections.length > 1 && (
                      <button onClick={() => removeSection(section.id)} className="text-red-500 hover:text-red-600 dark:hover:text-red-400 text-xs font-medium px-2 py-1 bg-red-50 dark:bg-red-500/10 rounded-lg transition-colors">
                        Remove Block
                      </button>
                    )}
                  </div>
                  <div className="mt-3 relative flex items-center gap-2">
                    <label className="text-xs font-medium text-[#6F6F6F] dark:text-gray-400 uppercase tracking-wider hidden md:block">
                      Muscle Group
                    </label>
                    <div className="relative flex-1 md:w-56">
                      <select
                        value={section.category}
                        onChange={(e) => updateSectionCategory(section.id, e.target.value)}
                        className="w-full h-10 px-3 bg-gray-50/50 dark:bg-[#111111] border border-black/10 dark:border-white/10 rounded-lg outline-none focus:border-black dark:focus:border-white focus:ring-2 focus:ring-black/5 dark:focus:ring-white/10 transition-all appearance-none text-sm font-medium text-gray-900 dark:text-white"
                      >
                        <option value="">All Muscle Groups...</option>
                        {BUILDER_CATEGORIES.map((cat) => (
                          <option key={cat.value} value={cat.value}>
                            {cat.label}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={14} />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Exercise Rows */}
            <div className="flex flex-col">
              {section.exercises.map((exercise, i) => (
                <ExerciseRow
                  key={exercise.id}
                  exercise={exercise}
                  index={i}
                  sectionId={section.id}
                  category={section.category}
                  supabaseExercises={supabaseExercises}
                  onUpdate={updateExercise}
                  onRemove={removeExerciseFromSection}
                  canRemove={section.exercises.length > 1}
                />
              ))}
            </div>

            {/* Add more (secondary) */}
            <button
              onClick={() => addExerciseToSection(section.id)}
              className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl border-2 border-dashed border-black/10 dark:border-white/10 bg-transparent text-sm font-medium text-[#6F6F6F] dark:text-gray-400 hover:text-[#000000] dark:hover:text-white hover:border-black/20 dark:hover:border-white/20 hover:bg-gray-50/50 dark:hover:bg-[#111111]/50 transition-all font-inter mt-2"
            >
              <Plus size={16} />
              <span>Add another exercise to this block</span>
            </button>
          </section>
        ))}

        <button
          onClick={addSection}
          className="flex items-center justify-center gap-2 px-6 py-4 rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#111111] text-sm font-semibold text-[#000000] dark:text-white hover:bg-gray-50 dark:hover:bg-[#1a1a1a] transition-all shadow-sm active:scale-[0.98] font-inter mx-auto w-full md:w-auto"
        >
          <Plus size={18} />
          <span>Add New Muscle Group Block</span>
        </button>
      </div>

      {/* ── Action Area ─────────────────────────────────────────────────── */}
      <div className="flex flex-col items-center justify-center pt-8 gap-3" id="action-area">
        {!canExportPdf ? (
          /* Free tier — Subscribe CTA */
          <button
            onClick={() => navigate('/dashboard/subscription')}
            className="group relative flex items-center justify-center gap-2 w-full max-w-lg h-14 rounded-2xl bg-[#000000] dark:bg-white text-white dark:text-black font-inter text-base font-semibold shadow-[0_8px_30px_rgba(0,0,0,0.12)] dark:shadow-[0_8px_30px_rgba(255,255,255,0.12)] hover:scale-[1.02] transition-all duration-300 overflow-hidden"
          >
            <Sparkles size={20} className="relative z-10" />
            <span className="relative z-10">Choose a Plan to Export PDFs</span>
          </button>
        ) : false ? (
          /* Out of credits — Upgrade CTA */
          <>
            <button
              onClick={() => navigate('/dashboard/subscription')}
              className="group relative flex items-center justify-center gap-2 w-full max-w-lg h-14 rounded-2xl bg-[#000000] dark:bg-white text-white dark:text-black font-inter text-base font-semibold shadow-[0_8px_30px_rgba(0,0,0,0.12)] dark:shadow-[0_8px_30px_rgba(255,255,255,0.12)] hover:scale-[1.02] transition-all duration-300 overflow-hidden"
            >
              <Sparkles size={20} className="relative z-10" />
              <span className="relative z-10">Upgrade Plan</span>
            </button>
            <p className="font-inter text-xs text-red-500 dark:text-red-400 font-medium">
              Upgrade your plan for a higher AI generation limit.
            </p>
          </>
        ) : (
          /* Has credits — Normal generate button */
          <>
            <button
              onClick={handleExport}
              disabled={isExporting}
              className="group relative flex items-center justify-center gap-2 w-full max-w-lg h-14 rounded-2xl bg-[#000000] dark:bg-white text-white dark:text-black font-inter text-base font-semibold shadow-[0_8px_30px_rgba(0,0,0,0.12)] dark:shadow-[0_8px_30px_rgba(255,255,255,0.12)] hover:scale-[1.02] transition-all duration-300 disabled:opacity-70 disabled:hover:scale-100 overflow-hidden"
            >
              {/* Liquid Glass Overlay for dark mode button (subtle sheen) */}
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:animate-[shimmer_1.5s_infinite] dark:via-black/10"></div>

              {isExporting ? (
                <>
                  <Loader2 size={20} className="animate-spin relative z-10" />
                  <span className="relative z-10">Generating PDF…</span>
                </>
              ) : (
                <>
                  <FileText size={20} className="relative z-10" />
                  <span className="relative z-10">Generate Workout PDF & QR Codes</span>
                </>
              )}
            </button>
            <p className="font-inter text-xs text-[#6F6F6F] dark:text-gray-400">
              PDF exports do not use AI generation credits.
            </p>
          </>
        )}
      </div>

      {/* ── Success Toast ──────────────────────────────────────────────── */}
      {exportSuccess && (
        <div className="fixed bottom-6 right-6 z-50 animate-fade-rise mb-[env(safe-area-inset-bottom)]">
          <div className="flex items-center gap-3 px-5 py-3.5 bg-[#0a0a0a] dark:bg-white text-white dark:text-black rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.3)] font-inter text-sm font-medium border border-white/10 dark:border-black/10">
            <div className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center shrink-0">
              <Check size={14} className="text-white" />
            </div>
            <span>Workout PDF downloaded successfully!</span>
          </div>
        </div>
      )}
    </div>
  );
}
