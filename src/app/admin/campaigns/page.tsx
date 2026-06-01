"use client";

import { useEffect, useState, useCallback } from "react";
import { useAdminLocale } from "@/contexts/AdminLocaleContext";
import {
  Plus,
  Trash2,
  Copy,
  Check,
  Link as LinkIcon,
  ExternalLink,
  ChevronDown,
  ChevronUp,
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
      <section className="space-y-4">
        <h1 className="text-2xl font-semibold text-gray-900">{t("campaigns.title")}</h1>
        <div className="animate-pulse space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 rounded-lg bg-gray-100" />
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-900">
          {t("campaigns.title")}
        </h1>
        <button
          onClick={() => setShowNewForm(!showNewForm)}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          {t("campaigns.newCampaign")}
        </button>
      </div>

      {showNewForm && (
        <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-5 space-y-3">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder={t("campaigns.campaignName")}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          <input
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder={t("campaigns.descriptionOptional")}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          <div className="flex gap-2">
            <button
              onClick={createCampaign}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              {t("common.create")}
            </button>
            <button
              onClick={() => setShowNewForm(false)}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600 hover:bg-gray-50"
            >
              {t("common.cancel")}
            </button>
          </div>
        </div>
      )}

      {campaigns.length === 0 && (
        <div className="rounded-xl border border-dashed border-gray-300 p-12 text-center text-sm text-gray-500">
          {t("campaigns.noCampaigns")}
        </div>
      )}

      <div className="space-y-4">
        {campaigns.map((c) => (
          <div
            key={c.id}
            className="rounded-xl border border-gray-200 bg-white shadow-sm"
          >
            <div className="flex items-center justify-between p-5">
              <div className="flex items-center gap-3">
                <button
                  onClick={() =>
                    setExpandedId(expandedId === c.id ? null : c.id)
                  }
                  className="text-gray-400 hover:text-gray-600"
                >
                  {expandedId === c.id ? (
                    <ChevronUp className="h-5 w-5" />
                  ) : (
                    <ChevronDown className="h-5 w-5" />
                  )}
                </button>
                <div>
                  <h3 className="font-semibold text-gray-900">{c.name}</h3>
                  {c.description && (
                    <p className="text-sm text-gray-500">{c.description}</p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-gray-500">
                  {c.links.length} link{c.links.length !== 1 ? "s" : ""}
                </span>
                <button
                  onClick={() => toggleStatus(c)}
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    c.status === "ACTIVE"
                      ? "bg-green-100 text-green-700"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {c.status}
                </button>
                <button
                  onClick={() => deleteCampaign(c.id)}
                  className="text-gray-400 hover:text-red-500"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            {expandedId === c.id && (
              <div className="border-t border-gray-100 p-5 space-y-4">
                <div className="rounded-lg border border-gray-200 bg-gray-50/50 p-4 space-y-3">
                  <h4 className="text-sm font-medium text-gray-700 flex items-center gap-2">
                    <LinkIcon className="h-4 w-4" />
                    {t("campaigns.addUtmLink")}
                  </h4>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      value={
                        linkForm.campaignId === c.id
                          ? linkForm.originalUrl
                          : ""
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
                      placeholder="Original URL *"
                      className="col-span-2 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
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
                      placeholder="utm_source * (e.g. facebook)"
                      className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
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
                      className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                    <input
                      value={
                        linkForm.campaignId === c.id
                          ? linkForm.utmCampaign
                          : ""
                      }
                      onChange={(e) =>
                        setLinkForm({
                          ...linkForm,
                          campaignId: c.id,
                          utmCampaign: e.target.value,
                        })
                      }
                      placeholder="utm_campaign (e.g. summer_sale)"
                      className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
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
                      className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <button
                    onClick={createLink}
                    disabled={
                      linkForm.campaignId !== c.id ||
                      !linkForm.originalUrl ||
                      !linkForm.utmSource
                    }
                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {t("campaigns.generateLink")}
                  </button>
                </div>

                {c.links.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium text-gray-700">
                      {t("campaigns.generatedLinks")}
                    </h4>
                    <div className="overflow-hidden rounded-lg border border-gray-200">
                      <table className="w-full text-sm">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-4 py-2.5 text-left font-medium text-gray-600">
                              {t("analytics.source")}
                            </th>
                            <th className="px-4 py-2.5 text-left font-medium text-gray-600">
                              Medium
                            </th>
                            <th className="px-4 py-2.5 text-left font-medium text-gray-600">
                              Campaign
                            </th>
                            <th className="px-4 py-2.5 text-right font-medium text-gray-600">
                              {t("campaigns.clicks")}
                            </th>
                            <th className="px-4 py-2.5 text-right font-medium text-gray-600">
                              {t("common.actions")}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {c.links.map((link) => (
                            <tr key={link.id} className="hover:bg-gray-50/50">
                              <td className="px-4 py-2.5 font-medium text-blue-600">
                                {link.utmSource}
                              </td>
                              <td className="px-4 py-2.5 text-gray-600">
                                {link.utmMedium || "—"}
                              </td>
                              <td className="px-4 py-2.5 text-gray-600">
                                {link.utmCampaign || "—"}
                              </td>
                              <td className="px-4 py-2.5 text-right font-mono text-gray-900">
                                {link.clickCount}
                              </td>
                              <td className="px-4 py-2.5">
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    onClick={() =>
                                      copyToClipboard(link.fullUrl, link.id)
                                    }
                                    className="text-gray-400 hover:text-blue-600"
                                    title={t("campaigns.copyFullUrl")}
                                  >
                                    {copiedId === link.id ? (
                                      <Check className="h-4 w-4 text-green-500" />
                                    ) : (
                                      <Copy className="h-4 w-4" />
                                    )}
                                  </button>
                                  <a
                                    href={link.fullUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-gray-400 hover:text-blue-600"
                                    title={t("campaigns.openLink")}
                                  >
                                    <ExternalLink className="h-4 w-4" />
                                  </a>
                                  <button
                                    onClick={() => deleteLink(c.id, link.id)}
                                    className="text-gray-400 hover:text-red-500"
                                    title={t("campaigns.deleteLink")}
                                  >
                                    <Trash2 className="h-4 w-4" />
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
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
