export const LABEL_REGEX = /^[A-Za-zÀ-ÖØ-öø-ÿ0-9][A-Za-zÀ-ÖØ-öø-ÿ0-9\s'()\-/.,]*$/;

export function normalizeLabel(value) {
  const cleaned = String(value ?? "").trim().replace(/\s+/g, " ");
  if (!cleaned) return "";
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

export function validateLabel(value, fieldLabel = "Ce champ", maxLen = 60) {
  const normalized = normalizeLabel(value);
  if (!normalized) {
    return `${fieldLabel} est obligatoire.`;
  }
  if (normalized.length > maxLen) {
    return `${fieldLabel} ne doit pas dépasser ${maxLen} caractères.`;
  }
  if (!LABEL_REGEX.test(normalized)) {
    return `${fieldLabel} contient des caractères non autorisés.`;
  }
  return null;
}

export function findExistingLabel(items = [], candidate = "") {
  const target = normalizeLabel(candidate).toLowerCase();
  if (!target) return null;
  return items.find((item) => (item?.nom ?? "").trim().toLowerCase() === target) ?? null;
}
