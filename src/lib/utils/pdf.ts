import jsPDF from "jspdf";
import type { GetStoryResponse } from "@/types/api";

// Children's book print specifications
// Using 8x10 inch landscape format (common for picture books)
const PAGE_WIDTH_MM = 254; // 10 inches
const PAGE_HEIGHT_MM = 203; // 8 inches
const MARGIN_MM = 12.7; // 0.5 inch margin
const BLEED_MM = 3; // Standard bleed

// Load and register Roboto font for Cyrillic support
async function loadRobotoFont(pdf: jsPDF): Promise<void> {
  try {
    // Fetch Roboto Regular
    const regularResponse = await fetch("/fonts/Roboto-Regular.ttf");
    if (regularResponse.ok) {
      const regularBuffer = await regularResponse.arrayBuffer();
      const regularBase64 = arrayBufferToBase64(regularBuffer);
      pdf.addFileToVFS("Roboto-Regular.ttf", regularBase64);
      pdf.addFont("Roboto-Regular.ttf", "Roboto", "normal");
    }

    // Fetch Roboto Bold
    const boldResponse = await fetch("/fonts/Roboto-Bold.ttf");
    if (boldResponse.ok) {
      const boldBuffer = await boldResponse.arrayBuffer();
      const boldBase64 = arrayBufferToBase64(boldBuffer);
      pdf.addFileToVFS("Roboto-Bold.ttf", boldBase64);
      pdf.addFont("Roboto-Bold.ttf", "Roboto", "bold");
    }
  } catch (error) {
    console.warn("Failed to load Roboto font, falling back to Helvetica:", error);
  }
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  let binary = "";
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export async function generateStoryPDF(story: GetStoryResponse): Promise<Blob> {
  const pdf = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: [PAGE_WIDTH_MM, PAGE_HEIGHT_MM],
  });

  // Load Roboto font for Cyrillic support
  await loadRobotoFont(pdf);

  const usableWidth = PAGE_WIDTH_MM - MARGIN_MM * 2;
  const usableHeight = PAGE_HEIGHT_MM - MARGIN_MM * 2;

  // ===== COVER PAGE =====
  await renderCoverPage(pdf, story, PAGE_WIDTH_MM, PAGE_HEIGHT_MM, MARGIN_MM);

  // ===== STORY PAGES =====
  for (const page of story.pages) {
    pdf.addPage([PAGE_WIDTH_MM, PAGE_HEIGHT_MM], "landscape");
    await renderStoryPage(
      pdf,
      page,
      story.childName,
      PAGE_WIDTH_MM,
      PAGE_HEIGHT_MM,
      MARGIN_MM,
      usableWidth,
      usableHeight
    );
  }

  // ===== END PAGE =====
  pdf.addPage([PAGE_WIDTH_MM, PAGE_HEIGHT_MM], "landscape");
  renderEndPage(pdf, story, PAGE_WIDTH_MM, PAGE_HEIGHT_MM, MARGIN_MM);

  return pdf.output("blob");
}

async function renderCoverPage(
  pdf: jsPDF,
  story: GetStoryResponse,
  pageWidth: number,
  pageHeight: number,
  margin: number
): Promise<void> {
  // Soft background
  pdf.setFillColor(250, 247, 255);
  pdf.rect(0, 0, pageWidth, pageHeight, "F");

  // Cover image - LARGE, almost full page (the hero!)
  if (story.coverImageUrl) {
    try {
      const imageData = await fetchImageAsBase64(story.coverImageUrl);
      if (imageData) {
        // Image fills most of the page
        const imgWidth = pageWidth - margin * 2;
        const imgHeight = (imgWidth * 3) / 4; // 4:3 aspect ratio
        const imgX = margin;
        const imgY = margin;

        // Subtle shadow behind image
        pdf.setFillColor(200, 190, 210);
        pdf.roundedRect(imgX + 2, imgY + 2, imgWidth, imgHeight, 4, 4, "F");

        // Image with rounded corners effect (clip not supported, so we draw border)
        pdf.addImage(imageData, "PNG", imgX, imgY, imgWidth, imgHeight);

        // Decorative frame around image
        pdf.setDrawColor(147, 51, 234);
        pdf.setLineWidth(2);
        pdf.roundedRect(imgX, imgY, imgWidth, imgHeight, 4, 4, "S");
      }
    } catch {
      // Skip if image fails
    }
  }

  // Gift tag dedication - the magical "this is for YOU" moment
  const tagWidth = 140;
  const tagHeight = 32;
  const tagX = pageWidth / 2 - tagWidth / 2;
  const tagY = pageHeight - 42;

  // Tag background with gradient effect (two-tone)
  pdf.setFillColor(147, 51, 234); // Purple
  pdf.roundedRect(tagX, tagY, tagWidth, tagHeight, 4, 4, "F");

  // Inner lighter stripe for depth
  pdf.setFillColor(168, 85, 247); // Lighter purple
  pdf.roundedRect(tagX + 3, tagY + 3, tagWidth - 6, tagHeight - 6, 2, 2, "F");

  // Dedication text
  pdf.setFont("Roboto", "bold");
  pdf.setFontSize(13);
  pdf.setTextColor(255, 255, 255);

  if (story.parentName) {
    // "To [Kid], with love from [Parent]" - the gift inscription!
    pdf.text(`To ${story.childName}`, pageWidth / 2, tagY + 12, { align: "center" });

    pdf.setFont("Roboto", "normal");
    pdf.setFontSize(10);
    pdf.text(`with love from ${story.parentName}`, pageWidth / 2, tagY + 23, { align: "center" });
  } else {
    // Just the kid's name if no parent specified
    pdf.text(`For ${story.childName}`, pageWidth / 2, tagY + 18, { align: "center" });
  }

  // Small decorative hearts on the sides
  pdf.setFontSize(10);
  pdf.text("♥", tagX + 10, tagY + 18, { align: "center" });
  pdf.text("♥", tagX + tagWidth - 10, tagY + 18, { align: "center" });

  // Footer branding - whisper quiet
  pdf.setFont("Roboto", "normal");
  pdf.setFontSize(7);
  pdf.setTextColor(180, 170, 190);
  pdf.text("Cone Red AI • linkedin.com/in/leeevind", pageWidth / 2, pageHeight - 3, {
    align: "center",
  });
}

async function renderStoryPage(
  pdf: jsPDF,
  page: { pageNumber: number; text: string; imageUrl: string },
  childName: string,
  pageWidth: number,
  pageHeight: number,
  margin: number,
  usableWidth: number,
  usableHeight: number
): Promise<void> {
  // Soft background
  pdf.setFillColor(255, 252, 250);
  pdf.rect(0, 0, pageWidth, pageHeight, "F");

  // Determine layout: Odd = Image Left, Even = Image Right
  const isImageLeft = page.pageNumber % 2 !== 0;

  // Calculate panels (50% width each)
  const panelWidth = pageWidth / 2;
  const panelHeight = pageHeight;

  // Define areas
  const imagePanelX = isImageLeft ? 0 : panelWidth;
  const textPanelX = isImageLeft ? panelWidth : 0;

  // ===== IMAGE PANEL =====
  if (page.imageUrl) {
    try {
      const imageData = await fetchImageAsBase64(page.imageUrl);
      if (imageData) {
        // We want 'object-cover' behavior for the half-page slot
        // Target dimensions
        const targetW = panelWidth;
        const targetH = panelHeight;

        // Get image dimensions (we assume standard 1:1 or 4:3 from generator, but logic should be robust)
        // Since we only have base64, we can assume a square or 4:3 ratio or use the target rect to clip
        // To simulate object-cover properly without reading intrinsic dimensions, we can use a clipping rect
        // and draw the image to cover the area.

        // For simplicity and robustness with jsPDF:
        // 1. Save graphics state
        // 2. Set clipping rect to panel area
        // 3. Draw image slightly larger or matching aspect ratio to fill

        // Let's assume the generated images are square props (1024x1024) or 4:3. 
        // Our panel is tall (8x10 page -> 4x8 panel -> 1:2 ratio).
        // To fill a tall panel with a square/wide image, we need to scale it to cover height and center width.

        // Save context for clipping
        pdf.saveGraphicsState();

        // Set clipping path
        pdf.rect(imagePanelX, 0, targetW, targetH, "clip");

        // Draw image to fill height (since panel is likely taller than image aspect ratio)
        // Or if panel is 1:2 (0.5) and image is 1:1, image is wider.
        // We want to scale image height to match panelHeight.
        const imgH = targetH;
        const imgW = imgH; // Assuming 1:1 source image roughly, or just scale to height

        // Center horizontally
        const imgX = imagePanelX + (targetW - imgW) / 2;
        const imgY = 0;

        // Draw
        pdf.addImage(imageData, "PNG", imgX, imgY, imgW, imgH);

        // Restore context (removes clip)
        pdf.restoreGraphicsState();

        // Add subtle inner border or overlay if needed? No, user wanted clean full bleed.
      }
    } catch {
      // Fallback placeholder
      pdf.setFillColor(240, 240, 240);
      pdf.rect(imagePanelX, 0, panelWidth, panelHeight, "F");
    }
  }

  // ===== TEXT PANEL =====
  // Vertically Center text in the text panel
  pdf.setFont("Roboto", "normal");
  pdf.setFontSize(14); // Slightly smaller to fit half page
  pdf.setTextColor(50, 50, 50);

  // Text container padding
  const textPadding = 20;
  const textUsableWidth = panelWidth - (textPadding * 2);

  const textLines = pdf.splitTextToSize(page.text, textUsableWidth);
  const lineHeight = 8;
  const textBlockHeight = textLines.length * lineHeight;

  // Calculate center Y
  const textY = (panelHeight - textBlockHeight) / 2;
  const textX = textPanelX + panelWidth / 2; // Center in panel

  // Draw text
  pdf.text(textLines, textX, textY, { align: "center", lineHeightFactor: 1.5 });

  // Page numbering
  const pageNumX = textPanelX + panelWidth / 2;
  const pageNumY = panelHeight - 15;

  pdf.setFontSize(10);
  pdf.setTextColor(150, 150, 150);
  pdf.text(`${page.pageNumber}`, pageNumX, pageNumY, { align: "center" });
}

function renderEndPage(
  pdf: jsPDF,
  story: GetStoryResponse,
  pageWidth: number,
  pageHeight: number,
  margin: number
): void {
  // Gradient-like background
  pdf.setFillColor(245, 235, 255);
  pdf.rect(0, 0, pageWidth, pageHeight, "F");

  // Decorative elements
  pdf.setFillColor(147, 51, 234);
  pdf.rect(0, pageHeight - 8, pageWidth, 8, "F");

  // "The End" title
  pdf.setFont("Roboto", "bold");
  pdf.setFontSize(48);
  pdf.setTextColor(88, 28, 135);
  pdf.text("The End", pageWidth / 2, 60, { align: "center" });

  // Dedication
  pdf.setFont("Roboto", "normal");
  pdf.setFontSize(20);
  pdf.setTextColor(107, 33, 168);
  const dedication = story.parentName
    ? `For ${story.childName}, with love from ${story.parentName}`
    : `A special story for ${story.childName}`;
  pdf.text(dedication, pageWidth / 2, 85, { align: "center" });

  // Lesson learned (if available)
  if (story.lesson) {
    pdf.setFont("Roboto", "normal");
    pdf.setFontSize(14);
    pdf.setTextColor(100, 100, 100);
    const lessonText = `Lesson: ${story.lesson}`;
    const lessonLines = pdf.splitTextToSize(lessonText, pageWidth - margin * 4);
    pdf.text(lessonLines, pageWidth / 2, 110, { align: "center" });
  }

  // Footer branding
  pdf.setFont("Roboto", "normal");
  pdf.setFontSize(12);
  pdf.setTextColor(150, 150, 150);
  pdf.text("Created with StoryForge AI by Cone Red", pageWidth / 2, pageHeight - 25, { align: "center" });
  pdf.setFontSize(9);
  pdf.text("by Dima Levin with love • linkedin.com/in/leeevind • cone.red", pageWidth / 2, pageHeight - 15, {
    align: "center",
  });
}

async function fetchImageAsBase64(url: string): Promise<string | null> {
  if (!url || !url.startsWith("/generated/")) return null;

  try {
    const response = await fetch(url);
    if (!response.ok) return null;

    const blob = await response.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export function downloadPDF(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
