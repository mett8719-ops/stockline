import { useState } from "react";
import {
  AlertTriangle,
  Bell,
  Briefcase,
  CheckCheck,
  CreditCard,
  ShieldAlert,
  UserPlus,
} from "lucide-react";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from "@/apps/platform/features/notifications/hooks.js";
import { formatRelativeNotificationTime } from "@/apps/platform/features/notifications/schemas.js";

const BOUTIQUE_NOTIFICATION_TABS = [
  { key: "", label: "Toutes" },
  { key: "metier", label: "Boutique" },
  { key: "facturation", label: "Facturation" },
  { key: "systeme", label: "Système & Pannes" },
  { key: "securite", label: "Sécurité" },
];

function CategoryIcon({ categorie }) {
  const styles = {
    metier: { Icon: Briefcase, cls: "bg-brand-50 text-brand-600" },
    compte: { Icon: UserPlus, cls: "bg-brand-50 text-brand-600" },
    facturation: { Icon: CreditCard, cls: "bg-red-50 text-red-500" },
    securite: { Icon: ShieldAlert, cls: "bg-red-50 text-red-500" },
    systeme: { Icon: AlertTriangle, cls: "bg-amber-50 text-amber-600" },
  };
  const { Icon, cls } = styles[categorie] ?? { Icon: Bell, cls: "bg-slate-100 text-slate-500" };
  return (
    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${cls}`}>
      <Icon className="h-5 w-5" />
    </div>
  );
}

export default function BoutiqueNotificationsPage() {
  const [categorie, setCategorie] = useState("");

  const { data, isLoading } = useNotifications({
    limit: 50,
    categorie: categorie || undefined,
  });

  const markOneMutation = useMarkNotificationRead();
  const markAllMutation = useMarkAllNotificationsRead();

  const payload = data?.data ?? data ?? {};
  const notifications = payload.notifications ?? [];
  const nonLues = payload.nonLues ?? 0;
  const compteurs = payload.compteurs ?? {};

  const totalAll = Object.values(compteurs).reduce((sum, c) => sum + (c?.total ?? 0), 0);

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
          <p className="mt-0.5 text-sm text-slate-500">{nonLues} non lues</p>
        </div>

        <button
          type="button"
          disabled={nonLues === 0 || markAllMutation.isPending}
          onClick={() => markAllMutation.mutate()}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:text-brand-700 disabled:opacity-40"
        >
          <CheckCheck className="h-4 w-4" />
          Tout marquer comme lu
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {BOUTIQUE_NOTIFICATION_TABS.map((tab) => {
          const count = tab.key ? (compteurs[tab.key]?.total ?? 0) : totalAll;
          const active = categorie === tab.key;
          return (
            <button
              key={tab.key || "all"}
              type="button"
              onClick={() => setCategorie(tab.key)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition ${
                active
                  ? "bg-brand-600 text-white shadow-sm"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                  active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 bg-white shadow-sm">
        {isLoading ? (
          <p className="p-8 text-center text-sm text-slate-400">
            Chargement des notifications...
          </p>
        ) : notifications.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-400">
            Aucune notification dans cette catégorie.
          </p>
        ) : (
          notifications.map((notif) => {
            const id = notif._id ?? notif.id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  if (!notif.lu) markOneMutation.mutate(id);
                }}
                className={`flex w-full items-start gap-4 p-4 text-left transition hover:bg-slate-50/70 ${
                  !notif.lu ? "bg-amber-50/20" : ""
                }`}
              >
                <CategoryIcon categorie={notif.categorie} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-slate-900">{notif.titre}</p>
                    {notif.meta?.broadcast && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                        Annonce plateforme
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-sm text-slate-500">{notif.message}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2.5">
                  <span className="text-xs text-slate-400">
                    {formatRelativeNotificationTime(notif.createdAt)}
                  </span>
                  {!notif.lu && <span className="h-2.5 w-2.5 rounded-full bg-brand-600" />}
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
