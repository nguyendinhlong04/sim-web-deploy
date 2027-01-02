"use client";

import { useState } from "react";
import { Rotate3d } from "lucide-react";
import ExploreTeaser from "@/components/explore/ExploreTeaser";
import type { Device } from "@/components/explore/script";
import ImageZoom from "./ImageZoom";
import ShopImage from "./ShopImage";

type Props = {
  images: { url: string; alt: string | null }[];
  name: string;
  /** Products with a 3D tour open on it, as in the customer app. */
  explore?: { device: Device; href: string } | null;
};

export default function ProductGallery({ images, name, explore }: Props) {
  // -1 is the 3D tour.
  const [index, setIndex] = useState(explore ? -1 : 0);
  // The first photo is simply there; the ones picked after it fade in.
  const [picked, setPicked] = useState(false);
  const [zoom, setZoom] = useState(false);
  const pick = (i: number) => {
    setIndex(i);
    setPicked(true);
  };
  const current = images[index] ?? images[0];

  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <div className="relative aspect-square overflow-hidden rounded-[24px] border border-[#E7EBF4] bg-white lg:aspect-auto lg:max-h-[680px] lg:min-h-[416px] lg:flex-1 lg:border-white">
        {explore && index === -1 ? (
          <ExploreTeaser {...explore} />
        ) : (
          <button
            key={current.url}
            type="button"
            aria-haspopup="dialog"
            onClick={() => setZoom(true)}
            className={`photo-zoom-tap absolute inset-0 cursor-zoom-in overflow-hidden ${picked ? "swap" : ""}`}
          >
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
          </button>
        )}
      </div>
      {zoom && (
        <ImageZoom
          src={current.url}
          alt={current.alt ?? name}
          onClose={() => setZoom(false)}
        />
      )}
      {(images.length > 1 || explore) && (
        <div className="scrollbar-none mt-4 flex gap-3.5 overflow-x-auto pb-1">
          {explore && (
            <button
              type="button"
              aria-label={`${name} 3D`}
              aria-pressed={index === -1}
              onClick={() => pick(-1)}
              className={`flex h-[76px] w-[76px] shrink-0 flex-col items-center justify-center gap-1 rounded-[14px] bg-white text-[13px] font-semibold text-accent transition ${
                index === -1
                  ? "border-[1.6px] border-accent"
                  : "border border-[#E7EBF4] hover:border-ink-3"
              }`}
            >
              <Rotate3d className="h-6 w-6" strokeWidth={1.8} aria-hidden />
              3D
            </button>
          )}
          {images.map((image, i) => (
            <button
              key={image.url}
              type="button"
              aria-label={`${name} ${i + 1}`}
              aria-pressed={i === index}
              onClick={() => pick(i)}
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
