import { useQuery } from "@tanstack/react-query";
import { UserRound, X } from "lucide-react";
import { useDeferredValue, useId, useState } from "react";
import { fetchCustomers } from "../../customers/api.js";
import { usePosCart } from "../store/cartStore.js";

/**
 * Sélection d'un client enregistré. Une vente à crédit exige un client
 * identifié côté serveur : un nom saisi à la main ne suffit pas.
 */
export default function CustomerPicker({ compact = false }) {
  const inputId = useId();
  const client = usePosCart((state) => state.client);
  const clientId = usePosCart((state) => state.clientId);
  const setCustomer = usePosCart((state) => state.setCustomer);
  const setClient = usePosCart((state) => state.setClient);
  const [isOpen, setIsOpen] = useState(false);
  const search = useDeferredValue(client.trim());

  const customersQuery = useQuery({
    queryKey: ["pos", "customers", search],
    queryFn: ({ signal }) => fetchCustomers({ page: 1, q: search || undefined, signal }),
    enabled: isOpen && !clientId,
    staleTime: 30_000,
  });
  const customers = customersQuery.data?.clients ?? [];
  const inputClass = compact
    ? "min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-700 outline-none focus:border-brand-500"
    : "min-h-11 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-blue-500";

  return (
    <div className="relative">
      <label htmlFor={inputId} className="mb-2 block text-sm text-slate-600">
        Client (optionnel, obligatoire à crédit)
      </label>
      <div className="relative">
        <input
          id={inputId}
          className={`${inputClass} ${clientId ? "pr-10 font-medium" : ""}`}
          autoComplete="off"
          placeholder="Rechercher un client enregistré"
          value={client}
          onChange={(event) => {
            setClient(event.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onBlur={() => window.setTimeout(() => setIsOpen(false), 150)}
        />
        {clientId && (
          <button
            type="button"
            aria-label="Retirer le client"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-slate-500 hover:bg-slate-100"
            onClick={() => setCustomer(null)}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
      {clientId && (
        <p className="mt-1 flex items-center gap-1 text-xs text-emerald-700">
          <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
          Client enregistré sélectionné
        </p>
      )}

      {isOpen && !clientId && (
        <ul
          role="listbox"
          aria-label="Clients"
          className="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg"
        >
          {customersQuery.isLoading && (
            <li className="px-3 py-2 text-sm text-slate-500">Recherche…</li>
          )}
          {customersQuery.isError && (
            <li className="px-3 py-2 text-sm text-red-600">Impossible de charger les clients.</li>
          )}
          {!customersQuery.isLoading && !customersQuery.isError && customers.length === 0 && (
            <li className="px-3 py-2 text-sm text-slate-500">Aucun client trouvé.</li>
          )}
          {customers.map((customer) => (
            <li key={customer._id ?? customer.id} role="option" aria-selected="false">
              <button
                type="button"
                className="flex min-h-11 w-full flex-col items-start px-3 py-2 text-left text-sm hover:bg-slate-50"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  setCustomer(customer);
                  setIsOpen(false);
                }}
              >
                <span className="font-medium text-slate-800">{customer.nom}</span>
                {customer.telephone && (
                  <span className="text-xs text-slate-500">{customer.telephone}</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
