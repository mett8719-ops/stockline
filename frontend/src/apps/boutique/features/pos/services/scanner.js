export function normalizeBarcode(value) {
  return String(value ?? "")
    .trim()
    .replace(/\s+/g, "")
    .toLowerCase();
}

/**
 * Le scan caméra repose sur BarcodeDetector (Chrome Android). Sans lui, la
 * caméra s'ouvrirait sans jamais rien lire : on propose alors la saisie
 * manuelle uniquement.
 */
export function supportsCameraScanning() {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return false;
  }

  return Boolean(
    "BarcodeDetector" in window &&
      navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === "function",
  );
}

export function findProductByBarcode(products, value) {
  const normalized = normalizeBarcode(value);

  if (!Array.isArray(products) || normalized.length === 0) {
    return undefined;
  }

  return products.find((product) =>
    [product?.barcode, product?.sku].some(
      (code) => code && normalizeBarcode(code) === normalized,
    ),
  );
}
