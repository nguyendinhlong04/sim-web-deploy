"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { useAdminLocale } from "@/contexts/AdminLocaleContext";

const STATUS_OPTIONS = ["", "DRAFT", "PUBLISHED"] as const;

type PostTranslation = {
  locale: string;
  title: string;
  excerpt?: string | null;
  featuredImg?: string | null;
};

type Post = {
  id: string;
  slug: string;
  status: string;
  category: string | null;
  publishedAt: string | null;
  createdAt: string;
  author: { name: string };
  translations: PostTranslation[];
};

export default function AdminPostsPage() {
  const router = useRouter();
  const { t } = useAdminLocale();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("");

  const fetchPosts = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (filterStatus) params.set("status", filterStatus);
    try {
      const res = await fetch(`/api/admin/posts?${params}`);
      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }
      const data = await res.json();
      setPosts(data.items ?? []);
    } catch {
      /* ignore */
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchPosts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterStatus]);

  const getTitle = (p: Post) => {
    const tr =
      p.translations.find((tr) => tr.locale === "vi") ?? p.translations[0];
    return tr?.title ?? p.slug;
  };

  const getFeaturedImg = (p: Post) => {
    const tr =
      p.translations.find((tr) => tr.locale === "vi") ?? p.translations[0];
    return tr?.featuredImg;
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t("posts.confirmDelete"))) return;
    await fetch(`/api/admin/posts/${id}`, { method: "DELETE" });
    fetchPosts();
  };

  const toggleStatus = async (p: Post) => {
    const newStatus = p.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    await fetch(`/api/admin/posts/${p.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: newStatus,
        publishedAt:
          newStatus === "PUBLISHED" && !p.publishedAt
            ? new Date().toISOString()
            : p.publishedAt,
      }),
    });
    fetchPosts();
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return "—";
    return new Date(dateStr).toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  const thCls =
    "px-[18px] py-[13px] font-mono text-[10.5px] font-semibold uppercase tracking-[.05em] text-[#9AA3B2]";
  const tdCls = "px-[18px] py-[13px]";

  return (
    <section className="mx-auto w-full max-w-[1200px]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-[-.02em]">
          {t("posts.title")}
        </h1>
        <Link
          href="/admin/posts/new"
          className="flex items-center gap-2 rounded-[11px] bg-accent px-[18px] py-[11px] text-[13.5px] font-semibold text-white transition hover:bg-accent-dark"
        >
          <Plus size={15} strokeWidth={2.2} />
          {t("posts.newPost")}
        </Link>
      </div>

      {/* Filters */}
      <div className="mt-[22px] flex flex-wrap gap-3">
        <select
          className="h-[42px] rounded-[11px] border border-[#E2E5EA] bg-white px-3.5 text-[13.5px] text-[#3F4754] focus:border-accent focus:outline-none"
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
        >
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s === "" ? t("posts.allStatus") : s === "DRAFT" ? t("common.draft") : t("common.published")}
            </option>
          ))}
        </select>
      </div>

      {/* Posts Table */}
      {loading ? (
        <p className="mt-5 text-[13.5px] text-ink-3">{t("common.loading")}</p>
      ) : posts.length === 0 ? (
        <div className="mt-5 rounded-[18px] border border-dashed border-[#D6DAE2] bg-white p-12 text-center text-[13.5px] text-ink-3">
          {t("posts.noPostsFound")}
        </div>
      ) : (
        <div className="mt-5 overflow-hidden rounded-[18px] border border-[#ECEEF2] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#ECEEF2] bg-[#FAFBFC]">
                  <th className={thCls}>{t("posts.post")}</th>
                  <th className={thCls}>{t("posts.category")}</th>
                  <th className={thCls}>{t("posts.author")}</th>
                  <th className={thCls}>{t("posts.publishedDate")}</th>
                  <th className={thCls}>{t("common.status")}</th>
                  <th className={`${thCls} text-right`}>{t("common.actions")}</th>
                </tr>
              </thead>
              <tbody>
                {posts.map((p) => (
                  <tr
                    key={p.id}
                    className="border-t border-[#F2F3F6] transition-colors hover:bg-[#FAFBFC]"
                  >
                    <td className={tdCls}>
                      <div className="flex items-center gap-3">
                        {getFeaturedImg(p) ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={getFeaturedImg(p)!}
                            alt=""
                            className="h-11 w-11 shrink-0 rounded-[11px] object-cover"
                          />
                        ) : (
                          <div className="h-11 w-11 shrink-0 rounded-[11px] bg-[repeating-linear-gradient(135deg,#F1F4F8_0_7px,#F7F9FC_7px_14px)]" />
                        )}
                        <div className="min-w-0">
                          <div className="max-w-[320px] text-[13.5px] font-semibold text-[#0E1116]">
                            {getTitle(p)}
                          </div>
                          <div className="mt-0.5 font-mono text-[11px] text-[#9AA3B2]">
                            /{p.slug}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className={tdCls}>
                      {p.category ? (
                        <span className="rounded-md bg-[#EFF6FF] px-2 py-[3px] font-mono text-[10.5px] font-semibold text-accent">
                          {p.category}
                        </span>
                      ) : (
                        <span className="text-xs text-[#9AA3B2]">—</span>
                      )}
                    </td>
                    <td className={`${tdCls} text-[13px] text-ink-2`}>
                      {p.author?.name ?? "—"}
                    </td>
                    <td className={`${tdCls} text-[13px] text-ink-2`}>
                      {formatDate(p.publishedAt)}
                    </td>
                    <td className={tdCls}>
                      <button
                        type="button"
                        onClick={() => toggleStatus(p)}
                        className={`rounded-badge px-[9px] py-[3px] font-mono text-[10px] font-semibold ${
                          p.status === "PUBLISHED"
                            ? "bg-[#EAFBF2] text-ok"
                            : "bg-[#FFF6E8] text-warn"
                        }`}
                      >
                        {p.status}
                      </button>
                    </td>
                    <td className={tdCls}>
                      <div className="flex items-center justify-end gap-[7px]">
                        <Link
                          href={`/admin/posts/${p.id}`}
                          className="rounded-[9px] border border-[#E6E9EE] px-3 py-1.5 text-xs font-semibold text-[#3F4754] transition-colors hover:bg-[#F5F6F9]"
                        >
                          {t("common.edit")}
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDelete(p.id)}
                          className="rounded-[9px] border border-[#FADADA] px-3 py-1.5 text-xs font-semibold text-danger transition-colors hover:bg-[#FDECEC]"
                        >
                          {t("common.delete")}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
