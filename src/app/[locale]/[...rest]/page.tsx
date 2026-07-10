import { notFound } from "next/navigation";

// Catch-all for unmatched paths inside a locale so the styled locale-aware
// 404 (with header/footer) renders instead of the bare root not-found.
export default function CatchAllNotFound() {
  notFound();
}
