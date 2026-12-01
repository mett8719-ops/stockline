import apiClient from "@/core/api/client.js";
import {
  validateSupplierDetailResponse,
  validateSupplierListResponse,
  validateSupplierPurchaseResponse,
} from "./schemas.js";

export async function fetchSuppliers({ page, q, signal }) {
  const params = { page, limit: 10 };
  if (q) params.q = q;

  const { data: response } = await apiClient.get("/suppliers", {
    params,
    signal,
  });

  return validateSupplierListResponse(response?.data, response?.meta);
}

export async function fetchSupplier(supplierId, { signal } = {}) {
  const { data: response } = await apiClient.get(
    `/suppliers/${encodeURIComponent(supplierId)}`,
    { signal },
  );
  return validateSupplierDetailResponse(response?.data);
}

export async function createSupplierPurchase({ supplierId, purchase }) {
  const { data: response } = await apiClient.post(
    `/suppliers/${encodeURIComponent(supplierId)}/purchases`,
    purchase,
  );
  return validateSupplierPurchaseResponse(response?.data);
}
