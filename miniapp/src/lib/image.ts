export const isPdf = (f: File) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name);

/** Chek: PDF o'zgarishsiz (ayrim telefonlar turini bermaydi), rasm kichraytirilib yuboriladi */
export const prepareReceipt = async (f: File): Promise<Blob> => (isPdf(f) ? new Blob([f], { type: 'application/pdf' }) : compressImage(f));

/** Chek rasmini kichraytiradi (tez yuklansin). O'qib bo'lmasa — asl fayl qaytadi. */
export async function compressImage(file: File, max = 1600): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = url;
    });
    // Uzun skrinshot matni o'qilsin: eni 1080 dan kam bo'lib ketmasin
    const k = Math.min(1, Math.max(max / Math.max(img.width, img.height), 1080 / img.width));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.width * k);
    canvas.height = Math.round(img.height * k);
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
    return blob || file;
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(url);
  }
}
