"use client";

import { useEffect, useState, useCallback } from "react";
import { useAdminLocale } from "@/contexts/AdminLocaleContext";
import {
  Plus,
  Trash2,
  Copy,
  Check,
  ExternalLink,
} from "lucide-react";

interface CampaignLink {
  id: string;
  originalUrl: string;
  utmSource: string;
  utmMedium: string | null;
  utmCampaign: string | null;
  utmContent: string | null;
  utmTerm: string | null;
  fullUrl: string;
  clickCount: number;
  createdAt: string;
}

interface Campaign {
  id: string;
  name: string;
  description: string | null;
  status: string;
  links: CampaignLink[];
  createdAt: string;
}

const smallInputCls =
  "h-[38px] w-full rounded-[9px] border border-[#E2E5EA] px-3 text-[12.5px] text-[#0E1116] focus:border-accent focus:outline-none";
const thCls =
  "px-3.5 py-[9px] font-mono text-[10px] font-semibold uppercase tracking-[.05em] text-[#9AA3B2]";

export default function CampaignsPage() {
  const { t } = useAdminLocale();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNewForm, setShowNewForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [linkForm, setLinkForm] = useState({
    campaignId: "",
    originalUrl: "",
    utmSource: "",
    utmMedium: "",
    utmCampaign: "",
    utmContent: "",
    utmTerm: "",
  });

  const fetchCampaigns = useCallback(async () => {
    const res = await fetch("/api/admin/campaigns");
    const data = await res.json();
    setCampaigns(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchCampaigns();
  }, [fetchCampaigns]);

  const createCampaign = async () => {
    if (!newName.trim()) return;
    await fetch("/api/admin/campaigns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newName, description: newDesc }),
    });
    setNewName("");
    setNewDesc("");
    setShowNewForm(false);
    fetchCampaigns();
  };

  const deleteCampaign = async (id: string) => {
    if (!confirm(t("campaigns.confirmDelete"))) return;
    await fetch(`/api/admin/campaigns/${id}`, { method: "DELETE" });
    fetchCampaigns();
  };

  const toggleStatus = async (c: Campaign) => {
    await fetch(`/api/admin/campaigns/${c.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: c.status === "ACTIVE" ? "PAUSED" : "ACTIVE",
      }),
    });
    fetchCampaigns();
  };

  const createLink = async () => {
    if (!linkForm.originalUrl || !linkForm.utmSource || !linkForm.campaignId)
      return;
    const res = await fetch(`/api/admin/campaigns/${linkForm.campaignId}/links`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(linkForm),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      alert(data.error || "Failed to create link");
      return;
    }
    setLinkForm({
      campaignId: "",
      originalUrl: "",
      utmSource: "",
      utmMedium: "",
      utmCampaign: "",
      utmContent: "",
      utmTerm: "",
    });
    fetchCampaigns();
  };

  const deleteLink = async (campaignId: string, linkId: string) => {
    await fetch(`/api/admin/campaigns/${campaignId}/links/${linkId}`, {
      method: "DELETE",
    });
    fetchCampaigns();
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (loading) {
    return (
      <section className="mx-auto max-w-[1100px]">
        <h1 className="text-2xl font-semibold tracking-[-.02em] text-[#0E1116]">
          {t("campaigns.title")}
        </h1>
        <div className="mt-5 animate-pulse space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-[72px] rounded-[16px] bg-[#EEF0F4]" />
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-[1100px]">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-[-.02em] text-[#0E1116]">
          {t("campaigns.title")}
        </h1>
        <button
          onClick={() => setShowNewForm(!showNewForm)}
          className="flex shrink-0 items-center gap-2 rounded-[11px] bg-accent px-[18px] py-[11px] text-[13.5px] font-semibold text-white transition hover:bg-accent-dark"
        >
          <Plus size={15} strokeWidth={2.2} />
          {t("campaigns.newCampaign")}
        </button>
      </div>

      {showNewForm && (
        <div className="mt-5 flex flex-col gap-[11px] rounded-[16px] border border-accent/[.18] bg-accent/[.04] p-5">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder={t("campaigns.campaignName")}
            className="h-[42px] w-full rounded-[11px] border border-[#E2E5EA] bg-white px-3.5 text-[13.5px] text-[#0E1116] focus:border-accent focus:outline-none"
          />
          <input
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder={t("campaigns.descriptionOptional")}
            className="h-[42px] w-full rounded-[11px] border border-[#E2E5EA] bg-white px-3.5 text-[13.5px] text-[#0E1116] focus:border-accent focus:outline-none"
          />
          <div className="flex gap-[9px]">
            <button
              onClick={createCampaign}
              className="rounded-[10px] bg-accent px-[18px] py-2.5 text-[13px] font-semibold text-white transition hover:bg-accent-dark"
            >
              {t("common.create")}
            </button>
            <button
              onClick={() => setShowNewForm(false)}
              className="rounded-[10px] border border-[#E2E5EA] bg-white px-[18px] py-2.5 text-[13px] font-semibold text-[#3F4754] transition hover:border-ink"
            >
              {t("common.cancel")}
            </button>
          </div>
        </div>
      )}

      {campaigns.length === 0 && (
        <div className="mt-5 rounded-[16px] border border-dashed border-[#D8DCE3] p-12 text-center text-[13px] text-ink-3">
          {t("campaigns.noCampaigns")}
        </div>
      )}

      <div className="mt-5 flex flex-col gap-3">
        {campaigns.map((c) => {
          const expanded = expandedId === c.id;
          return (
            <div
              key={c.id}
              className="overflow-hidden rounded-[16px] border border-[#ECEEF2] bg-white"
            >
              <div
                onClick={() => setExpandedId(expanded ? null : c.id)}
                className="flex cursor-pointer items-center justify-between gap-3 px-5 py-[18px]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="shrink-0 text-[#B0B7C2]">
                    {expanded ? "▾" : "▸"}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-[14.5px] font-semibold text-[#0E1116]">
                      {c.name}
                    </div>
                    {c.description && (
                      <div className="mt-0.5 truncate text-xs text-[#8A93A3]">
                        {c.description}
                      </div>
                    )}
                  </div>
                </div>
                <div
                  className="flex shrink-0 items-center gap-3"
                  onClick={(e) => e.stopPropagation()}
                >
                  <span className="font-mono text-[11.5px] text-[#8A93A3]">
                    {c.links.length}{" "}
                    {c.links.length === 1
                      ? t("campaigns.links")
                      : t("campaigns.linksPlural")}
                  </span>
                  <button
                    onClick={() => toggleStatus(c)}
                    className={`rounded-badge px-[11px] py-1 font-mono text-[10px] font-semibold ${
                      c.status === "ACTIVE"
                        ? "bg-[#EAFBF2] text-ok"
                        : "bg-[#F2F4F7] text-[#8A93A3]"
                    }`}
                  >
                    {c.status}
                  </button>
                  <button
                    onClick={() => deleteCampaign(c.id)}
                    className="text-[#B0B7C2] transition-colors hover:text-danger"
                  >
                    <Trash2 size={15} strokeWidth={1.8} />
                  </button>
                </div>
              </div>

              {expanded && (
                <div className="border-t border-line-soft px-5 py-[18px]">
                  {c.links.length > 0 && (
                    <>
                      <div className="mb-2.5 font-mono text-[10.5px] uppercase tracking-[.06em] text-[#9AA3B2]">
                        {t("campaigns.generatedLinks")}
                      </div>
                      <div className="overflow-x-auto rounded-[12px] border border-[#ECEEF2]">
                        <table className="w-full border-collapse text-left">
                          <thead>
                            <tr className="border-b border-line-soft bg-[#FAFBFC]">
                              <th className={thCls}>{t("analytics.source")}</th>
                              <th className={thCls}>Medium</th>
                              <th className={thCls}>Campaign</th>
                              <th className={`${thCls} text-right`}>
                                {t("campaigns.clicks")}
                              </th>
                              <th className={`${thCls} text-right`}>
                                {t("common.actions")}
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {c.links.map((link) => (
                              <tr
                                key={link.id}
                                className="border-t border-[#F4F5F8] transition-colors hover:bg-[#FAFBFC]"
                              >
                                <td className="px-3.5 py-[9px] text-[12.5px] font-semibold text-accent">
                                  {link.utmSource}
                                </td>
                                <td className="px-3.5 py-[9px] text-[12.5px] text-ink-2">
                                  {link.utmMedium || "—"}
                                </td>
                                <td className="px-3.5 py-[9px] text-[12.5px] text-ink-2">
                                  {link.utmCampaign || "—"}
                                </td>
                                <td className="px-3.5 py-[9px] text-right font-mono text-[12.5px] text-[#0E1116]">
                                  {link.clickCount}
                                </td>
                                <td className="px-3.5 py-[9px]">
                                  <div className="flex items-center justify-end gap-1">
                                    <button
                                      onClick={() =>
                                        copyToClipboard(link.fullUrl, link.id)
                                      }
                                      className="flex h-[30px] w-[30px] items-center justify-center rounded-[9px] text-ink-3 transition-colors hover:bg-[#F2F4F7] hover:text-accent"
                                      title={t("campaigns.copyFullUrl")}
                                    >
                                      {copiedId === link.id ? (
                                        <Check size={14} className="text-ok" />
                                      ) : (
                                        <Copy size={14} />
                                      )}
                                    </button>
                                    <a
                                      href={link.fullUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="flex h-[30px] w-[30px] items-center justify-center rounded-[9px] text-ink-3 transition-colors hover:bg-[#F2F4F7] hover:text-accent"
                                      title={t("campaigns.openLink")}
                                    >
                                      <ExternalLink size={14} />
                                    </a>
                                    <button
                                      onClick={() => deleteLink(c.id, link.id)}
                                      className="flex h-[30px] w-[30px] items-center justify-center rounded-[9px] text-ink-3 transition-colors hover:bg-[#FDECEC] hover:text-danger"
                                      title={t("campaigns.deleteLink")}
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}

                  <div className="mt-3 grid grid-cols-1 gap-[9px] sm:grid-cols-[2fr_1fr_1fr]">
                    <input
                      value={
                        linkForm.campaignId === c.id ? linkForm.originalUrl : ""
                      }
                      onChange={(e) =>
                        setLinkForm({
                          ...linkForm,
                          campaignId: c.id,
                          originalUrl: e.target.value,
                        })
                      }
                      onFocus={() =>
                        linkForm.campaignId !== c.id &&
                        setLinkForm({ ...linkForm, campaignId: c.id })
                      }
                      placeholder={t("campaigns.originalUrl")}
                      className={smallInputCls}
                    />
                    <input
                      value={
                        linkForm.campaignId === c.id ? linkForm.utmSource : ""
                      }
                      onChange={(e) =>
                        setLinkForm({
                          ...linkForm,
                          campaignId: c.id,
                          utmSource: e.target.value,
                        })
                      }
                      placeholder="utm_source *"
                      className={smallInputCls}
                    />
                    <button
                      onClick={createLink}
                      disabled={
                        linkForm.campaignId !== c.id ||
                        !linkForm.originalUrl ||
                        !linkForm.utmSource
                      }
                      className="h-[38px] rounded-[9px] bg-accent text-[12.5px] font-semibold text-white transition hover:bg-accent-dark disabled:opacity-50"
                    >
                      {t("campaigns.generateLink")}
                    </button>
                  </div>
                  <div className="mt-[9px] grid grid-cols-1 gap-[9px] sm:grid-cols-3">
                    <input
                      value={
                        linkForm.campaignId === c.id ? linkForm.utmMedium : ""
                      }
                      onChange={(e) =>
                        setLinkForm({
                          ...linkForm,
                          campaignId: c.id,
                          utmMedium: e.target.value,
                        })
                      }
                      placeholder="utm_medium (e.g. cpc)"
                      className={smallInputCls}
                    />
                    <input
                      value={
                        linkForm.campaignId === c.id ? linkForm.utmCampaign : ""
                      }
                      onChange={(e) =>
                        setLinkForm({
                          ...linkForm,
                          campaignId: c.id,
                          utmCampaign: e.target.value,
                        })
                      }
                      placeholder="utm_campaign (e.g. summer_sale)"
                      className={smallInputCls}
                    />
                    <input
                      value={
                        linkForm.campaignId === c.id ? linkForm.utmContent : ""
                      }
                      onChange={(e) =>
                        setLinkForm({
                          ...linkForm,
                          campaignId: c.id,
                          utmContent: e.target.value,
                        })
                      }
                      placeholder="utm_content (optional)"
                      className={smallInputCls}
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
