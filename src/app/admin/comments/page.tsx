"use client";

import { useState, useEffect, useCallback } from "react";
import { Check, X, Clock, MessageCircle, ExternalLink, Trash2 } from "lucide-react";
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
  PENDING: "bg-yellow-50 text-yellow-700 border-yellow-200",
  APPROVED: "bg-green-50 text-green-700 border-green-200",
  REJECTED: "bg-red-50 text-red-700 border-red-200",
};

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
    <section className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-gray-900">
          <MessageCircle size={24} /> {t("comments.title")}
        </h1>
        <div className="flex items-center gap-1 rounded-lg border border-gray-200 bg-white p-0.5">
          {["PENDING", "APPROVED", "REJECTED", ""].map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                filter === s
                  ? "bg-gray-900 text-white"
                  : "text-gray-500 hover:text-gray-900"
              }`}
            >
              {s || t("common.all")}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-gray-300 border-t-gray-900" />
        </div>
      ) : comments.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 p-12 text-center text-sm text-gray-400">
          {t("comments.noComments")}
        </div>
      ) : (
        <div className="space-y-3">
          {comments.map((comment) => {
            const postTitle =
              comment.post.translations[0]?.title || comment.post.slug;
            return (
              <div
                key={comment.id}
                className="rounded-lg border border-gray-200 bg-white p-4"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-100 text-xs font-bold text-gray-500">
                    {comment.authorName
                      .split(" ")
                      .map((n) => n[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-gray-900">
                        {comment.authorName}
                      </span>
                      {comment.authorEmail && (
                        <span className="text-xs text-gray-400">
                          {comment.authorEmail}
                        </span>
                      )}
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${STATUS_COLORS[comment.status] || ""}`}
                      >
                        {comment.status === "PENDING" && <Clock size={10} />}
                        {comment.status === "APPROVED" && <Check size={10} />}
                        {comment.status === "REJECTED" && <X size={10} />}
                        {comment.status}
                      </span>
                      {comment.parentId && (
                        <span className="text-[10px] text-gray-400">
                          {t("comments.reply")}
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-sm text-gray-600 whitespace-pre-line">
                      {comment.content}
                    </p>
                    <div className="mt-2 flex items-center gap-3 text-xs text-gray-400">
                      <span>{formatDate(comment.createdAt)}</span>
                      <span>&middot;</span>
                      <Link
                        href={`/vi/tin-tuc/${comment.post.slug}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 text-blue-600 hover:underline"
                      >
                        {postTitle}
                        <ExternalLink size={10} />
                      </Link>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {comment.status !== "APPROVED" && (
                      <button
                        onClick={() => updateStatus(comment.id, "APPROVED")}
                        disabled={updating === comment.id}
                        className="rounded-md border border-green-200 bg-green-50 p-1.5 text-green-600 transition hover:bg-green-100 disabled:opacity-50"
                        title={t("comments.approve")}
                      >
                        <Check size={14} />
                      </button>
                    )}
                    {comment.status !== "REJECTED" && (
                      <button
                        onClick={() => updateStatus(comment.id, "REJECTED")}
                        disabled={updating === comment.id}
                        className="rounded-md border border-red-200 bg-red-50 p-1.5 text-red-600 transition hover:bg-red-100 disabled:opacity-50"
                        title={t("comments.reject")}
                      >
                        <X size={14} />
                      </button>
                    )}
                    <button
                      onClick={() => deleteComment(comment.id)}
                      className="rounded-md border border-gray-200 bg-white p-1.5 text-gray-400 transition hover:bg-gray-50 hover:text-red-500"
                      title={t("common.delete")}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
