"use client";

import { useState, useEffect, useCallback } from "react";
import { Search, X, GripVertical, Package } from "lucide-react";
import { useAdminLocale } from "@/contexts/AdminLocaleContext";

type PickedProduct = {
  id: string;
  name: string;
  slug: string;
  salePrice?: number | null;
  originalPrice: number;
  imageUrl?: string;
};

type ProductPickerProps = {
  selectedProducts: PickedProduct[];
  onChange: (products: PickedProduct[]) => void;
};

export default function ProductPicker({
  selectedProducts,
  onChange,
}: ProductPickerProps) {
  const { t } = useAdminLocale();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PickedProduct[]>([]);
  const [searching, setSearching] = useState(false);
  const [open, setOpen] = useState(false);

  const search = useCallback(async (q: string) => {
    setSearching(true);
    try {
      const res = await fetch(`/api/admin/products/search?q=${encodeURIComponent(q)}`);
      if (res.ok) {
        const data = await res.json();
        type ProductResult = {
          id: string;
          name: string;
          slug: string;
          salePrice?: number | null;
          originalPrice: number;
          media?: { url: string }[];
        };
        setResults(
          data.items.map((p: ProductResult) => ({
            id: p.id,
            name: p.name,
            slug: p.slug,
            salePrice: p.salePrice,
            originalPrice: p.originalPrice,
            imageUrl: p.media?.[0]?.url,
          }))
        );
      }
    } catch { /* ignore */ }
    setSearching(false);
  }, []);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => search(query), 300);
    return () => clearTimeout(t);
  }, [query, open, search]);

  const addProduct = (p: PickedProduct) => {
    if (selectedProducts.some((sp) => sp.id === p.id)) return;
    onChange([...selectedProducts, p]);
  };

  const removeProduct = (id: string) => {
    onChange(selectedProducts.filter((p) => p.id !== id));
  };

  const moveProduct = (from: number, to: number) => {
    const updated = [...selectedProducts];
    const [moved] = updated.splice(from, 1);
    updated.splice(to, 0, moved);
    onChange(updated);
  };

  return (
    <div className="space-y-3">
      {/* Selected products */}
      {selectedProducts.length > 0 && (
        <div className="space-y-2">
          {selectedProducts.map((product, idx) => (
            <div
              key={product.id}
              className="flex items-center gap-3 rounded-lg border border-gray-200 bg-gray-50 p-2"
            >
              <div className="flex flex-col gap-0.5">
                {idx > 0 && (
                  <button type="button" onClick={() => moveProduct(idx, idx - 1)}
                    className="text-gray-400 hover:text-gray-600">
                    <GripVertical size={12} />
                  </button>
                )}
              </div>
              {product.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={product.imageUrl} alt="" className="h-10 w-10 rounded object-cover" />
              ) : (
                <div className="flex h-10 w-10 items-center justify-center rounded bg-gray-200">
                  <Package size={16} className="text-gray-400" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="truncate text-sm font-medium text-gray-900">{product.name}</p>
                <p className="text-xs text-gray-500">
                  {product.salePrice
                    ? `¥${product.salePrice.toLocaleString()}`
                    : `¥${product.originalPrice.toLocaleString()}`}
                </p>
              </div>
              <button type="button" onClick={() => removeProduct(product.id)}
                className="rounded p-1 text-gray-400 hover:bg-red-50 hover:text-red-500">
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Search trigger */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center gap-2 rounded-lg border-2 border-dashed border-gray-300 px-4 py-3 text-sm text-gray-500 transition hover:border-blue-400 hover:text-blue-600"
      >
        <Package size={16} /> {t("productPicker.addProduct")}
      </button>

      {/* Search modal */}
      {open && (
        <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh] bg-black/50"
          onClick={() => setOpen(false)}>
          <div className="w-full max-w-lg rounded-xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3 border-b border-gray-200 px-4 py-3">
              <Search size={18} className="text-gray-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("productPicker.searchProducts")}
                className="flex-1 text-sm focus:outline-none"
                autoFocus
              />
              <button type="button" onClick={() => setOpen(false)}
                className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2">
              {searching && (
                <p className="py-8 text-center text-sm text-gray-400">{t("productPicker.searching")}</p>
              )}
              {!searching && results.length === 0 && (
                <p className="py-8 text-center text-sm text-gray-400">{t("productPicker.noProducts")}</p>
              )}
              {!searching &&
                results.map((p) => {
                  const isSelected = selectedProducts.some((sp) => sp.id === p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        addProduct(p);
                        setOpen(false);
                        setQuery("");
                      }}
                      disabled={isSelected}
                      className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition hover:bg-gray-50 ${isSelected ? "opacity-50" : ""}`}
                    >
                      {p.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.imageUrl} alt="" className="h-10 w-10 rounded object-cover" />
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded bg-gray-100">
                          <Package size={16} className="text-gray-400" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="truncate text-sm font-medium text-gray-900">{p.name}</p>
                        <p className="text-xs text-gray-500">
                          {p.salePrice
                            ? `¥${p.salePrice.toLocaleString()}`
                            : `¥${p.originalPrice.toLocaleString()}`}
                        </p>
                      </div>
                      {isSelected && (
                        <span className="text-xs text-green-600">{t("productPicker.added")}</span>
                      )}
                    </button>
                  );
                })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
