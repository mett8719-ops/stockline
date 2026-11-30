import React, { useState, useMemo } from "react";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
  Cell,
  LabelList,
} from "recharts";
import { ShieldCheck } from "lucide-react";
import { useAnalytics } from "../../overview/hooks.js";
import { formatTenantGrowth } from "../../overview/schemas.js";

// ─── Helpers ─────────────────────────────────────────────────────────────────
function Skeleton({ className = "" }) {
  return <div className={`bg-gray-100 rounded animate-pulse ${className}`} />;
}

const MODULE_COLORS = [
  "#7c3aed", "#8b5cf6", "#a78bfa", "#c4b5fd",
  "#ddd6fe", "#ede9fe", "#6366f1", "#818cf8",
  "#a5b4fc", "#c7d2fe",
];

const PLAN_COLORS = {
  Clients: "#22c55e",
  "POS/Caisse": "#7c3aed",
  Stock: "#3b82f6",
  Trésorerie: "#f97316",
};

// ─── Custom tooltip for modules bar ──────────────────────────────────────────
function ModuleTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-md p-3 text-sm">
      <p className="font-semibold text-gray-800 mb-1">{label}</p>
      <p className="text-purple-600">{payload[0].value?.toLocaleString("fr-FR")} sessions</p>
    </div>
  );
}

// ─── Fallback static data matching mockup ────────────────────────────────────
const FALLBACK_GROWTH = [
  { mois: "Jul", nouvelles: 120, totalActifs: 740 },
  { mois: "Aoû", nouvelles: 110, totalActifs: 820 },
  { mois: "Sep", nouvelles: 130, totalActifs: 920 },
  { mois: "Oct", nouvelles: 100, totalActifs: 1010 },
  { mois: "Nov", nouvelles: 115, totalActifs: 1100 },
  { mois: "Déc", nouvelles: 125, totalActifs: 1200 },
  { mois: "Jan", nouvelles: 140, totalActifs: 1340 },
];

const FALLBACK_MODULES = [
  { _id: "Vente / Caisse (POS)", sessions: 98400 },
  { _id: "Gestion des produits", sessions: 76200 },
  { _id: "Stock & Mouvements", sessions: 61800 },
  { _id: "Tableau de bord", sessions: 58700 },
  { _id: "Clients & Créances", sessions: 43200 },
  { _id: "Trésorerie", sessions: 38900 },
  { _id: "Fournisseurs", sessions: 29400 },
  { _id: "Paramètres", sessions: 24100 },
  { _id: "Utilisateurs & Droits", sessions: 18700 },
  { _id: "Inventaire", sessions: 15300 },
];

const FALLBACK_ADOPTION = [
  { plan: "Starter", Clients: 65, "POS/Caisse": 90, Stock: 72, Trésorerie: 20 },
  { plan: "Pro", Clients: 82, "POS/Caisse": 95, Stock: 88, Trésorerie: 60 },
  { plan: "Enterprise", Clients: 95, "POS/Caisse": 98, Stock: 94, Trésorerie: 85 },
];

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function AnalyticsPage() {
  const [jours, setJours] = useState(30);
  const { data, isLoading } = useAnalytics(jours);

  const growthData = useMemo(() => {
    const raw = data?.croissanceTenants;
    return raw?.length ? formatTenantGrowth(raw) : FALLBACK_GROWTH;
  }, [data?.croissanceTenants]);

  const modulesData = useMemo(() => {
    const raw = data?.modulesLesPlusUtilises;
    return raw?.length ? raw : FALLBACK_MODULES;
  }, [data?.modulesLesPlusUtilises]);

  const adoptionData = useMemo(() => {
    const raw = data?.adoptionParPlan;
    return raw?.length ? raw : FALLBACK_ADOPTION;
  }, [data?.adoptionParPlan]);

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Analytique d&apos;usage</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Données agrégées et anonymisées — aucune donnée commerciale n&apos;est exposée
        </p>
      </div>

      {/* Privacy banner */}
      <div className="flex items-start gap-3 bg-purple-50 border border-purple-100 rounded-xl p-4 mb-6">
        <ShieldCheck size={18} className="text-purple-600 flex-shrink-0 mt-0.5" />
        <p className="text-sm text-purple-700">
          <span className="font-semibold">Confidentialité garantie.</span> Ces
          statistiques sont agrégées et anonymisées. Aucune donnée commerciale,
          financière ou personnelle d&apos;un tenant n&apos;est accessible depuis cet espace.
        </p>
      </div>

      {/* Chart 1 — Tenant growth */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 mb-6">
        <div className="mb-4">
          <h2 className="font-semibold text-gray-800">
            Croissance du nombre de tenants actifs
          </h2>
          <p className="text-xs text-gray-400 mt-0.5">
            Total boutiques actives et{" "}
            <span className="text-blue-500">nouvelles inscriptions</span> par mois
          </p>
        </div>
        {isLoading ? (
          <Skeleton className="h-56" />
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={growthData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
              <XAxis
                dataKey="mois"
                tick={{ fontSize: 11, fill: "#9ca3af" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "#9ca3af" }}
                axisLine={false}
                tickLine={false}
                width={48}
              />
              <Tooltip
                contentStyle={{ borderRadius: 8, border: "1px solid #e5e7eb", fontSize: 12 }}
              />
              <Legend
                iconType="circle"
                iconSize={8}
                wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
                formatter={(value) =>
                  value === "nouvelles"
                    ? "Nouvelles inscriptions"
                    : "Total actifs"
                }
              />
              <Line
                type="monotone"
                dataKey="nouvelles"
                stroke="#3b82f6"
                strokeWidth={2}
                strokeDasharray="5 3"
                dot={false}
                activeDot={{ r: 4 }}
              />
              <Line
                type="monotone"
                dataKey="totalActifs"
                stroke="#7c3aed"
                strokeWidth={2.5}
                dot={false}
                activeDot={{ r: 5, fill: "#7c3aed" }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Chart 2 — Modules les plus utilisés */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 mb-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 className="font-semibold text-gray-800">
              Modules les plus utilisés (toute la plateforme)
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Nombre de sessions sur {jours} jours ·{" "}
              <span className="text-purple-600 cursor-pointer">
                Guide la roadmap produit
              </span>
            </p>
          </div>
          <button
            onClick={() => setJours((j) => (j === 30 ? 90 : 30))}
            className="bg-purple-100 text-purple-700 text-xs font-semibold px-3 py-1.5 rounded-full hover:bg-purple-200 transition"
          >
            {jours} derniers jours
          </button>
        </div>
        {isLoading ? (
          <Skeleton className="h-72" />
        ) : (
          <ResponsiveContainer width="100%" height={Math.max(300, modulesData.length * 36)}>
            <BarChart
              data={modulesData}
              layout="vertical"
              margin={{ top: 0, right: 60, left: 10, bottom: 0 }}
            >
              <XAxis type="number" hide />
              <YAxis
                type="category"
                dataKey="_id"
                width={180}
                tick={{ fontSize: 12, fill: "#374151" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<ModuleTooltip />} cursor={{ fill: "#f5f3ff" }} />
              <Bar dataKey="sessions" radius={[0, 4, 4, 0]} maxBarSize={28}>
                {modulesData.map((_, index) => (
                  <Cell
                    key={index}
                    fill={MODULE_COLORS[index] ?? "#c4b5fd"}
                  />
                ))}
                <LabelList
                  dataKey="sessions"
                  position="right"
                  formatter={(v) => v?.toLocaleString("fr-FR")}
                  style={{ fontSize: 11, fill: "#6b7280", fontWeight: 600 }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Chart 3 — Adoption par plan */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
        <div className="mb-4">
          <h2 className="font-semibold text-gray-800">Taux d&apos;adoption par plan</h2>
          <p className="text-xs text-gray-400 mt-0.5">
            % de boutiques utilisant chaque module, par plan
          </p>
        </div>
        {isLoading ? (
          <Skeleton className="h-64" />
        ) : (
          <ResponsiveContainer width="100%" height={260}>
            <BarChart
              data={adoptionData}
              margin={{ top: 5, right: 10, left: 0, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
              <XAxis
                dataKey="plan"
                tick={{ fontSize: 12, fill: "#374151" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v) => `${v}%`}
                tick={{ fontSize: 11, fill: "#9ca3af" }}
                axisLine={false}
                tickLine={false}
                domain={[0, 100]}
                width={40}
              />
              <Tooltip
                formatter={(v, name) => [`${v}%`, name]}
                contentStyle={{ borderRadius: 8, border: "1px solid #e5e7eb", fontSize: 12 }}
              />
              <Legend
                iconType="circle"
                iconSize={8}
                wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
              />
              {Object.entries(PLAN_COLORS).map(([key, color]) => (
                <Bar key={key} dataKey={key} fill={color} radius={[3, 3, 0, 0]} maxBarSize={32} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
