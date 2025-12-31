import jsPDF from "jspdf";
import type { GetStoryResponse } from "@/types/api";

// Children's book print specifications
// Using 2:1 aspect ratio landscape format to match website display
const PAGE_WIDTH_MM = 254; // 10 inches
const PAGE_HEIGHT_MM = 127; // 5 inches (2:1 ratio)
const MARGIN_MM = 10;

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
  await renderCoverPage(pdf, story, PAGE_WIDTH_MM, PAGE_HEIGHT_MM);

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
  pageHeight: number
): Promise<void> {
  const panelWidth = pageWidth / 2;

  // ===== LEFT PANEL: Cover Image =====
  // Draw fallback background first
  pdf.setFillColor(240, 235, 250);
  pdf.rect(0, 0, panelWidth, pageHeight, "F");

  if (story.coverImageUrl) {
    try {
      console.log("PDF Cover: Attempting to load", story.coverImageUrl);
      const imageData = await fetchImageAsBase64(story.coverImageUrl);
      if (imageData) {
        console.log("PDF Cover: Image data received, drawing...");
        // Draw image to fill the left panel
        // Use object-fit: cover behavior - scale to fill, may crop
        pdf.addImage(imageData, "PNG", 0, 0, panelWidth, pageHeight);
        console.log("PDF Cover: Image drawn successfully");
      } else {
        console.warn("PDF Cover: No image data returned");
      }
    } catch (err) {
      console.warn("PDF Cover: Exception while loading image", err);
    }
  }

  // ===== RIGHT PANEL: Title and Info =====
  // White background for text panel
  pdf.setFillColor(255, 255, 255);
  pdf.rect(panelWidth, 0, panelWidth, pageHeight, "F");

  // Title
  pdf.setFont("Roboto", "bold");
  pdf.setFontSize(24);
  pdf.setTextColor(88, 28, 135); // Purple
  const titleLines = pdf.splitTextToSize(story.title, panelWidth - 40);
  pdf.text(titleLines, panelWidth + 20, 40, { align: "left" });

  // Calculate Y position after title
  const titleHeight = titleLines.length * 10;
  let currentY = 40 + titleHeight + 10;

  // Subtitle: "A story for [name], age [age]"
  pdf.setFont("Roboto", "normal");
  pdf.setFontSize(14);
  pdf.setTextColor(147, 51, 234); // Lighter purple
  pdf.text(`A story for ${story.childName}, age ${story.childAge}`, panelWidth + 20, currentY);
  currentY += 12;

  // Parent dedication
  if (story.parentName) {
    pdf.setFontSize(12);
    pdf.setTextColor(100, 100, 100);
    pdf.text(`With love from ${story.parentName}`, panelWidth + 20, currentY);
  }

  // Footer branding
  pdf.setFont("Roboto", "normal");
  pdf.setFontSize(8);
  pdf.setTextColor(180, 170, 190);
  pdf.text("Cone Red AI • linkedin.com/in/leeevind", panelWidth + 20, pageHeight - 10);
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
  // Calculate panels (50% width each)
  const panelWidth = pageWidth / 2;

  // ===== LEFT PANEL: Image (always on left to match website) =====
  // Draw fallback background first
  pdf.setFillColor(245, 245, 245);
  pdf.rect(0, 0, panelWidth, pageHeight, "F");

  if (page.imageUrl) {
    try {
      console.log("PDF Page", page.pageNumber, ": Loading image", page.imageUrl);
      const imageData = await fetchImageAsBase64(page.imageUrl);
      if (imageData) {
        console.log("PDF Page", page.pageNumber, ": Drawing image...");
        // Draw image to fill the left panel
        pdf.addImage(imageData, "PNG", 0, 0, panelWidth, pageHeight);
        console.log("PDF Page", page.pageNumber, ": Image drawn");
      } else {
        console.warn("PDF Page", page.pageNumber, ": No image data");
      }
    } catch (err) {
      console.warn("PDF Page", page.pageNumber, ": Exception", err);
    }
  }

  // ===== RIGHT PANEL: Text =====
  // White background for text panel
  pdf.setFillColor(255, 255, 255);
  pdf.rect(panelWidth, 0, panelWidth, pageHeight, "F");

  // Vertically center text in the text panel
  pdf.setFont("Roboto", "normal");
  pdf.setFontSize(12);
  pdf.setTextColor(50, 50, 50);

  // Text container padding
  const textPadding = 15;
  const textUsableWidth = panelWidth - (textPadding * 2);

  const textLines = pdf.splitTextToSize(page.text, textUsableWidth);
  const lineHeight = 6;
  const textBlockHeight = textLines.length * lineHeight;

  // Calculate center Y
  const textY = (pageHeight - textBlockHeight) / 2;
  const textX = panelWidth + panelWidth / 2; // Center in right panel

  // Draw text
  pdf.text(textLines, textX, textY, { align: "center", lineHeightFactor: 1.4 });

  // Page numbering
  pdf.setFontSize(9);
  pdf.setTextColor(150, 150, 150);
  pdf.text(`${page.pageNumber}`, panelWidth + panelWidth / 2, pageHeight - 10, { align: "center" });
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
  pdf.rect(0, pageHeight - 6, pageWidth, 6, "F");

  // "The End" title - centered vertically for shorter page
  pdf.setFont("Roboto", "bold");
  pdf.setFontSize(36);
  pdf.setTextColor(88, 28, 135);
  pdf.text("The End", pageWidth / 2, 35, { align: "center" });

  // Dedication
  pdf.setFont("Roboto", "normal");
  pdf.setFontSize(16);
  pdf.setTextColor(107, 33, 168);
  const dedication = story.parentName
    ? `For ${story.childName}, with love from ${story.parentName}`
    : `A special story for ${story.childName}`;
  pdf.text(dedication, pageWidth / 2, 55, { align: "center" });

  // Lesson learned (if available)
  if (story.lesson) {
    pdf.setFont("Roboto", "normal");
    pdf.setFontSize(11);
    pdf.setTextColor(100, 100, 100);
    const lessonText = `Lesson: ${story.lesson}`;
    const lessonLines = pdf.splitTextToSize(lessonText, pageWidth - margin * 4);
    pdf.text(lessonLines, pageWidth / 2, 75, { align: "center" });
  }

  // Footer branding
  pdf.setFont("Roboto", "normal");
  pdf.setFontSize(10);
  pdf.setTextColor(150, 150, 150);
  pdf.text("Created with StoryForge AI by Cone Red", pageWidth / 2, pageHeight - 18, { align: "center" });
  pdf.setFontSize(8);
  pdf.text("by Dima Levin with love • linkedin.com/in/leeevind • cone.red", pageWidth / 2, pageHeight - 10, {
    align: "center",
  });
}

async function fetchImageAsBase64(url: string): Promise<string | null> {
  if (!url) {
    console.warn("PDF: No image URL provided");
    return null;
  }

  try {
    // For relative URLs, ensure they work from the current origin
    const fullUrl = url.startsWith("http") ? url : url;
    console.log("PDF: Fetching image:", fullUrl);

    const response = await fetch(fullUrl);
    if (!response.ok) {
      console.warn("PDF: Image fetch failed with status:", response.status, url);
      return null;
    }

    const blob = await response.blob();
    console.log("PDF: Image blob size:", blob.size, "type:", blob.type);

    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        console.log("PDF: Image converted to base64");
        resolve(reader.result as string);
      };
      reader.onerror = (e) => {
        console.warn("PDF: FileReader error:", e);
        reject(e);
      };
      reader.readAsDataURL(blob);
    });
  } catch (error) {
    console.warn("PDF: Exception fetching image:", url, error);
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
