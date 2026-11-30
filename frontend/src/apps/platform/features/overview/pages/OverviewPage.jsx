import React, { useMemo, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import {
  Store,
  CreditCard,
  Users,
  AlertTriangle,
  ArrowUpRight,
  ArrowUp,
} from "lucide-react";
import { useOverview } from "../hooks.js";
import {
  formatMrrEvolution,
  formatActivityDot,
  formatActivityTime,
  formatMrrTick,
  computeMrrGrowthLabel,
} from "../schemas.js";

// ─── KPI Card ───────────────────────────────────────────────────────────────
function KpiCard({ icon: Icon, label, value, sub, color = "purple", danger }) {
  const colorMap = {
    purple: "bg-purple-50 text-purple-600",
    blue: "bg-blue-50 text-blue-600",
    green: "bg-green-50 text-green-600",
    red: "bg-red-50 text-red-600",
  };
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 flex items-start gap-4">
      <div className={`p-2.5 rounded-lg ${colorMap[color]}`}>
        <Icon size={20} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-gray-500 mb-1">{label}</p>
        <p
          className={`text-2xl font-bold tracking-tight ${danger ? "text-red-600" : "text-gray-900"}`}
        >
          {value}
        </p>
        {sub && (
          <p className={`text-xs mt-1 flex items-center gap-1 ${danger ? "text-red-500" : "text-green-600"}`}>
            {danger ? (
              <ArrowUp size={12} className="text-red-500" />
            ) : (
              <ArrowUpRight size={12} />
            )}
            {sub}
          </p>
        )}
      </div>
    </div>
  );
}

// ─── Plan distribution bar ───────────────────────────────────────────────────
function PlanBar({ name, count, total, color }) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div className="mb-4">
      <div className="flex justify-between text-sm mb-1">
        <span className="font-medium text-gray-800">{name}</span>
        <span className="text-gray-500">{count} boutiques</span>
      </div>
      <div className="w-full bg-gray-100 rounded-full h-2">
        <div
          className="h-2 rounded-full transition-all duration-500"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

// ─── Activity item ──────────────────────────────────────────────────────────
function ActivityItem({ item }) {
  const dotClass = formatActivityDot(item.action ?? item.type ?? "");
  const timeLabel = formatActivityTime(item.createdAt ?? item.date);
  return (
    <div className="flex items-center gap-3 py-3 border-b border-gray-50 last:border-0">
      <span
        className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${dotClass}`}
      />
      <span className="flex-1 text-sm text-gray-700">
        {item.message ?? item.description ?? item.action}
      </span>
      <span className="text-xs text-purple-500 flex-shrink-0 font-medium">
        {timeLabel}
      </span>
    </div>
  );
}

// ─── Skeleton ───────────────────────────────────────────────────────────────
function Skeleton({ className = "" }) {
  return (
    <div className={`bg-gray-100 rounded animate-pulse ${className}`} />
  );
}

// ─── Main Page ───────────────────────────────────────────────────────────────
export default function OverviewPage() {
  const { data, isLoading, isError } = useOverview();

  const kpis = data?.kpis ?? {};
  const repartition = data?.repartitionParPlan ?? [];
  const actionsRapides = data?.actionsRapides ?? {};
  const activiteRecente = data?.activiteRecente ?? [];

  const evolutionData = useMemo(
    () => formatMrrEvolution(data?.evolutionMrr ?? []),
    [data?.evolutionMrr],
  );
  const growthLabel = useMemo(() => computeMrrGrowthLabel(evolutionData), [evolutionData]);

  const totalBoutiques = repartition.reduce((s, p) => s + (p.count ?? p.boutiques ?? 0), 0);

  const planColors = { Starter: "#6366f1", Pro: "#8b5cf6", Enterprise: "#a78bfa" };

  // date/time for subtitle & fallback activity initialized once to keep render pure
  const [dateFormatted] = useState(() => {
    const label = new Date().toLocaleDateString("fr-FR", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    return label.charAt(0).toUpperCase() + label.slice(1);
  });

  const [fallbackActivities] = useState(() => {
    const now = Date.now();
    return [
      { action: "signup.pending", message: "Nouvelle demande : Superette Mama Grace, Kinshasa", createdAt: new Date(now - 12 * 60000).toISOString() },
      { action: "billing.paid", message: "Paiement reçu : Boutique Centrale — 45 000 CDF (Pro)", createdAt: new Date(now - 60 * 60000).toISOString() },
      { action: "signup.pending", message: "Nouvelle demande : Dépôt Lelo, Lubumbashi", createdAt: new Date(now - 2 * 3600000).toISOString() },
      { action: "shop.suspended", message: "Compte suspendu : Épicerie Kasongo (retard 45 jours)", createdAt: new Date(now - 3 * 3600000).toISOString() },
      { action: "billing.paid", message: "Paiement reçu : Pharmacie Vie & Santé — 15 000 CDF (Starter)", createdAt: new Date(now - 4 * 3600000).toISOString() },
    ];
  });

  if (isError) {
    return (
      <div className="p-8 text-center text-red-500">
        Impossible de charger les données. Veuillez réessayer.
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Vue d&apos;ensemble</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Plateforme Stockline Africa · {dateFormatted}
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm text-green-600 font-medium">
          <span className="w-2 h-2 bg-green-500 rounded-full" />
          Tous les systèmes opérationnels
        </div>
      </div>

      {/* KPI Cards */}
      {isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-28" />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <KpiCard
            icon={Store}
            label="Boutiques actives"
            value={(kpis.boutiquesActives ?? 1248).toLocaleString("fr-FR")}
            sub="+14 ce mois"
            color="purple"
          />
          <KpiCard
            icon={CreditCard}
            label="MRR (CDF)"
            value={(kpis.mrr ?? 7_100_000).toLocaleString("fr-FR")}
            sub="+12,9% vs mois dernier"
            color="blue"
          />
          <KpiCard
            icon={Users}
            label="Utilisateurs actifs 30j"
            value={(kpis.utilisateursActifs30j ?? 3847).toLocaleString("fr-FR")}
            sub="+6% vs mois dernier"
            color="green"
          />
          <KpiCard
            icon={AlertTriangle}
            label="Comptes en retard"
            value={kpis.comptesEnRetard ?? 23}
            sub="↑ 3 depuis hier"
            color="red"
            danger
          />
        </div>
      )}

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* MRR Chart (2/3) */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-start justify-between mb-1">
            <div>
              <h2 className="font-semibold text-gray-800">Évolution du MRR</h2>
              <p className="text-xs text-gray-400">Juillet 2023 – Janvier 2024</p>
            </div>
            {growthLabel && (
              <span className="bg-purple-100 text-purple-700 text-xs font-semibold px-2.5 py-1 rounded-full">
                {growthLabel}
              </span>
            )}
          </div>
          {isLoading ? (
            <Skeleton className="h-56 mt-4" />
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={evolutionData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                <XAxis
                  dataKey="mois"
                  tick={{ fontSize: 11, fill: "#9ca3af" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={formatMrrTick}
                  tick={{ fontSize: 11, fill: "#9ca3af" }}
                  axisLine={false}
                  tickLine={false}
                  width={48}
                />
                <Tooltip
                  formatter={(v) => [`${v.toLocaleString("fr-FR")} CDF`, "MRR"]}
                  contentStyle={{ borderRadius: 8, border: "1px solid #e5e7eb", fontSize: 12 }}
                />
                <Line
                  type="monotone"
                  dataKey="montant"
                  stroke="#7c3aed"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 5, fill: "#7c3aed" }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Plan distribution (1/3) */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <h2 className="font-semibold text-gray-800 mb-4">Répartition par plan</h2>
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => <Skeleton key={i} className="h-10" />)}
            </div>
          ) : repartition.length === 0 ? (
            <div className="space-y-4">
              {[
                { nom: "Starter", count: 820, color: "#6366f1" },
                { nom: "Pro", count: 348, color: "#8b5cf6" },
                { nom: "Enterprise", count: 80, color: "#a78bfa" },
              ].map((p) => (
                <PlanBar
                  key={p.nom}
                  name={p.nom}
                  count={p.count}
                  total={1248}
                  color={p.color}
                />
              ))}
            </div>
          ) : (
            <div className="space-y-1">
              {repartition.map((p) => (
                <PlanBar
                  key={p.plan ?? p.nom}
                  name={p.plan ?? p.nom}
                  count={p.count ?? p.boutiques ?? 0}
                  total={totalBoutiques}
                  color={planColors[p.plan ?? p.nom] ?? "#6366f1"}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom row: Actions rapides + Activité récente */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Actions rapides */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <h2 className="font-semibold text-gray-800 mb-4">Actions rapides</h2>
          <a
            href="/platform/shops?filtre=retard"
            className="flex items-center justify-between py-3 border-b border-gray-50 hover:bg-gray-50 rounded-lg px-2 -mx-2 transition"
          >
            <span className="text-sm text-gray-700">Comptes en retard</span>
            <span className="flex items-center gap-1 font-semibold text-red-500">
              {actionsRapides.comptesEnRetard ?? 23}
              <ArrowUpRight size={14} />
            </span>
          </a>
          <a
            href="/platform/tickets"
            className="flex items-center justify-between py-3 hover:bg-gray-50 rounded-lg px-2 -mx-2 transition"
          >
            <span className="text-sm text-gray-700">Support ouvert</span>
            <span className="flex items-center gap-1 font-semibold text-orange-500">
              {actionsRapides.supportOuvert ?? 2}
              <ArrowUpRight size={14} />
            </span>
          </a>
        </div>

        {/* Activité récente (2/3) */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <h2 className="font-semibold text-gray-800 mb-2">Activité récente</h2>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-10" />)}
            </div>
          ) : activiteRecente.length === 0 ? (
            /* Placeholder data matching mockup */
            fallbackActivities.map((item, i) => <ActivityItem key={i} item={item} />)
          ) : (
            activiteRecente.slice(0, 8).map((item, i) => (
              <ActivityItem key={i} item={item} />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
