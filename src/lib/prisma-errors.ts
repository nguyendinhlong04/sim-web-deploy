import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";

// Maps a unique-constraint target (Postgres column or constraint name, e.g.
// "slug" or "SimProduct_slug_key") to the form field it should surface under,
// together with a friendly message.
const UNIQUE_FIELDS: { match: string; field: string; message: string }[] = [
  { match: "slug", field: "slug", message: "Slug này đã tồn tại. Vui lòng dùng giá trị khác." },
  { match: "sku", field: "sku", message: "SKU này đã tồn tại. Vui lòng dùng giá trị khác." },
];

/**
 * Convert a thrown Prisma error into a 400/404 response that matches the same
 * `{ error, details: { formErrors, fieldErrors } }` shape produced by Zod's
 * `flatten()`, so the client can highlight the offending field instead of
 * showing a generic error.
 *
 * Returns `null` when the error is not a recognised Prisma error, letting the
 * caller fall back to a 500.
 */
export function prismaErrorToResponse(e: unknown): NextResponse | null {
  if (!(e instanceof Prisma.PrismaClientKnownRequestError)) return null;

  // Unique constraint violation (duplicate slug / sku / ...).
  if (e.code === "P2002") {
    const target = e.meta?.target;
    const haystack = (
      Array.isArray(target) ? target.map(String).join(",") : String(target ?? "")
    ).toLowerCase();

    const fieldErrors: Record<string, string[]> = {};
    for (const { match, field, message } of UNIQUE_FIELDS) {
      if (haystack.includes(match)) fieldErrors[field] = [message];
    }

    if (Object.keys(fieldErrors).length === 0) {
      return NextResponse.json(
        {
          error: "Validation failed",
          details: { formErrors: ["Giá trị bị trùng lặp. Vui lòng kiểm tra lại."], fieldErrors: {} },
        },
        { status: 400 },
      );
    }
    return NextResponse.json(
      { error: "Validation failed", details: { formErrors: [], fieldErrors } },
      { status: 400 },
    );
  }

  // Foreign key constraint failed (e.g. an invalid categoryId).
  if (e.code === "P2003") {
    return NextResponse.json(
      {
        error: "Validation failed",
        details: { formErrors: [], fieldErrors: { categoryId: ["Danh mục không hợp lệ."] } },
      },
      { status: 400 },
    );
  }

  // Record to update/delete not found.
  if (e.code === "P2025") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return null;
}
