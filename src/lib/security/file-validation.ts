/**
 * File Validation Security
 * Magic byte validation and file type verification
 */

/**
 * File signature definitions (magic bytes)
 */
const FILE_SIGNATURES: Record<string, number[][]> = {
  // PDF: %PDF
  'application/pdf': [[0x25, 0x50, 0x44, 0x46]],

  // DOCX/XLSX/PPTX: PK (ZIP archive)
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': [
    [0x50, 0x4b, 0x03, 0x04],
    [0x50, 0x4b, 0x05, 0x06], // Empty archive
    [0x50, 0x4b, 0x07, 0x08], // Spanned archive
  ],

  // Plain text - no signature check needed
  'text/plain': [],

  // PNG
  'image/png': [[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]],

  // JPEG
  'image/jpeg': [[0xff, 0xd8, 0xff]],

  // GIF
  'image/gif': [
    [0x47, 0x49, 0x46, 0x38, 0x37, 0x61], // GIF87a
    [0x47, 0x49, 0x46, 0x38, 0x39, 0x61], // GIF89a
  ],

  // WebP
  'image/webp': [[0x52, 0x49, 0x46, 0x46]], // RIFF (need to check for WEBP after)
};

/**
 * Validate file signature matches expected MIME type
 * @param file - File to validate
 * @param expectedMimeType - Expected MIME type
 * @returns true if signature matches or no signature check needed
 */
export async function validateFileSignature(
  file: File | Blob,
  expectedMimeType: string
): Promise<boolean> {
  const signatures = FILE_SIGNATURES[expectedMimeType];

  // No signature check needed for this type
  if (!signatures || signatures.length === 0) {
    return true;
  }

  // Get the maximum signature length we need to check
  const maxLength = Math.max(...signatures.map((sig) => sig.length));

  // Read the first bytes of the file
  const buffer = await file.slice(0, maxLength).arrayBuffer();
  const bytes = new Uint8Array(buffer);

  // Check if any signature matches
  return signatures.some((signature) =>
    signature.every((byte, index) => bytes[index] === byte)
  );
}

/**
 * Validate file extension matches MIME type
 */
export function validateFileExtension(
  filename: string,
  mimeType: string
): boolean {
  const MIME_TO_EXTENSIONS: Record<string, string[]> = {
    'application/pdf': ['.pdf'],
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': [
      '.docx',
    ],
    'text/plain': ['.txt', '.text', '.md'],
    'image/png': ['.png'],
    'image/jpeg': ['.jpg', '.jpeg'],
    'image/gif': ['.gif'],
    'image/webp': ['.webp'],
  };

  const allowedExtensions = MIME_TO_EXTENSIONS[mimeType];
  if (!allowedExtensions) {
    return false;
  }

  const extension = filename.toLowerCase().slice(filename.lastIndexOf('.'));
  return allowedExtensions.includes(extension);
}

/**
 * Comprehensive file validation
 */
export async function validateFile(
  file: File,
  options: {
    allowedMimeTypes: string[];
    maxSize: number;
    validateSignature?: boolean;
  }
): Promise<{ valid: boolean; error?: string }> {
  // Check file size
  if (file.size > options.maxSize) {
    return {
      valid: false,
      error: `File size exceeds maximum of ${Math.round(options.maxSize / 1024 / 1024)}MB`,
    };
  }

  // Check MIME type
  if (!options.allowedMimeTypes.includes(file.type)) {
    return {
      valid: false,
      error: `File type ${file.type} is not allowed`,
    };
  }

  // Check extension
  if (!validateFileExtension(file.name, file.type)) {
    return {
      valid: false,
      error: 'File extension does not match content type',
    };
  }

  // Check file signature (magic bytes)
  if (options.validateSignature !== false) {
    const signatureValid = await validateFileSignature(file, file.type);
    if (!signatureValid) {
      return {
        valid: false,
        error: 'File content does not match declared type',
      };
    }
  }

  return { valid: true };
}

/**
 * Sanitize filename for storage
 */
export function sanitizeFilename(filename: string): string {
  // Remove path traversal attempts
  let sanitized = filename.replace(/\.\./g, '').replace(/[/\\]/g, '');

  // Remove null bytes
  sanitized = sanitized.replace(/\0/g, '');

  // Remove control characters
  sanitized = sanitized.replace(/[\x00-\x1f\x7f]/g, '');

  // Limit length
  if (sanitized.length > 255) {
    const extension = sanitized.slice(sanitized.lastIndexOf('.'));
    sanitized = sanitized.slice(0, 255 - extension.length) + extension;
  }

  return sanitized || 'unnamed-file';
}
