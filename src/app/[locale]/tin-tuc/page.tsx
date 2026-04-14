import { prisma } from "@/lib/prisma";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import Image from "next/image";

export const revalidate = 60;

export default async function NewsPage({
  params,
}: {
  params: { locale: string };
}) {
  const locale = params.locale;
  const t = await getTranslations({ locale, namespace: "Pages" });

  const posts = await prisma.post.findMany({
    where: { status: "PUBLISHED" },
    include: {
      translations: { where: { locale } },
      author: { select: { name: true } },
    },
    orderBy: { publishedAt: "desc" },
  });

  const getTitle = (p: (typeof posts)[number]) =>
    p.translations[0]?.title ?? p.slug;
  const getExcerpt = (p: (typeof posts)[number]) =>
    p.translations[0]?.excerpt ?? "";
  const getFeaturedImg = (p: (typeof posts)[number]) =>
    p.translations[0]?.featuredImg;

  const formatDate = (date: Date | null) => {
    if (!date) return "";
    return date.toLocaleDateString(locale, {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  return (
    <section className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold text-gray-900">{t("news")}</h1>
      </div>

      {posts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 p-12 text-center text-sm text-gray-500">
          No posts available at the moment.
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <Link
              key={post.id}
              href={`/${locale}/tin-tuc/${post.slug}`}
              className="group overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition hover:shadow-md"
            >
              <div className="relative aspect-[16/9] overflow-hidden bg-gray-100">
                {getFeaturedImg(post) ? (
                  <Image
                    src={getFeaturedImg(post)!}
                    alt={getTitle(post)}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-sm text-gray-400">
                    No image
                  </div>
                )}
              </div>

              <div className="p-4">
                <div className="mb-2 flex items-center gap-2 text-xs text-gray-500">
                  {post.category && (
                    <span className="rounded bg-blue-50 px-2 py-0.5 font-medium text-blue-700">
                      {post.category}
                    </span>
                  )}
                  {post.publishedAt && (
                    <span>{formatDate(post.publishedAt)}</span>
                  )}
                </div>

                <h3 className="line-clamp-2 font-semibold text-gray-900 transition-colors group-hover:text-blue-600">
                  {getTitle(post)}
                </h3>

                {getExcerpt(post) && (
                  <p className="mt-2 line-clamp-3 text-sm text-gray-600">
                    {getExcerpt(post)}
                  </p>
                )}

                {post.author?.name && (
                  <p className="mt-3 text-xs text-gray-400">
                    {post.author.name}
                  </p>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
