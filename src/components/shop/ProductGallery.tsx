"use client";

import { useState } from "react";
import ShopImage from "./ShopImage";

type Props = { images: { url: string; alt: string | null }[]; name: string };

export default function ProductGallery({ images, name }: Props) {
  const [index, setIndex] = useState(0);
  if (images.length === 0) return null;
  const current = images[index] ?? images[0];

  return (
    <div className="min-w-0">
      <div className="relative aspect-square overflow-hidden rounded-card border border-line bg-white">
        <ShopImage
          src={current.url}
          alt={current.alt ?? name}
          sizes="(max-width: 1024px) 100vw, 560px"
          className="object-contain p-4"
          priority
        />
      </div>
      {images.length > 1 && (
        <div className="scrollbar-none mt-3 flex gap-2 overflow-x-auto">
          {images.map((image, i) => (
            <button
              key={image.url}
              type="button"
              aria-label={`${name} ${i + 1}`}
              aria-pressed={i === index}
              onClick={() => setIndex(i)}
              className={`relative h-[68px] w-[68px] shrink-0 overflow-hidden rounded-input border bg-white ${
                i === index ? "border-accent" : "border-line"
              }`}
            >
              <ShopImage
                src={image.url}
                alt=""
                sizes="68px"
                className="object-contain p-1"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
