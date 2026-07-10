"use client";

import { useState, useEffect, useCallback } from "react";
import { Check, X, MessageCircle, ExternalLink, Trash2 } from "lucide-react";
import Link from "next/link";
import { useAdminLocale } from "@/contexts/AdminLocaleContext";

type Comment = {
  id: string;
  authorName: string;
  authorEmail?: string | null;
  content: string;
  status: string;
  locale: string;
  createdAt: string;
  parentId?: string | null;
  post: {
    slug: string;
    translations: { title: string; locale: string }[];
  };
};

const STATUS_COLORS: Record<string, string> = {
  PENDING: "bg-[#FFF6E8] text-warn",
  APPROVED: "bg-[#EAFBF2] text-ok",
  REJECTED: "bg-[#FDECEC] text-danger",
};

const FILTERS = [
  { key: "PENDING", labelKey: "comments.filterPending" },
  { key: "APPROVED", labelKey: "comments.filterApproved" },
  { key: "REJECTED", labelKey: "comments.filterRejected" },
  { key: "", labelKey: "common.all" },
];

export default function AdminCommentsPage() {
  const { t } = useAdminLocale();
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("PENDING");
  const [updating, setUpdating] = useState<string | null>(null);

  const fetchComments = useCallback(async () => {
    setLoading(true);
    try {
      const params = filter ? `?status=${filter}` : "";
      const res = await fetch(`/api/admin/comments${params}`);
      if (res.ok) {
        const data = await res.json();
        setComments(data.items);
      }
    } catch { /* ignore */ }
    setLoading(false);
  }, [filter]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  const updateStatus = async (id: string, status: string) => {
    setUpdating(id);
    try {
      const res = await fetch("/api/admin/comments", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      if (res.ok) {
        setComments((prev) =>
          prev.map((c) => (c.id === id ? { ...c, status } : c))
        );
      }
    } catch { /* ignore */ }
    setUpdating(null);
  };

  const deleteComment = async (id: string) => {
    if (!confirm(t("comments.confirmDelete"))) return;
    try {
      const res = await fetch(`/api/admin/comments?id=${id}`, { method: "DELETE" });
      if (res.ok) {
        setComments((prev) => prev.filter((c) => c.id !== id));
      }
    } catch { /* ignore */ }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString("en", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <section className="mx-auto w-full max-w-[900px]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-2.5 text-2xl font-semibold tracking-[-.02em]">
          <MessageCircle size={21} strokeWidth={1.8} className="text-accent" />
          {t("comments.title")}
        </h1>
        <div className="flex gap-[3px] rounded-[11px] border border-[#E9EBF0] bg-white p-1">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`rounded-lg px-3.5 py-[7px] text-xs transition ${
                filter === f.key
                  ? "bg-[#0E1116] font-semibold text-white"
                  : "font-medium text-[#8A93A3] hover:text-[#0E1116]"
              }`}
            >
              {t(f.labelKey)}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#E6E9EE] border-t-accent" />
        </div>
      ) : comments.length === 0 ? (
        <div className="mt-[22px] rounded-2xl border border-dashed border-[#D6DAE2] bg-white p-12 text-center text-[13.5px] text-[#A6AEBB]">
          {t("comments.noComments")}
        </div>
      ) : (
        <div className="mt-[22px] flex flex-col gap-3">
          {comments.map((comment) => {
            const postTitle =
              comment.post.translations[0]?.title || comment.post.slug;
            return (
              <div
                key={comment.id}
                className="flex gap-3.5 rounded-2xl border border-[#ECEEF2] bg-white p-[18px]"
              >
                <div className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full bg-[#F2F4F7] text-xs font-bold text-ink-2">
                  {comment.authorName
                    .split(" ")
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-[9px]">
                    <span className="text-[13.5px] font-semibold text-[#0E1116]">
                      {comment.authorName}
                    </span>
                    {comment.authorEmail && (
                      <span className="text-[11.5px] text-[#A6AEBB]">
                        {comment.authorEmail}
                      </span>
                    )}
                    <span
                      className={`inline-flex items-center gap-1 rounded-badge px-2 py-[3px] font-mono text-[9.5px] font-semibold ${STATUS_COLORS[comment.status] || "bg-[#F2F4F7] text-ink-3"}`}
                    >
                      {comment.status}
                    </span>
                    {comment.parentId && (
                      <span className="text-[10px] text-[#A6AEBB]">
                        {t("comments.reply")}
                      </span>
                    )}
                  </div>
                  <p className="mt-[9px] whitespace-pre-line text-[13.5px] leading-[1.55] text-[#3F4754]">
                    {comment.content}
                  </p>
                  <div className="mt-[9px] flex flex-wrap items-center gap-[9px] text-[11.5px] text-[#A6AEBB]">
                    <span>{formatDate(comment.createdAt)}</span>
                    <span>&middot;</span>
                    <Link
                      href={`/vi/tin-tuc/${comment.post.slug}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 text-accent hover:underline"
                    >
                      {postTitle}
                      <ExternalLink size={10} strokeWidth={2.2} />
                    </Link>
                  </div>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  {comment.status !== "APPROVED" && (
                    <button
                      onClick={() => updateStatus(comment.id, "APPROVED")}
                      disabled={updating === comment.id}
                      className="flex h-[30px] w-[30px] items-center justify-center rounded-[9px] bg-[#EAFBF2] text-ok transition hover:bg-[#D8F5E6] disabled:opacity-50"
                      title={t("comments.approve")}
                    >
                      <Check size={15} strokeWidth={2.2} />
                    </button>
                  )}
                  {comment.status !== "REJECTED" && (
                    <button
                      onClick={() => updateStatus(comment.id, "REJECTED")}
                      disabled={updating === comment.id}
                      className="flex h-[30px] w-[30px] items-center justify-center rounded-[9px] bg-[#FDECEC] text-danger transition hover:bg-[#FBDCDC] disabled:opacity-50"
                      title={t("comments.reject")}
                    >
                      <X size={15} strokeWidth={2.2} />
                    </button>
                  )}
                  <button
                    onClick={() => deleteComment(comment.id)}
                    className="flex h-[30px] w-[30px] items-center justify-center rounded-[9px] bg-[#F5F6F9] text-[#A6AEBB] transition hover:text-danger"
                    title={t("common.delete")}
                  >
                    <Trash2 size={14} strokeWidth={1.8} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
