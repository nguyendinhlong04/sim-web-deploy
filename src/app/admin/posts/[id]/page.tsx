import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import PostForm from "./PostForm";

// Auth enforced by middleware for /admin; safe to read Prisma directly. Fresh.
export const dynamic = "force-dynamic";

export default async function AdminPostEditPage({
  params,
}: {
  params: { id: string };
}) {
  if (params.id === "new") {
    return <PostForm initialData={null} />;
  }

  const post = await prisma.post.findUnique({
    where: { id: params.id },
    include: {
      translations: true,
      postProducts: {
        orderBy: { sortOrder: "asc" },
        select: {
          product: {
            select: {
              id: true,
              name: true,
              slug: true,
              salePrice: true,
              originalPrice: true,
              media: { take: 1, orderBy: { sortOrder: "asc" }, select: { url: true } },
            },
          },
        },
      },
    },
  });

  if (!post) notFound();

  const initialData = JSON.parse(JSON.stringify(post));

  return <PostForm initialData={initialData} />;
}
