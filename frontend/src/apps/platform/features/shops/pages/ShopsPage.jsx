import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Download,
  MoreHorizontal,
  Plus,
  Search,
  Settings2,
  Shield,
  Snowflake,
  Store,
  Upload,
  X,
} from "lucide-react";
import { parseApiError } from "@/core/api/errors.js";
import { useAuth } from "@/core/hooks/useAuth.js";
import { useDebounce } from "@/core/hooks/useDebounce.js";
import BanShopModal from "../components/BanShopModal.jsx";
import ChangePlanModal from "../components/ChangePlanModal.jsx";
import FreezeShopModal from "../components/FreezeShopModal.jsx";
import {
  CreateShopModal,
  EditShopModal,
  ImportShopsModal,
} from "../components/ShopAdminModals.jsx";
import {
  useChangeShopPlan,
  useCreateShop,
  useImportShops,
  usePlatformPlans,
  useShops,
  useUpdateShop,
  useUpdateShopStatus,
} from "../hooks.js";
import {
  formatFreezeRemainingLabel,
  formatShopDate,
  getPlanBadgeClass,
  getQuotaBarClass,
  getShopDisplayStatus,
  isShopOverdue,
  shopStatusMeta,
} from "../schemas.js";

function StatusBadge({ displayStatus }) {
  const meta = shopStatusMeta[displayStatus] ?? shopStatusMeta.pending;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.badgeClass}`}
    >
      {displayStatus === "overdue" && (
        <AlertTriangle aria-hidden="true" className="h-3 w-3" />
      )}
      {displayStatus === "frozen" && (
        <Snowflake aria-hidden="true" className="h-3 w-3" />
      )}
      {displayStatus === "banned" && (
        <Ban aria-hidden="true" className="h-3 w-3" />
      )}
      {meta.label}
    </span>
  );
}

export default function ShopsPage() {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === "super_admin";

  const [search, setSearch] = useState("");
  const [statutFilter, setStatutFilter] = useState("");
  const [planFilter, setPlanFilter] = useState("");
  const [page, setPage] = useState(1);
  const [openMenuShopId, setOpenMenuShopId] = useState(null);
  const [freezeShop, setFreezeShop] = useState(null);
  const [banShop, setBanShop] = useState(null);
  const [changePlanShop, setChangePlanShop] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const debouncedSearch = useDebounce(search.trim(), 300);

  const shopsQuery = useShops({
    page,
    limit: 20,
    ...(debouncedSearch ? { q: debouncedSearch } : {}),
    ...(statutFilter ? { statut: statutFilter } : {}),
    ...(planFilter ? { planId: planFilter } : {}),
  });
  const plansQuery = usePlatformPlans();
  const updateStatusMutation = useUpdateShopStatus();
  const changePlanMutation = useChangeShopPlan();
  const createShopMutation = useCreateShop();
  const updateShopMutation = useUpdateShop();
  const importShopsMutation = useImportShops();

  const [createOpen, setCreateOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editShop, setEditShop] = useState(null);

  useEffect(() => {
    if (!openMenuShopId) return undefined;
    function handleKeyDown(event) {
      if (event.key === "Escape") setOpenMenuShopId(null);
    }
    function handleClickOutside(event) {
      if (!event.target.closest("[data-shop-actions]")) {
        setOpenMenuShopId(null);
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [openMenuShopId]);

  const shops = shopsQuery.data?.boutiques ?? [];
  const meta = shopsQuery.data?.meta ?? { page: 1, totalPages: 1, total: 0 };
  const totalCount = meta.total ?? shops.length;
  const activeCount = shops.filter((shop) => shop.statut === "active").length;

  async function handleFreezeConfirm({ dureeHeures, motif }) {
    if (!freezeShop) return;
    const shopId = freezeShop._id || freezeShop.id;
    const result = await updateStatusMutation.mutateAsync({
      id: shopId,
      statut: "frozen",
      dureeHeures,
      motif,
    });
    setFreezeShop(null);
    setFeedback({
      type: "info",
      message: result?.message || `${freezeShop.nom} a été gelée.`,
    });
  }

  async function handleBanConfirm({ motif }) {
    if (!banShop) return;
    const shopId = banShop._id || banShop.id;
    const result = await updateStatusMutation.mutateAsync({
      id: shopId,
      statut: "banned",
      motif,
    });
    setBanShop(null);
    setFeedback({
      type: "warning",
      message: result?.message || `${banShop.nom} a été bannie.`,
    });
  }

  async function handleReactivate(shop) {
    const shopId = shop._id || shop.id;
    setOpenMenuShopId(null);
    try {
      const result = await updateStatusMutation.mutateAsync({
        id: shopId,
        statut: "active",
      });
      setFeedback({
        type: "success",
        message: result?.message || `${shop.nom} a été réactivée.`,
      });
    } catch (error) {
      setFeedback({
        type: "error",
        message: parseApiError(error).message,
      });
    }
  }

  async function handleChangePlanConfirm({ planId }) {
    if (!changePlanShop) return;
    const shopId = changePlanShop._id || changePlanShop.id;
    const result = await changePlanMutation.mutateAsync({
      id: shopId,
      planId,
    });
    setChangePlanShop(null);
    setFeedback({
      type: "success",
      message: result?.message || `Plan mis à jour pour ${changePlanShop.nom}.`,
    });
  }

  function handleExportJson() {
    const blob = new Blob([JSON.stringify(shops, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `stockline-boutiques-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          Annuaire tenants · {totalCount} boutique{totalCount > 1 ? "s" : ""} ·{" "}
          {activeCount} active{activeCount > 1 ? "s" : ""}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={shops.length === 0}
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            Exporter JSON
          </button>
          <button
            type="button"
            disabled={!isSuperAdmin}
            onClick={() => setImportOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <Upload className="h-3.5 w-3.5" />
            Importer CSV / JSON
          </button>
          <button
            type="button"
            disabled={!isSuperAdmin}
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-platform-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-platform-700 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Nouvelle boutique
          </button>
        </div>
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-platform-200 bg-platform-50/80 px-4 py-3 text-sm text-platform-900">
        <Shield
          aria-hidden="true"
          className="mt-0.5 h-4 w-4 shrink-0 text-platform-600"
        />
        <p>
          <span className="font-semibold">Données protégées / Accès isolé.</span>{" "}
          Cette vue affiche uniquement les métadonnées de compte. Aucune donnée
          commerciale n&apos;est accessible depuis l&apos;espace administrateur.
        </p>
      </div>

      {feedback && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
            feedback.type === "error"
              ? "border-rose-200 bg-rose-50 text-rose-800"
              : feedback.type === "warning"
                ? "border-amber-200 bg-amber-50 text-amber-900"
                : "border-emerald-200 bg-emerald-50 text-emerald-900"
          }`}
          role="status"
        >
          <span>{feedback.message}</span>
          <button
            aria-label="Fermer la notification"
            className="rounded p-1 hover:bg-black/5"
            onClick={() => setFeedback(null)}
            type="button"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="overflow-visible rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-5 py-4">
          <div className="relative min-w-[220px] flex-1 max-w-sm">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            />
            <input
              aria-label="Rechercher une boutique"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-platform-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-platform-500/20"
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Rechercher une boutique..."
              type="search"
              value={search}
            />
          </div>

          <select
            aria-label="Filtrer par statut"
            className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-platform-500"
            value={statutFilter}
            onChange={(e) => {
              setStatutFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Statut : Tous</option>
            <option value="active">Actif</option>
            <option value="frozen">Gelé</option>
            <option value="suspended">Suspendu</option>
            <option value="banned">Banni</option>
          </select>

          <select
            aria-label="Filtrer par plan"
            className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-platform-500"
            value={planFilter}
            onChange={(e) => {
              setPlanFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Plan : Tous</option>
            {(plansQuery.data ?? []).map((p) => (
              <option key={p._id || p.id} value={p._id || p.id}>
                {p.nom}
              </option>
            ))}
          </select>

          {(search || statutFilter || planFilter) && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStatutFilter("");
                setPlanFilter("");
                setPage(1);
              }}
              className="text-xs font-medium text-platform-600 hover:text-platform-700"
            >
              Réinitialiser
            </button>
          )}
        </div>

        {shopsQuery.isLoading ? (
          <div className="space-y-3 p-5">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="h-14 animate-pulse rounded-xl bg-slate-100"
              />
            ))}
          </div>
        ) : shopsQuery.isError ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-rose-700">
              {parseApiError(shopsQuery.error).message}
            </p>
            <button
              className="mt-3 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              onClick={() => shopsQuery.refetch()}
              type="button"
            >
              Réessayer
            </button>
          </div>
        ) : shops.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-14 text-center">
            <Store
              aria-hidden="true"
              className="mb-3 h-10 w-10 text-slate-300"
            />
            <p className="text-sm font-medium text-slate-700">
              Aucune boutique trouvée
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {debouncedSearch
                ? "Essayez un autre mot-clé (nom, code ou email)."
                : "Les boutiques validées apparaîtront ici."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-medium text-slate-400">
                  <th className="px-5 py-3">ID</th>
                  <th className="px-4 py-3">Boutique</th>
                  <th className="px-4 py-3">Plan</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-4 py-3">Propriétaire</th>
                  <th className="px-4 py-3">Quota DB</th>
                  <th className="px-4 py-3">Renouvellement</th>
                  <th className="px-4 py-3 text-right">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {shops.map((shop) => {
                  const shopId = shop._id || shop.id;
                  const displayStatus = getShopDisplayStatus(shop);
                  const planName = shop.planId?.nom || "Starter";
                  const quotaPercent = Math.min(
                    100,
                    Math.max(
                      Number(shop.quotaProduitsPourcent ?? 0),
                      Number(shop.quotaStockagePourcent ?? 0),
                    ),
                  );
                  const overdue = isShopOverdue(shop);
                  const renewalDanger =
                    shop.statut === "suspended" || overdue;
                  const isMenuOpen = openMenuShopId === shopId;

                  return (
                    <tr
                      key={shopId}
                      className="transition-colors hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-4 font-mono text-xs text-slate-400">
                        {shop.code || shopId.slice(-4).toUpperCase()}
                      </td>

                      <td className="px-4 py-4">
                        <p className="font-semibold text-slate-900">
                          {shop.nom}
                        </p>
                        <p className="text-xs text-slate-400">
                          depuis {formatShopDate(shop.createdAt)}
                        </p>
                        {shop.statut === "frozen" && (
                          <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-blue-600">
                            <Snowflake aria-hidden="true" className="h-3 w-3" />
                            <span>
                              {formatFreezeRemainingLabel(shop.gelJusquA)}
                            </span>
                          </p>
                        )}
                        {shop.statut === "banned" && shop.motifBannissement && (
                          <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-purple-700">
                            <Ban aria-hidden="true" className="h-3 w-3" />
                            <span className="max-w-[220px] truncate uppercase">
                              {shop.motifBannissement}
                            </span>
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${getPlanBadgeClass(
                            planName,
                          )}`}
                        >
                          {planName}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <StatusBadge displayStatus={displayStatus} />
                      </td>

                      <td className="px-4 py-4">
                        <p className="font-medium text-slate-800">
                          {shop.proprietaireId?.nom || "—"}
                        </p>
                        <p className="text-xs text-slate-400">
                          {shop.proprietaireId?.email || ""}
                        </p>
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2.5">
                          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={`h-full rounded-full ${getQuotaBarClass(
                                quotaPercent,
                              )}`}
                              style={{ width: `${quotaPercent}%` }}
                            />
                          </div>
                          <span className="text-xs font-medium text-slate-600">
                            {quotaPercent}%
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        <span
                          className={`text-xs ${
                            renewalDanger
                              ? "font-medium text-rose-600"
                              : "text-slate-600"
                          }`}
                        >
                          {formatShopDate(shop.dateProchainRenouvellement)}
                        </span>
                      </td>

                      <td
                        className="relative px-4 py-4 text-right"
                        data-shop-actions
                      >
                        <button
                          aria-expanded={isMenuOpen}
                          aria-haspopup="menu"
                          aria-label={`Actions pour ${shop.nom}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                          onClick={() =>
                            setOpenMenuShopId((prev) =>
                              prev === shopId ? null : shopId,
                            )
                          }
                          type="button"
                        >
                          <MoreHorizontal aria-hidden="true" className="h-4 w-4" />
                        </button>

                        {isMenuOpen && (
                          <div
                            className="absolute right-6 top-12 z-30 w-56 rounded-xl border border-slate-200 bg-white py-1.5 text-left shadow-lg"
                            role="menu"
                          >
                            <div className="flex items-center justify-between border-b border-slate-100 px-3.5 py-2">
                              <button
                                className="text-left text-xs font-medium text-slate-600 hover:text-slate-900 disabled:opacity-50"
                                disabled={!isSuperAdmin}
                                onClick={() => {
                                  setOpenMenuShopId(null);
                                  setChangePlanShop(shop);
                                }}
                                role="menuitem"
                                type="button"
                              >
                                Modifier le plan
                              </button>
                              <button
                                aria-label="Fermer le menu"
                                className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                                onClick={() => setOpenMenuShopId(null)}
                                type="button"
                              >
                                <X aria-hidden="true" className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            <button
                              className="flex w-full items-center gap-2.5 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                              disabled={!isSuperAdmin}
                              onClick={() => {
                                setOpenMenuShopId(null);
                                setEditShop(shop);
                              }}
                              role="menuitem"
                              type="button"
                            >
                              <Settings2 aria-hidden="true" className="h-4 w-4 text-slate-500" />
                              Personnaliser
                            </button>

                            {shop.statut === "frozen" && (
                              <>
                                <button
                                  className="flex w-full items-center gap-2.5 px-3.5 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-50/60 disabled:opacity-50"
                                  disabled={
                                    !isSuperAdmin ||
                                    updateStatusMutation.isPending
                                  }
                                  onClick={() => handleReactivate(shop)}
                                  role="menuitem"
                                  type="button"
                                >
                                  <CheckCircle2
                                    aria-hidden="true"
                                    className="h-4 w-4"
                                  />
                                  Dégeler la boutique
                                </button>
                                <button
                                  className="flex w-full items-center gap-2.5 px-3.5 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50/60 disabled:opacity-50"
                                  disabled={!isSuperAdmin}
                                  onClick={() => {
                                    setOpenMenuShopId(null);
                                    setBanShop(shop);
                                  }}
                                  role="menuitem"
                                  type="button"
                                >
                                  <Ban aria-hidden="true" className="h-4 w-4" />
                                  Bannir la boutique
                                </button>
                              </>
                            )}

                            {shop.statut === "banned" && (
                              <button
                                className="flex w-full items-center gap-2.5 px-3.5 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-50/60 disabled:opacity-50"
                                disabled={
                                  !isSuperAdmin ||
                                  updateStatusMutation.isPending
                                }
                                onClick={() => handleReactivate(shop)}
                                role="menuitem"
                                type="button"
                              >
                                <CheckCircle2
                                  aria-hidden="true"
                                  className="h-4 w-4"
                                />
                                Lever le bannissement
                              </button>
                            )}

                            {shop.statut !== "frozen" &&
                              shop.statut !== "banned" && (
                                <>
                                  <button
                                    className="flex w-full items-center gap-2.5 px-3.5 py-2 text-sm font-medium text-blue-600 hover:bg-blue-50/60 disabled:opacity-50"
                                    disabled={!isSuperAdmin}
                                    onClick={() => {
                                      setOpenMenuShopId(null);
                                      setFreezeShop(shop);
                                    }}
                                    role="menuitem"
                                    type="button"
                                  >
                                    <Snowflake
                                      aria-hidden="true"
                                      className="h-4 w-4"
                                    />
                                    Geler la boutique
                                  </button>
                                  <button
                                    className="flex w-full items-center gap-2.5 px-3.5 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50/60 disabled:opacity-50"
                                    disabled={!isSuperAdmin}
                                    onClick={() => {
                                      setOpenMenuShopId(null);
                                      setBanShop(shop);
                                    }}
                                    role="menuitem"
                                    type="button"
                                  >
                                    <Ban aria-hidden="true" className="h-4 w-4" />
                                    Bannir la boutique
                                  </button>
                                </>
                              )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {meta.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
            <span>
              Page {meta.page} sur {meta.totalPages}
            </span>
            <div className="flex gap-2">
              <button
                className="rounded-lg border border-slate-200 px-3 py-1 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                type="button"
              >
                Précédent
              </button>
              <button
                className="rounded-lg border border-slate-200 px-3 py-1 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                disabled={page >= meta.totalPages}
                onClick={() => setPage((p) => p + 1)}
                type="button"
              >
                Suivant
              </button>
            </div>
          </div>
        )}
      </div>

      <FreezeShopModal
        isOpen={Boolean(freezeShop)}
        isPending={updateStatusMutation.isPending}
        onClose={() => setFreezeShop(null)}
        onConfirm={handleFreezeConfirm}
        shop={freezeShop}
      />

      <BanShopModal
        isOpen={Boolean(banShop)}
        isPending={updateStatusMutation.isPending}
        onClose={() => setBanShop(null)}
        onConfirm={handleBanConfirm}
        shop={banShop}
      />

      <ChangePlanModal
        isLoadingPlans={plansQuery.isLoading}
        isOpen={Boolean(changePlanShop)}
        isPending={changePlanMutation.isPending}
        onClose={() => setChangePlanShop(null)}
        onConfirm={handleChangePlanConfirm}
        plans={plansQuery.data ?? []}
        shop={changePlanShop}
      />

      {createOpen && (
        <CreateShopModal
          plans={plansQuery.data ?? []}
          isSubmitting={createShopMutation.isPending}
          onClose={() => setCreateOpen(false)}
          onSubmit={async (payload) => {
            const res = await createShopMutation.mutateAsync(payload);
            setCreateOpen(false);
            setFeedback({ type: "success", message: res?.message || "Boutique créée." });
          }}
        />
      )}

      {editShop && (
        <EditShopModal
          shop={editShop}
          isSubmitting={updateShopMutation.isPending}
          onClose={() => setEditShop(null)}
          onSubmit={async (payload) => {
            const res = await updateShopMutation.mutateAsync(payload);
            setEditShop(null);
            setFeedback({ type: "success", message: res?.message || "Boutique personnalisée." });
          }}
        />
      )}

      {importOpen && (
        <ImportShopsModal
          isSubmitting={importShopsMutation.isPending}
          onClose={() => setImportOpen(false)}
          onSubmit={async (rows) => {
            const res = await importShopsMutation.mutateAsync(rows);
            setImportOpen(false);
            setFeedback({ type: "success", message: res?.message || "Importation terminée." });
          }}
        />
      )}
    </div>
  );
}
