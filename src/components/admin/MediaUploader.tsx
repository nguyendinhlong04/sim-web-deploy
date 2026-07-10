"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Copy, Image as ImageIcon, Loader2, Trash2 } from "lucide-react";
import { useAdminLocale } from "@/contexts/AdminLocaleContext";

type MediaItem = {
  name: string;
  url: string;
  size: number;
  contentType: string;
  updated: string;
};

function formatSize(bytes: number): string {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function MediaUploader() {
  const { t } = useAdminLocale();
  const [status, setStatus] = useState("");
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [dragOver, setDragOver] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchLibrary = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/media");
      if (!res.ok) return;
      const data = await res.json();
      setItems(Array.isArray(data.items) ? data.items : []);
    } catch {
      /* keep whatever is shown */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchLibrary();
  }, [fetchLibrary]);

  const handleUpload = async (file: File) => {
    setStatus(t("common.uploading"));
    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch("/api/upload", {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      setStatus(t("common.uploadFailed"));
      return;
    }

    const data = await response.json();
    setStatus(data.url ? t("media.uploaded") : t("media.uploadComplete"));
    if (data.url) {
      void fetchLibrary();
    }
  };

  const copyUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(url);
      setTimeout(() => setCopiedUrl(null), 1500);
    } catch {
      /* ignore */
    }
  };

  const deleteFile = async (item: MediaItem) => {
    if (!window.confirm(t("media.deleteConfirm"))) return;
    setDeleting(item.name);
    try {
      const res = await fetch(
        `/api/admin/media?name=${encodeURIComponent(item.name)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        setItems((prev) => prev.filter((f) => f.name !== item.name));
      }
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div>
      {/* Drop zone */}
      <div
        className={`mt-[22px] rounded-[18px] border-2 border-dashed p-8 text-center transition-all sm:p-12 ${
          dragOver
            ? "border-accent bg-[#F5F8FF]"
            : "border-[#D6DAE2] bg-white hover:border-accent hover:bg-[#F5F8FF]"
        }`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          const file = e.dataTransfer.files?.[0];
          if (file) {
            void handleUpload(file);
          }
        }}
      >
        <input
          ref={fileInputRef}
          accept="image/*"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) {
              void handleUpload(file);
            }
            event.target.value = "";
          }}
          type="file"
        />
        <div className="mx-auto flex h-[52px] w-[52px] items-center justify-center rounded-[14px] bg-[#EFF6FF] text-accent">
          <ImageIcon size={24} strokeWidth={1.7} />
        </div>
        <p className="mt-4 text-sm text-ink-2">
          {t("common.dragDropOrBrowse")}{" "}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="font-semibold text-accent"
          >
            {t("common.browse")}
          </button>
        </p>
        <p className="mt-1.5 text-xs text-[#A6AEBB]">PNG, JPG, GIF, WebP</p>
        {status && (
          <p className="mt-3 font-mono text-[11px] text-ink-2">{status}</p>
        )}
      </div>

      {/* Library */}
      <div className="mt-7">
        <div className="mb-3 flex items-baseline justify-between">
          <span className="font-mono text-[10.5px] uppercase tracking-[.06em] text-[#9AA3B2]">
            {t("media.recentUploads")}
          </span>
          {!loading && items.length > 0 && (
            <span className="font-mono text-[10.5px] text-[#9AA3B2]">
              {items.length} file
            </span>
          )}
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 rounded-[13px] border border-[#ECEEF2] bg-white py-10 text-ink-3">
            <Loader2 size={16} className="animate-spin" />
            <span className="text-[13px]">{t("common.loading")}</span>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {items.length > 0
              ? items.map((item) => (
                  <div
                    key={item.name}
                    className="group relative aspect-square overflow-hidden rounded-[13px] border border-[#ECEEF2] bg-[#F7F9FC]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.url}
                      alt={item.name}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-[rgba(14,17,22,.45)] opacity-0 transition-opacity group-hover:opacity-100">
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => void copyUrl(item.url)}
                          title={
                            copiedUrl === item.url
                              ? t("media.copied")
                              : t("media.copyUrl")
                          }
                          className="flex h-[30px] w-[30px] items-center justify-center rounded-[9px] bg-white text-ink-2 transition hover:text-accent"
                        >
                          {copiedUrl === item.url ? (
                            <Check
                              size={14}
                              strokeWidth={2.2}
                              className="text-ok"
                            />
                          ) : (
                            <Copy size={14} strokeWidth={1.8} />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteFile(item)}
                          title={t("media.deleteFile")}
                          disabled={deleting === item.name}
                          className="flex h-[30px] w-[30px] items-center justify-center rounded-[9px] bg-white text-ink-2 transition hover:text-danger disabled:opacity-60"
                        >
                          {deleting === item.name ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <Trash2 size={14} strokeWidth={1.8} />
                          )}
                        </button>
                      </div>
                      {item.size > 0 && (
                        <span className="font-mono text-[9.5px] text-white/80">
                          {formatSize(item.size)}
                        </span>
                      )}
                    </div>
                  </div>
                ))
              : Array.from({ length: 6 }, (_, i) => (
                  <div
                    key={i}
                    className="aspect-square rounded-[13px] border border-[#ECEEF2] bg-[repeating-linear-gradient(135deg,#F1F4F8_0_8px,#F7F9FC_8px_16px)]"
                  />
                ))}
          </div>
        )}
      </div>
    </div>
  );
}
