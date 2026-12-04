import { Bell } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useNotifications } from "@/apps/platform/features/notifications/hooks.js";

export default function NotificationBell() {
  const navigate = useNavigate();
  const { data } = useNotifications({ limit: 1 });
  const payload = data?.data ?? data ?? {};
  const unread = Number(payload.nonLues ?? 0);

  return (
    <button
      aria-label={unread > 0 ? `Notifications (${unread} non lues)` : "Notifications"}
      className="relative rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
      onClick={() => navigate("/notifications")}
      title="Notifications"
      type="button"
    >
      <Bell aria-hidden="true" className="h-5 w-5" />
      {unread > 0 && (
        <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </button>
  );
}
