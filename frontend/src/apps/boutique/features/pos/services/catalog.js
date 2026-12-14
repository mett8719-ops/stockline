import { normalizeBarcode } from "./scanner.js";

export const ALL_CATEGORIES = "Tous";

/** Produit renvoyé par `GET /products` → produit utilisable par la caisse. */
export function normalizePosProduct(raw) {
  const id = raw?.id ?? raw?._id;

  return {
    id: typeof id === "string" ? id : String(id ?? ""),
    name: raw?.nom ?? "Produit",
    price: Number(raw?.prixVente ?? 0),
    stock: Number(raw?.stockActuel ?? 0),
    category: raw?.categorieNom || "Sans catégorie",
    unit: raw?.unite ?? "",
    barcode: raw?.codeBarre ?? "",
    sku: raw?.sku ?? "",
    lowStockThreshold: Number(raw?.seuilAlerte ?? 0),
  };
}

export function getPosCategories(products) {
  const names = [...new Set(products.map((product) => product.category))].sort((a, b) =>
    a.localeCompare(b, "fr"),
  );
  return [ALL_CATEGORIES, ...names];
}

export function filterPosProducts(products, { category = ALL_CATEGORIES, query = "" } = {}) {
  const needle = query.trim().toLowerCase();
  const codeNeedle = normalizeBarcode(query);

  return products.filter((product) => {
    if (category !== ALL_CATEGORIES && product.category !== category) {
      return false;
    }

    if (!needle) {
      return true;
    }

    return (
      product.name.toLowerCase().includes(needle) ||
      product.category.toLowerCase().includes(needle) ||
      product.sku.toLowerCase().includes(needle) ||
      (codeNeedle.length > 0 && normalizeBarcode(product.barcode).includes(codeNeedle))
    );
  });
}

export function isOutOfStock(product) {
  return !(Number(product?.stock) > 0);
}

export function isLowStock(product) {
  const threshold = Number(product?.lowStockThreshold ?? 0);
  return !isOutOfStock(product) && threshold > 0 && product.stock <= threshold;
}
