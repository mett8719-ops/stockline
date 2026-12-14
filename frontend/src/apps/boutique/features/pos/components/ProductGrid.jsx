import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  getProductGridColumns,
  getProductGridWindow,
  PRODUCT_GRID_ROW_HEIGHT,
  VIRTUAL_PRODUCT_THRESHOLD,
} from "../services/productGrid.js";
import { formatMoney } from "@/core/utils/formatMoney.js";
import { isLowStock, isOutOfStock } from "../services/catalog.js";
import { usePosCart } from "../store/cartStore.js";

const ProductCard = memo(function ProductCard({ product, onAdd, inCartQuantity }) {
  const outOfStock = isOutOfStock(product);
  const lowStock = isLowStock(product);
  const remaining = product.stock - inCartQuantity;
  const exhausted = outOfStock || remaining <= 0;

  return (
    <button
      type="button"
      disabled={exhausted}
      onClick={() => onAdd(product)}
      aria-label={
        outOfStock
          ? `${product.name}, rupture de stock`
          : `Ajouter ${product.name} au panier, ${formatMoney(product.price)}`
      }
      className="flex h-full min-h-[150px] flex-col justify-between rounded-xl border border-slate-200 bg-white p-3 text-left shadow-sm transition hover:border-blue-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:border-slate-200 disabled:hover:shadow-sm"
    >
      <div className="mb-4 flex items-start justify-between gap-2">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-200 text-lg">
          <span aria-hidden="true">📦</span>
        </div>
        {inCartQuantity > 0 && (
          <span className="rounded-full bg-blue-600 px-2 py-0.5 text-xs font-semibold text-white">
            {inCartQuantity} au panier
          </span>
        )}
      </div>
      <div>
        <h3 className="line-clamp-2 text-base font-medium text-slate-800">{product.name}</h3>
        <p className="mt-2 text-xl font-bold text-blue-600">{formatMoney(product.price)}</p>
        <p
          className={`mt-1 text-xs ${
            outOfStock ? "font-semibold text-red-600" : lowStock ? "text-amber-600" : "text-slate-500"
          }`}
        >
          {outOfStock ? "Rupture de stock" : `Stock : ${product.stock} ${product.unit}`.trim()}
        </p>
      </div>
    </button>
  );
});

function getViewportWidth() {
  return typeof window === "undefined" ? 1280 : window.innerWidth;
}

function getViewportHeight() {
  return typeof window === "undefined"
    ? 600
    : Math.floor(window.innerHeight * 0.7);
}

const ProductGrid = memo(function ProductGrid({ products }) {
  const containerRef = useRef(null);
  const isVirtualized = products.length > VIRTUAL_PRODUCT_THRESHOLD;
  const [columns, setColumns] = useState(() =>
    getProductGridColumns(getViewportWidth()),
  );
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(getViewportHeight);
  const cartItems = usePosCart((state) => state.items);
  const quantities = useMemo(
    () => new Map(cartItems.map((item) => [item.id, item.quantity])),
    [cartItems],
  );
  const onAdd = useCallback((product) => {
    usePosCart.getState().addItem(product);
  }, []);

  const windowedProducts = useMemo(
    () =>
      getProductGridWindow({
        itemCount: products.length,
        columns,
        scrollTop,
        viewportHeight,
      }),
    [products.length, columns, scrollTop, viewportHeight],
  );

  useEffect(() => {
    if (!isVirtualized) return undefined;

    const updateLayout = () => {
      setColumns(getProductGridColumns(getViewportWidth()));
      if (containerRef.current) {
        setViewportHeight(containerRef.current.clientHeight || 600);
      }
    };

    window.addEventListener("resize", updateLayout);

    let resizeObserver;
    if (typeof ResizeObserver !== "undefined" && containerRef.current) {
      resizeObserver = new ResizeObserver(updateLayout);
      resizeObserver.observe(containerRef.current);
    }

    return () => {
      window.removeEventListener("resize", updateLayout);
      resizeObserver?.disconnect();
    };
  }, [isVirtualized]);

  if (!isVirtualized) {
    return (
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {products.map((product) => (
          <ProductCard key={product.id} inCartQuantity={quantities.get(product.id) ?? 0} onAdd={onAdd} product={product} />
        ))}
      </div>
    );
  }

  const visibleProducts = products.slice(
    windowedProducts.startIndex,
    windowedProducts.endIndex,
  );
  const rows = [];

  for (let index = 0; index < visibleProducts.length; index += columns) {
    rows.push(visibleProducts.slice(index, index + columns));
  }

  return (
    <div
      ref={containerRef}
      className="max-h-[70vh] overflow-y-auto overscroll-contain"
      onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
      aria-label="Catalogue des produits"
    >
      <div className="flex flex-col">
        <div aria-hidden="true" style={{ height: windowedProducts.topPadding }} />
        {rows.map((row, rowIndex) => (
          <div
            key={row[0].id}
            className="grid gap-3"
            style={{
              gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
              height: PRODUCT_GRID_ROW_HEIGHT,
              paddingBottom: 12,
            }}
          >
            {row.map((product) => (
              <ProductCard key={product.id} inCartQuantity={quantities.get(product.id) ?? 0} onAdd={onAdd} product={product} />
            ))}
            {row.length < columns &&
              Array.from({ length: columns - row.length }, (_, index) => (
                <div key={`empty-${rowIndex}-${index}`} aria-hidden="true" />
              ))}
          </div>
        ))}
        <div aria-hidden="true" style={{ height: windowedProducts.bottomPadding }} />
      </div>
    </div>
  );
});

export default ProductGrid;
