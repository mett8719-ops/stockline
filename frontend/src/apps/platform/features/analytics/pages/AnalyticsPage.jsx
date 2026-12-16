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
import { ArrowRight, Compass, ShieldCheck, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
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

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function AnalyticsPage() {
  const navigate = useNavigate();
  const [jours, setJours] = useState(30);
  const [roadmapOpen, setRoadmapOpen] = useState(false);
  const { data, isLoading } = useAnalytics(jours);

  const growthData = useMemo(() => {
    const raw = data?.croissanceTenants;
    return raw?.length ? formatTenantGrowth(raw) : [];
  }, [data?.croissanceTenants]);

  const modulesData = useMemo(() => {
    const raw = data?.modulesLesPlusUtilises;
    return raw?.length ? raw : [];
  }, [data?.modulesLesPlusUtilises]);

  const adoptionData = useMemo(() => {
    const raw = data?.adoptionParPlan;
    return raw?.length ? raw : [];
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
        ) : growthData.length === 0 ? (
          <p className="py-10 text-center text-sm text-gray-400">
            Aucune donnée de croissance disponible pour le moment.
          </p>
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
              <button
                type="button"
                onClick={() => setRoadmapOpen(true)}
                className="font-medium text-purple-600 underline-offset-2 hover:text-purple-700 hover:underline"
              >
                Orienter la feuille de route produit
              </button>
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
        ) : modulesData.length === 0 ? (
          <p className="py-10 text-center text-sm text-gray-400">
            Aucune session enregistrée sur les {jours} derniers jours.
          </p>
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
        ) : adoptionData.length === 0 ? (
          <p className="py-10 text-center text-sm text-gray-400">
            Aucune donnée d&apos;adoption par plan disponible.
          </p>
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

      {roadmapOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="roadmap-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-100 text-purple-700">
                  <Compass aria-hidden="true" size={18} />
                </span>
                <div>
                  <h2 id="roadmap-modal-title" className="text-lg font-bold text-slate-900">
                    Priorités de la feuille de route
                  </h2>
                  <p className="text-xs text-slate-500">
                    Basées sur l&apos;usage réel sur {jours} jours (données anonymisées)
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Fermer"
                onClick={() => setRoadmapOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X aria-hidden="true" size={18} />
              </button>
            </div>

            <div className="mt-5 space-y-2.5">
              {modulesData.slice(0, 5).map((mod, idx) => (
                <div
                  key={mod._id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-purple-600 text-xs font-bold text-white">
                      {idx + 1}
                    </span>
                    <span className="text-sm font-semibold capitalize text-slate-800">
                      {mod._id}
                    </span>
                  </div>
                  <span className="text-xs font-medium text-purple-700">
                    {(mod.sessions ?? 0).toLocaleString("fr-FR")} sessions
                  </span>
                </div>
              ))}
              {modulesData.length === 0 && (
                <p className="py-4 text-center text-sm text-slate-400">
                  Aucune donnée d&apos;usage sur cette période.
                </p>
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setRoadmapOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Fermer
              </button>
              <button
                type="button"
                onClick={() => {
                  setRoadmapOpen(false);
                  navigate("/platform/feature-flags");
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-purple-600 px-4 py-2 text-sm font-semibold text-white hover:bg-purple-700"
              >
                Gérer les Feature Flags
                <ArrowRight aria-hidden="true" size={15} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
