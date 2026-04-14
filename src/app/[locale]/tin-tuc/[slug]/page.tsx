import { prisma } from "@/lib/prisma";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";

export const revalidate = 60;

export default async function NewsDetailPage({
  params,
}: {
  params: { locale: string; slug: string };
}) {
  const { locale, slug } = params;
  const t = await getTranslations({ locale, namespace: "Pages" });

  const post = await prisma.post.findFirst({
    where: { slug, status: "PUBLISHED" },
    include: {
      translations: { where: { locale } },
      author: { select: { name: true } },
    },
  });

  if (!post) {
    notFound();
  }

  const translation = post.translations[0];
  const title = translation?.title ?? post.slug;
  const content = translation?.content ?? "";
  const featuredImg = translation?.featuredImg;

  const formatDate = (date: Date | null) => {
    if (!date) return "";
    return date.toLocaleDateString(locale, {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <Link
        href={`/${locale}/tin-tuc`}
        className="inline-flex items-center gap-1 text-sm text-blue-600 hover:underline"
      >
        &larr; {t("news")}
      </Link>

      <header className="space-y-3">
        <h1 className="text-3xl font-bold text-gray-900">{title}</h1>
        <div className="flex flex-wrap items-center gap-3 text-sm text-gray-500">
          {post.category && (
            <span className="rounded bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
              {post.category}
            </span>
          )}
          {post.publishedAt && <span>{formatDate(post.publishedAt)}</span>}
          {post.author?.name && <span>· {post.author.name}</span>}
        </div>
      </header>

      {featuredImg && (
        <div className="relative aspect-[16/9] overflow-hidden rounded-xl">
          <Image
            src={featuredImg}
            alt={title}
            fill
            sizes="(max-width: 768px) 100vw, 800px"
            className="object-cover"
            priority
          />
        </div>
      )}

      {content ? (
        <div
          className="prose prose-lg max-w-none text-gray-700 prose-headings:text-gray-900 prose-a:text-blue-600 prose-a:underline prose-img:rounded-lg"
          dangerouslySetInnerHTML={{ __html: content }}
        />
      ) : (
        <p className="text-base text-gray-600">{t("newsDetailDesc")}</p>
      )}
    </article>
  );
}
