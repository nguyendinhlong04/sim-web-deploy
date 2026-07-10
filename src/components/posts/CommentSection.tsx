"use client";

import { useState, useEffect, useCallback } from "react";
import { useTranslations } from "next-intl";
import { MessageCircle, Reply, Send, User, Clock } from "lucide-react";

type Comment = {
  id: string;
  authorName: string;
  authorEmail?: string | null;
  content: string;
  createdAt: string;
  replies: Comment[];
};

type CommentSectionProps = {
  postSlug: string;
  locale: string;
};

function timeAgo(dateStr: string, locale: string, labels: { hoursAgo: string; minutesAgo: string; justNow: string }): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) return date.toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" });
  if (hours > 0) return labels.hoursAgo.replace("{hours}", String(hours));
  if (minutes > 0) return labels.minutesAgo.replace("{minutes}", String(minutes));
  return labels.justNow;
}

function CommentForm({
  onSubmit,
  loading,
  isReply = false,
  onCancel,
  labels,
}: {
  onSubmit: (data: { authorName: string; authorEmail: string; content: string }) => void;
  loading: boolean;
  isReply?: boolean;
  onCancel?: () => void;
  labels: { yourName: string; emailOptional: string; writeReply: string; shareThoughts: string; posting: string; reply: string; postComment: string; cancel: string };
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [content, setContent] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !content.trim()) return;
    onSubmit({ authorName: name.trim(), authorEmail: email.trim(), content: content.trim() });
    setContent("");
  };

  return (
    <form onSubmit={handleSubmit} className={`space-y-3 ${isReply ? "" : "mt-6"}`}>
      <div className="grid gap-3 sm:grid-cols-2">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={labels.yourName}
          required
          className="w-full rounded-input border border-[#E2E5EA] bg-white px-3.5 py-2.5 text-sm text-ink transition placeholder:text-ink-3 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
        />
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={labels.emailOptional}
          className="w-full rounded-input border border-[#E2E5EA] bg-white px-3.5 py-2.5 text-sm text-ink transition placeholder:text-ink-3 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
        />
      </div>
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder={isReply ? labels.writeReply : labels.shareThoughts}
        required
        rows={isReply ? 2 : 4}
        className="w-full resize-none rounded-input border border-[#E2E5EA] bg-white px-3.5 py-2.5 text-sm text-ink transition placeholder:text-ink-3 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
      />
      <div className="flex items-center gap-2">
        <button
          type="submit"
          disabled={loading || !name.trim() || !content.trim()}
          className="inline-flex items-center gap-1.5 rounded-[12px] bg-accent px-[18px] py-2.5 text-sm font-semibold text-white transition hover:bg-accent-dark disabled:opacity-50"
        >
          <Send size={14} strokeWidth={1.7} />
          {loading ? labels.posting : isReply ? labels.reply : labels.postComment}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel}
            className="rounded-[12px] px-3 py-2 text-sm font-medium text-ink-2 transition-colors hover:text-ink">
            {labels.cancel}
          </button>
        )}
      </div>
    </form>
  );
}

function CommentItem({
  comment,
  locale,
  onReply,
  labels,
  timeLabels,
}: {
  comment: Comment;
  locale: string;
  onReply: (parentId: string, data: { authorName: string; authorEmail: string; content: string }) => Promise<void>;
  labels: { yourName: string; emailOptional: string; writeReply: string; shareThoughts: string; posting: string; reply: string; postComment: string; cancel: string };
  timeLabels: { hoursAgo: string; minutesAgo: string; justNow: string };
}) {
  const [showReplyForm, setShowReplyForm] = useState(false);
  const [replyLoading, setReplyLoading] = useState(false);

  const handleReply = async (data: { authorName: string; authorEmail: string; content: string }) => {
    setReplyLoading(true);
    await onReply(comment.id, data);
    setReplyLoading(false);
    setShowReplyForm(false);
  };

  const initials = comment.authorName
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="space-y-4">
      <div className="flex gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F2F4F7] font-mono text-xs font-semibold text-ink-2">
          {initials || <User size={14} strokeWidth={1.7} />}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-ink">{comment.authorName}</span>
            <span className="flex items-center gap-1 font-mono text-[10.5px] text-ink-3">
              <Clock size={10} strokeWidth={1.7} />
              {timeAgo(comment.createdAt, locale, timeLabels)}
            </span>
          </div>
          <p className="mt-1 text-sm leading-[1.6] text-[#3F4754] whitespace-pre-line">{comment.content}</p>
          <button
            type="button"
            onClick={() => setShowReplyForm(!showReplyForm)}
            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-ink-3 transition-colors hover:text-accent"
          >
            <Reply size={12} strokeWidth={1.7} /> {labels.reply}
          </button>

          {showReplyForm && (
            <div className="mt-3">
              <CommentForm
                onSubmit={handleReply}
                loading={replyLoading}
                isReply
                onCancel={() => setShowReplyForm(false)}
                labels={labels}
              />
            </div>
          )}
        </div>
      </div>

      {comment.replies.length > 0 && (
        <div className="ml-12 space-y-4 border-l-2 border-line-soft pl-4">
          {comment.replies.map((reply) => (
            <div key={reply.id} className="flex gap-3">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F2F4F7] font-mono text-[10px] font-semibold text-ink-2">
                {reply.authorName.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-ink">{reply.authorName}</span>
                  <span className="font-mono text-[10.5px] text-ink-3">{timeAgo(reply.createdAt, locale, timeLabels)}</span>
                </div>
                <p className="mt-0.5 text-sm leading-[1.6] text-[#3F4754] whitespace-pre-line">{reply.content}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function CommentSection({ postSlug, locale }: CommentSectionProps) {
  const t = useTranslations("Comments");
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const formLabels = {
    yourName: t("yourName"),
    emailOptional: t("emailOptional"),
    writeReply: t("writeReply"),
    shareThoughts: t("shareThoughts"),
    posting: t("posting"),
    reply: t("reply"),
    postComment: t("postComment"),
    cancel: t("cancel"),
  };
  const timeLabels = {
    hoursAgo: t.raw("hoursAgo") as string,
    minutesAgo: t.raw("minutesAgo") as string,
    justNow: t("justNow"),
  };

  const fetchComments = useCallback(async () => {
    try {
      const res = await fetch(`/api/posts/${postSlug}/comments`);
      if (res.ok) {
        const data = await res.json();
        setComments(data.items);
      }
    } catch { /* ignore */ }
    setLoading(false);
  }, [postSlug]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  const handleSubmit = async (data: {
    authorName: string;
    authorEmail: string;
    content: string;
  }) => {
    setPosting(true);
    try {
      const res = await fetch(`/api/posts/${postSlug}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, locale }),
      });
      if (res.ok) {
        setSubmitted(true);
        setTimeout(() => setSubmitted(false), 5000);
      }
    } catch { /* ignore */ }
    setPosting(false);
  };

  const handleReply = async (
    parentId: string,
    data: { authorName: string; authorEmail: string; content: string }
  ) => {
    try {
      const res = await fetch(`/api/posts/${postSlug}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, parentId, locale }),
      });
      if (res.ok) {
        setSubmitted(true);
        setTimeout(() => setSubmitted(false), 5000);
      }
    } catch { /* ignore */ }
  };

  return (
    <div>
      <h3 className="flex items-center gap-2 text-xl font-semibold tracking-[-.01em] text-ink">
        <MessageCircle size={20} strokeWidth={1.7} />
        {t("title")}
        {comments.length > 0 && (
          <span className="rounded-badge bg-[#F2F4F7] px-2.5 py-0.5 font-mono text-xs font-medium text-ink-2">
            {comments.length}
          </span>
        )}
      </h3>

      {submitted && (
        <div className="mt-4 rounded-[12px] bg-ok/10 px-4 py-3 text-sm font-medium text-ok">
          {t("submitted")}
        </div>
      )}

      <CommentForm onSubmit={handleSubmit} loading={posting} labels={formLabels} />

      {/* Comments list */}
      <div className="mt-8 space-y-6">
        {loading ? (
          <div className="flex justify-center py-8">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-line border-t-accent" />
          </div>
        ) : comments.length === 0 ? (
          <p className="py-6 text-center text-sm text-ink-3">
            {t("noComments")}
          </p>
        ) : (
          comments.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              locale={locale}
              onReply={handleReply}
              labels={formLabels}
              timeLabels={timeLabels}
            />
          ))
        )}
      </div>
    </div>
  );
}
