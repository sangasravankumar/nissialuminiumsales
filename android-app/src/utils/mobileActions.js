import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const res = typeof reader.result === 'string' ? reader.result : '';
      const base64 = res.includes(',') ? res.split(',')[1] : res;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Failed to read file bytes'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Opens an external URL (e.g., https://wa.me/...) natively on Android so WhatsApp launches directly.
 */
export async function openExternalUrl(url) {
  if (!url) return;
  if (Capacitor.isNativePlatform()) {
    try {
      await Browser.open({ url });
      return;
    } catch {
      // Fallback below
    }
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}

/**
 * Saves or shares a generated PDF / XLSX / CSV / JSON file natively on Android,
 * or triggers a clean browser download on Chrome/desktop.
 */
export async function saveOrShareFileBlob(blob, filename, mimeType = 'application/pdf') {
  if (Capacitor.isNativePlatform()) {
    const safeName = filename.replace(/[^A-Za-z0-9._-]/g, '_');
    const base64Data = await blobToBase64(blob);
    const written = await Filesystem.writeFile({
      path: safeName,
      data: base64Data,
      directory: Directory.Cache,
    });
    await Share.share({
      title: safeName,
      url: written.uri,
      dialogTitle: `Share or Save ${safeName}`,
    });
    return;
  }

  // Mobile browser Web Share Level 2 support when available for PDFs
  try {
    const file = new File([blob], filename, { type: mimeType });
    if (
      typeof navigator !== 'undefined' &&
      navigator.canShare &&
      navigator.canShare({ files: [file] }) &&
      mimeType === 'application/pdf'
    ) {
      await navigator.share({ files: [file], title: filename });
      return;
    }
  } catch (err) {
    if (err?.name === 'AbortError') return;
    // Fallback to standard download link
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
