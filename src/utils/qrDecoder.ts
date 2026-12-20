import jsQR from 'jsqr';

type BarcodeDetectorLike = {
  detect: (source: ImageBitmap) => Promise<Array<{ rawValue?: string }>>;
};

/**
 * Decodes a QR code image purely on the client side.
 * 1. Tries native browser BarcodeDetector when available.
 * 2. Falls back to rendering onto an offscreen HTML5 <canvas> and running jsQR.
 * Returns null if no QR code could be decoded (caller should offer manual paste fallback).
 */
export async function decodeQrImageFile(file: File): Promise<string | null> {
  // Fast path: native BarcodeDetector
  const DetectorCtor = (
    window as unknown as {
      BarcodeDetector?: new (opts: { formats: string[] }) => BarcodeDetectorLike;
    }
  ).BarcodeDetector;

  if (DetectorCtor) {
    try {
      const bitmap = await createImageBitmap(file);
      const detector = new DetectorCtor({ formats: ['qr_code'] });
      const codes = await detector.detect(bitmap);
      bitmap.close?.();
      if (codes.length > 0 && codes[0]?.rawValue) {
        return codes[0].rawValue.trim();
      }
    } catch {
      // fall through to HTML5 canvas + jsQR
    }
  }

  // Reliable universal path: HTML5 Canvas + jsQR
  return new Promise<string | null>((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const maxSide = 1400;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height, 1));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          resolve(null);
          return;
        }

        // White backdrop in case QR PNG has transparent background
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        const imageData = ctx.getImageData(0, 0, width, height);
        const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'attemptBoth',
        });

        URL.revokeObjectURL(objectUrl);
        resolve(decoded?.data ? decoded.data.trim() : null);
      } catch {
        URL.revokeObjectURL(objectUrl);
        resolve(null);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(null);
    };
    img.src = objectUrl;
  });
}
