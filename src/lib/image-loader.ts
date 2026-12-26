/** Sends next/image to our own resizer (src/app/api/image). */
export default function imageLoader({
  src,
  width,
}: {
  src: string;
  width: number;
}) {
  return src.startsWith("https://")
    ? `/api/image?src=${encodeURIComponent(src)}&w=${width}`
    : src;
}
