"use client";

import { useState } from "react";
import Image from "next/image";

type Props = {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
  priority?: boolean;
};

/** Fills its positioned parent; loads the original file if resizing fails. */
export default function ShopImage({ src, ...props }: Props) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  return (
    <Image
      {...props}
      src={src}
      alt={props.alt}
      fill
      unoptimized={failedSrc === src}
      onError={() => setFailedSrc(src)}
    />
  );
}
