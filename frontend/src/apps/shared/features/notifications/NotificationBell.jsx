import { useEffect, useRef, useState } from "react";
import { Bell, Check, ChevronRight } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import Button from "@/components/ui/Button.jsx";
import Skeleton from "@/components/ui/Skeleton.jsx";
import { parseApiError } from "@/core/api/errors.js";
import { formatRelative } from "@/core/utils/formatDate.js";
import { useNotifications, useMarkNotificationRead } from "@/apps/platform/features/notifications/hooks.js";
import { getSafeNotificationPath, notificationCategories } from "./schemas.js";
import { useNotificationRealtime } from "./hooks.js";

function BellListSkeleton() {
  return (
    <div aria-label="Chargement des notifications" className="space-y-3 p-4">
      {Array.from({ length: 3 }, (_, index) => (
        <Skeleton className="h-16 w-full" key={index} />
      ))}
    </div>
  );
}

export default function NotificationBell() {
  const [openPath, setOpenPath] = useState(null);
  const rootRef = useRef(null);
  const location = useLocation();
  const isOpen = openPath === location.pathname;
  const centerPath = location.pathname.startsWith("/platform/")
    ? "/platform/notifications"
    : "/notifications";
  const notificationsQuery = useNotifications({ page: 1, limit: 5 });
  const markReadMutation = useMarkNotificationRead();
  useNotificationRealtime();

  const response = notificationsQuery.data;
  const data = response?.data ?? response ?? {};
  const notifications = Array.isArray(data.notifications) ? data.notifications : [];
  const unreadCount = Number(data.nonLues ?? 0);
  const queryError = notificationsQuery.error
    ? parseApiError(notificationsQuery.error).message
    : "";
  const mutationError = markReadMutation.error
    ? parseApiError(markReadMutation.error).message
    : "";

  useEffect(() => {
    if (!isOpen) return undefined;

    function handlePointerDown(event) {
      if (!rootRef.current?.contains(event.target)) setOpenPath(null);
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") setOpenPath(null);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div className="relative" ref={rootRef}>
      <button
        aria-controls="notification-bell-panel"
        aria-expanded={isOpen}
        aria-label={
          unreadCount
            ? `Notifications, ${unreadCount} non lue${unreadCount === 1 ? "" : "s"}`
            : "Notifications"
        }
        className="relative rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
        onClick={() =>
          setOpenPath((path) =>
            path === location.pathname ? null : location.pathname,
          )
        }
        title="Notifications"
        type="button"
      >
        <Bell aria-hidden="true" className="h-5 w-5" />
        {unreadCount > 0 && (
          <span
            aria-live="polite"
            className="absolute -right-1 -top-1 min-w-5 rounded-full bg-red-600 px-1 text-center text-[10px] font-bold leading-5 text-white"
          >
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <section
          aria-label="Notifications récentes"
          className="absolute right-0 top-full z-[90] mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
          id="notification-bell-panel"
        >
          <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Notifications</h2>
              <p className="text-xs text-slate-500">
                {unreadCount} non lue{unreadCount === 1 ? "" : "s"}
              </p>
            </div>
            <Link
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:text-brand-900 focus:outline-none focus:underline"
              onClick={() => setOpenPath(null)}
              to={centerPath}
            >
              Tout voir
              <ChevronRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </header>

          {mutationError && (
            <p
              aria-live="assertive"
              className="border-b border-red-100 bg-red-50 px-4 py-2 text-xs text-red-700"
              role="alert"
            >
              {mutationError}
            </p>
          )}

          {notificationsQuery.isError && !response ? (
            <div className="p-4">
              <p className="text-sm text-red-700" role="alert">{queryError}</p>
              <Button
                className="mt-3 min-h-9 px-3 py-1.5 text-xs"
                onClick={() => notificationsQuery.refetch()}
                variant="secondary"
              >
                Réessayer
              </Button>
            </div>
          ) : notificationsQuery.isPending ? (
            <BellListSkeleton />
          ) : notifications.length === 0 ? (
            <p className="px-4 py-7 text-center text-sm text-slate-500">
              Aucune notification pour le moment.
            </p>
          ) : (
            <ul className="max-h-[min(70vh,28rem)] divide-y divide-slate-100 overflow-y-auto">
              {notifications.map((notification) => {
                const notificationId = notification._id ?? notification.id;
                const safePath = getSafeNotificationPath(notification.lien);
                const content = (
                  <span className="flex min-w-0 flex-1 items-start gap-2">
                    {!notification.lu && (
                      <span
                        aria-label="Non lue"
                        className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-600"
                      />
                    )}
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-slate-800">
                        {notification.titre}
                      </span>
                      <span className="mt-0.5 line-clamp-2 block text-xs leading-5 text-slate-500">
                        {notification.message}
                      </span>
                      <span className="mt-1 block text-[11px] text-slate-400">
                        {notificationCategories[notification.categorie] ?? "Notification"}
                        {notification.createdAt && ` · ${formatRelative(notification.createdAt)}`}
                      </span>
                    </span>
                  </span>
                );

                return (
                  <li className="flex items-start gap-2 px-4 py-3" key={notificationId}>
                    {safePath ? (
                      <Link
                        className="flex min-w-0 flex-1 rounded-md text-left focus:outline-none focus:ring-2 focus:ring-brand-300"
                        onClick={() => setOpenPath(null)}
                        to={safePath}
                      >
                        {content}
                      </Link>
                    ) : (
                      <div className="flex min-w-0 flex-1">{content}</div>
                    )}
                    {!notification.lu && (
                      <button
                        aria-label={`Marquer « ${notification.titre} » comme lue`}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-emerald-50 hover:text-emerald-700 focus:outline-none focus:ring-2 focus:ring-brand-300 disabled:opacity-50"
                        disabled={
                          markReadMutation.isPending &&
                          markReadMutation.variables === notificationId
                        }
                        onClick={() => markReadMutation.mutate(notificationId)}
                        title="Marquer comme lue"
                        type="button"
                      >
                        <Check aria-hidden="true" className="h-4 w-4" />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
