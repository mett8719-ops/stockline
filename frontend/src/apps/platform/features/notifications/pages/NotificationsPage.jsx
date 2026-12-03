import { useState } from "react";
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  CreditCard,
  Megaphone,
  ShieldAlert,
  UserPlus,
} from "lucide-react";
import BroadcastNotificationModal from "../components/BroadcastNotificationModal.jsx";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from "../hooks.js";
import {
  formatRelativeNotificationTime,
  NOTIFICATION_CATEGORY_TABS,
} from "../schemas.js";

function CategoryIcon({ categorie }) {
  const styles = {
    compte: { Icon: UserPlus, cls: "bg-platform-50 text-platform-600" },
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

export default function NotificationsPage() {
  const [categorie, setCategorie] = useState("");
  const [broadcastOpen, setBroadcastOpen] = useState(false);
  const [banner, setBanner] = useState(null);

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
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Centre de notifications</h1>
          <p className="mt-0.5 text-sm text-slate-500">{nonLues} non lues</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setBroadcastOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-platform-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-platform-700"
          >
            <Megaphone className="h-4 w-4" />
            Diffuser une alerte (Broadcast)
          </button>

          <button
            type="button"
            disabled={nonLues === 0 || markAllMutation.isPending}
            onClick={() => markAllMutation.mutate()}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-platform-600 hover:text-platform-700 disabled:opacity-40"
          >
            <CheckCheck className="h-4 w-4" />
            Tout marquer comme lu
          </button>
        </div>
      </div>

      {banner && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {banner}
        </div>
      )}

      {/* Category tabs */}
      <div className="flex flex-wrap gap-2">
        {NOTIFICATION_CATEGORY_TABS.map((tab) => {
          const count = tab.key ? (compteurs[tab.key]?.total ?? 0) : totalAll;
          const active = categorie === tab.key;
          return (
            <button
              key={tab.key || "all"}
              type="button"
              onClick={() => setCategorie(tab.key)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition ${
                active
                  ? "bg-platform-600 text-white shadow-sm"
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

      {/* Notification list */}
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
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-slate-900">{notif.titre}</p>
                    {notif.meta?.broadcast && (
                      <span className="rounded-full bg-platform-100 px-2 py-0.5 text-[10px] font-semibold text-platform-700">
                        Broadcast
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-sm text-slate-500">{notif.message}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2.5">
                  <span className="text-xs text-slate-400">
                    {formatRelativeNotificationTime(notif.createdAt)}
                  </span>
                  {!notif.lu && (
                    <span className="h-2.5 w-2.5 rounded-full bg-platform-600" />
                  )}
                </div>
              </button>
            );
          })
        )}
      </div>

      <BroadcastNotificationModal
        open={broadcastOpen}
        onClose={() => setBroadcastOpen(false)}
        onSuccess={(count) =>
          setBanner(
            `Notification broadcast envoyée avec succès à ${count} compte(s) utilisateur(s).`,
          )
        }
      />
    </div>
  );
}
