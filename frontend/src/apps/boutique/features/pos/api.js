import apiClient from "@/core/api/client.js";
import { normalizePosProduct } from "./services/catalog.js";
import { validateSaleDetail, validateSalesListResponse } from "./schemas.js";

const isSalePayload = (value) => value && typeof value === "object" && !Array.isArray(value);

export async function getSales({ page = 1, limit = 10, from, to, statut, q } = {}) {
  const params = { page, limit };

  if (from) params.from = from;
  if (to) params.to = to;
  if (statut) params.statut = statut;
  if (q) params.q = q;

  const response = await apiClient.get("/sales", { params });
  return validateSalesListResponse(response.data?.data, response.data?.meta);
}

export async function getSale(id) {
  const response = await apiClient.get(`/sales/${encodeURIComponent(id)}`);
  return validateSaleDetail(response.data?.data);
}

export async function cancelSale(id, motif) {
  const response = await apiClient.post(`/sales/${encodeURIComponent(id)}/cancel`, { motif });
  const salePayload = response.data?.data?.vente ?? response.data?.data;

  if (!isSalePayload(salePayload)) {
    throw new TypeError("La réponse d’annulation de vente est invalide.");
  }

  return validateSaleDetail(salePayload);
}

const CATALOG_PAGE_SIZE = 100;
const CATALOG_MAX_PAGES = 30;

/**
 * Charge tout le catalogue actif pour la caisse (pages de 100, plafonné à
 * 3 000 produits). La recherche et les filtres se font ensuite en local pour
 * rester instantanés pendant la vente.
 */
export async function fetchPosCatalog({ signal } = {}) {
  const products = [];
  let page = 1;
  let totalPages = 1;

  do {
    const response = await apiClient.get("/products", {
      params: { page, limit: CATALOG_PAGE_SIZE },
      signal,
    });
    const rows = response.data?.data;

    if (!Array.isArray(rows)) {
      throw new TypeError("La réponse du catalogue produits est invalide.");
    }

    products.push(...rows.map(normalizePosProduct));
    totalPages = Number(response.data?.meta?.totalPages ?? 1);
    page += 1;
  } while (page <= totalPages && page <= CATALOG_MAX_PAGES);

  return products.filter((product) => product.id);
}
