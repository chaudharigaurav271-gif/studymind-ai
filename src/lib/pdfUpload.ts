import type { MaterialSourceType } from "../types/study";

export const MAX_PDF_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB
export const MAX_DOCUMENT_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB for server extraction

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export interface PdfValidationResult {
  valid: boolean;
  error?: string;
}

export interface DocumentValidationResult {
  valid: boolean;
  sourceType?: "pdf" | "docx" | "pptx";
  error?: string;
}

export function validatePdfFile(file: {
  name: string;
  type: string;
  size: number;
}): PdfValidationResult {
  const lowerName = file.name.trim().toLowerCase();
  const hasPdfExtension = lowerName.endsWith(".pdf");
  const normalizedType = file.type.trim().toLowerCase();
  const hasValidMime =
    normalizedType === "" ||
    normalizedType === "application/pdf" ||
    normalizedType === "application/x-pdf";

  if (!hasPdfExtension || !hasValidMime) {
    return {
      valid: false,
      error: `Only PDF files (.pdf) are accepted. "${file.name}" is not a PDF file.`,
    };
  }

  if (file.size <= 0) {
    return {
      valid: false,
      error: `"${file.name}" is empty (0 B). Please choose a valid PDF file.`,
    };
  }

  if (file.size > MAX_PDF_SIZE_BYTES) {
    return {
      valid: false,
      error: `"${file.name}" is larger than 50 MB (${formatFileSize(
        file.size
      )}). Please select a smaller PDF.`,
    };
  }

  return { valid: true };
}

const ALLOWED_DOC_MIMES: Record<"pdf" | "docx" | "pptx", string[]> = {
  pdf: ["", "application/pdf", "application/x-pdf"],
  docx: [
    "",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/msword",
  ],
  pptx: [
    "",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "application/vnd.ms-powerpoint",
  ],
};

export function validateStudyDocumentFile(file: {
  name: string;
  type: string;
  size: number;
}): DocumentValidationResult {
  const lowerName = file.name.trim().toLowerCase();
  let ext: "pdf" | "docx" | "pptx" | null = null;
  if (lowerName.endsWith(".pdf")) ext = "pdf";
  else if (lowerName.endsWith(".docx")) ext = "docx";
  else if (lowerName.endsWith(".pptx")) ext = "pptx";

  if (!ext) {
    return {
      valid: false,
      error: `Unsupported file type for "${file.name}". Please upload a PDF (.pdf), Word (.docx), or PowerPoint (.pptx) file.`,
    };
  }

  const normalizedType = file.type.trim().toLowerCase();
  const allowedMimes = ALLOWED_DOC_MIMES[ext];
  if (normalizedType && !allowedMimes.includes(normalizedType)) {
    return {
      valid: false,
      error: `"${file.name}" does not match a valid ${ext.toUpperCase()} MIME type (${file.type}).`,
    };
  }

  if (file.size <= 0) {
    return {
      valid: false,
      error: `"${file.name}" is empty (0 B). Please choose a valid ${ext.toUpperCase()} file.`,
    };
  }

  if (file.size > MAX_DOCUMENT_SIZE_BYTES) {
    return {
      valid: false,
      error: `"${file.name}" is larger than 25 MB (${formatFileSize(
        file.size
      )}). Please upload a file under 25 MB.`,
    };
  }

  return { valid: true, sourceType: ext };
}

export function getExtensionLabel(type: MaterialSourceType): string {
  return type.toUpperCase();
}
