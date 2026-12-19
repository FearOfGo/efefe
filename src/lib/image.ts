import sharp from "sharp";

export interface ProcessedImages {
  displayBuffer: Buffer;
  thumbBuffer: Buffer;
}

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10MB
export const MAX_AVATAR_BYTES = 5 * 1024 * 1024; // 5MB
export const MAX_BANNER_BYTES = 5 * 1024 * 1024; // 5MB

export function isAllowedImageMime(mime: string): boolean {
  return ALLOWED_MIME_TYPES.has(mime.toLowerCase());
}

export function isAllowedAvatarMime(mime: string): boolean {
  const m = mime.toLowerCase();
  return m === "image/jpeg" || m === "image/png" || m === "image/webp";
}

export async function processAvatarImage(inputBuffer: Buffer): Promise<Buffer> {
  return sharp(inputBuffer)
    .rotate()
    .resize({
      width: 200,
      height: 200,
      fit: "cover",
      position: "centre",
    })
    .webp({ quality: 85 })
    .toBuffer();
}

export async function processBannerImage(inputBuffer: Buffer): Promise<Buffer> {
  return sharp(inputBuffer)
    .rotate()
    .resize({
      width: 1140,
      height: 140,
      fit: "cover",
      position: "centre",
    })
    .webp({ quality: 85 })
    .toBuffer();
}

/**
 * Processes an uploaded image with sharp:
 * - Auto-orients from EXIF, then strips all EXIF/metadata by not calling withMetadata().
 * - Generates display variant: max-width 1080px, WebP.
 * - Generates thumb variant: 150x150px square cover crop, WebP.
 */
export async function processPostImage(inputBuffer: Buffer): Promise<ProcessedImages> {
  const displayBuffer = await sharp(inputBuffer)
    .rotate()
    .resize({
      width: 1080,
      withoutEnlargement: true,
    })
    .webp({ quality: 85 })
    .toBuffer();

  const thumbBuffer = await sharp(inputBuffer)
    .rotate()
    .resize({
      width: 150,
      height: 150,
      fit: "cover",
      position: "centre",
    })
    .webp({ quality: 80 })
    .toBuffer();

  return { displayBuffer, thumbBuffer };
}
