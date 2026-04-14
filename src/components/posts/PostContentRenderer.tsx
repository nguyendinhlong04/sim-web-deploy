"use client";

import { useEffect, useRef } from "react";

type PostContentRendererProps = {
  html: string;
  className?: string;
};

export default function PostContentRenderer({
  html,
  className = "",
}: PostContentRendererProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const productNodes = containerRef.current.querySelectorAll(
      "[data-product-id]"
    );

    productNodes.forEach(async (node) => {
      const productId = node.getAttribute("data-product-id");
      if (!productId || node.getAttribute("data-hydrated")) return;

      node.setAttribute("data-hydrated", "true");

      try {
        const res = await fetch(`/api/products/${productId}?locale=vi`);
        if (!res.ok) return;
        const data = await res.json();
        const product = data.item || data;

        const card = document.createElement("a");
        card.href = `/vi/san-pham/${product.slug}`;
        card.className =
          "flex items-center gap-4 rounded-lg border border-gray-200 bg-white p-4 my-4 transition hover:shadow-md no-underline";

        const imgUrl = product.media?.[0]?.url;
        card.innerHTML = `
          <div class="h-16 w-16 shrink-0 overflow-hidden rounded bg-gray-100">
            ${imgUrl ? `<img src="${imgUrl}" alt="" class="h-full w-full object-cover" />` : '<div class="flex h-full items-center justify-center text-gray-400 text-xs">No img</div>'}
          </div>
          <div class="flex-1 min-w-0">
            <p class="font-semibold text-gray-900 text-sm truncate">${product.name}</p>
            <p class="text-sm font-bold text-red-600 mt-1">
              ¥${(product.salePrice || product.originalPrice || 0).toLocaleString()}
            </p>
          </div>
          <span class="text-xs font-medium text-blue-600 shrink-0">View →</span>
        `;

        node.replaceWith(card);
      } catch {
        /* ignore failed hydrations */
      }
    });
  }, [html]);

  return (
    <div
      ref={containerRef}
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
