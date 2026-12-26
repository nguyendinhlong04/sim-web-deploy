"use client";

import { useState } from "react";
import ShopImage from "./ShopImage";

type Props = { images: { url: string; alt: string | null }[]; name: string };

export default function ProductGallery({ images, name }: Props) {
  const [index, setIndex] = useState(0);
  const current = images[index] ?? images[0];

  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <div className="relative aspect-square overflow-hidden rounded-[24px] border border-[#E7EBF4] bg-white lg:aspect-auto lg:max-h-[680px] lg:min-h-[416px] lg:flex-1 lg:border-white">
        {/* Fills the space around photos that are not square. */}
        <ShopImage
          src={current.url}
          alt=""
          sizes="(max-width: 1024px) 100vw, 620px"
          className="scale-125 object-cover opacity-60 blur-2xl"
          priority
        />
        <ShopImage
          src={current.url}
          alt={current.alt ?? name}
          sizes="(max-width: 1024px) 100vw, 620px"
          className="object-contain"
          priority
        />
      </div>
      {images.length > 1 && (
        <div className="scrollbar-none mt-4 flex gap-3.5 overflow-x-auto pb-1">
          {images.map((image, i) => (
            <button
              key={image.url}
              type="button"
              aria-label={`${name} ${i + 1}`}
              aria-pressed={i === index}
              onClick={() => setIndex(i)}
              className={`relative h-[76px] w-[76px] shrink-0 overflow-hidden rounded-[14px] bg-white transition ${
                i === index
                  ? "border-[1.6px] border-accent"
                  : "border border-[#E7EBF4] hover:border-ink-3"
              }`}
            >
              <ShopImage
                src={image.url}
                alt=""
                sizes="76px"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
