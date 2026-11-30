const MONTHS_FR = [
  "Jan", "Fév", "Mar", "Avr", "Mai", "Jun",
  "Jul", "Aoû", "Sep", "Oct", "Nov", "Déc",
];

/**
 * Parse a "YYYY-MM" or Date-like mois string into a short FR label.
 */
function parseMoisLabel(mois) {
  if (!mois) return "";
  // "2023-07" → "Jul"
  const match = String(mois).match(/(\d{4})-(\d{2})/);
  if (match) {
    const idx = parseInt(match[2], 10) - 1;
    return MONTHS_FR[idx] ?? mois;
  }
  return String(mois);
}

/**
 * Format MRR evolution data for Recharts LineChart.
 * Input: [{ mois: "2023-07", montant: 2000000 }, ...]
 * Output: [{ mois: "Jul", montant: 2000000 }, ...]
 */
export function formatMrrEvolution(data = []) {
  return data.map((item) => ({
    mois: parseMoisLabel(item.mois),
    montant: Number(item.montant) || 0,
  }));
}

/**
 * Format tenant growth data for Recharts LineChart.
 * Input: [{ mois: "2023-07", nouvelles: 120, totalActifs: 740 }, ...]
 * Output: [{ mois: "Jul", nouvelles: 120, totalActifs: 740 }, ...]
 */
export function formatTenantGrowth(data = []) {
  return data.map((item) => ({
    mois: parseMoisLabel(item.mois),
    nouvelles: Number(item.nouvelles) || 0,
    totalActifs: Number(item.totalActifs) || 0,
  }));
}

/**
 * Returns a Tailwind-compatible color class for the activity dot.
 */
export function formatActivityDot(action = "") {
  if (action === "billing.paid") return "bg-green-500";
  if (action === "signup.approved") return "bg-green-500";
  if (action === "signup.pending" || action === "signup.requested") return "bg-orange-400";
  if (
    action === "shop.frozen" ||
    action === "shop.banned" ||
    action === "shop.suspended"
  )
    return "bg-red-500";
  return "bg-orange-400";
}

/**
 * Returns a human-readable relative time string in French.
 */
export function formatActivityTime(createdAt) {
  if (!createdAt) return "";
  const now = Date.now();
  const diff = now - new Date(createdAt).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "À l'instant";
  if (minutes < 60) return `Il y a ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Il y a ${hours}h`;
  const days = Math.floor(hours / 24);
  return `Il y a ${days}j`;
}

/**
 * Format MRR value for Y-axis ticks (millions).
 */
export function formatMrrTick(value) {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(0)}K`;
  return String(value);
}

/**
 * Compute the percentage growth label for MRR chart badge.
 * Input: array of { montant }
 * Output: "+153% en 6 mois" style string
 */
export function computeMrrGrowthLabel(data = []) {
  if (data.length < 2) return null;
  const first = data[0].montant;
  const last = data[data.length - 1].montant;
  if (!first) return null;
  const pct = Math.round(((last - first) / first) * 100);
  const months = data.length - 1;
  return `+${pct}% en ${months} mois`;
}
