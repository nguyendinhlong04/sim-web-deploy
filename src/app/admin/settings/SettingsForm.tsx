"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  Check,
  Database,
  Image as ImageIcon,
  Upload,
} from "lucide-react";
import { useAdminLocale } from "@/contexts/AdminLocaleContext";

export type SiteConfigForm = {
  companyName: string;
  companyDesc: string;
  companyAddress: string;
  companyPhone: string;
  companyEmail: string;
  logoUrl: string;
  gcsProjectId: string;
  gcsBucketName: string;
  gcsClientEmail: string;
  gcsPrivateKey: string;
};

const labelCls = "mb-[7px] block text-[12.5px] font-semibold text-[#3F4754]";
const inputCls =
  "h-[42px] w-full rounded-[11px] border border-[#E2E5EA] px-3.5 text-[13.5px] text-[#0E1116] focus:border-accent focus:outline-none";
const textareaCls =
  "w-full rounded-[11px] border border-[#E2E5EA] px-3.5 py-[11px] text-[13.5px] text-[#0E1116] focus:border-accent focus:outline-none";

function SectionHeader({
  icon,
  tint,
  title,
}: {
  icon: React.ReactNode;
  tint: string;
  title: string;
}) {
  return (
    <div className="flex items-center gap-[11px]">
      <span
        className={`flex h-[34px] w-[34px] items-center justify-center rounded-[10px] ${tint}`}
      >
        {icon}
      </span>
      <h2 className="text-[15.5px] font-semibold text-[#0E1116]">{title}</h2>
    </div>
  );
}

export default function SettingsForm({ initialData }: { initialData: SiteConfigForm }) {
  const router = useRouter();
  const { t } = useAdminLocale();
  const [form, setForm] = useState<SiteConfigForm>(initialData);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [uploadStatus, setUploadStatus] = useState("");

  const handleChange = (field: keyof SiteConfigForm, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("saving");

    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }
      if (!res.ok) throw new Error("Save failed");

      const data = await res.json();
      setForm((prev) => ({
        ...prev,
        gcsPrivateKey: data.gcsPrivateKey ?? "",
      }));
      setStatus("saved");
      setTimeout(() => setStatus("idle"), 2000);
    } catch {
      setStatus("error");
      setTimeout(() => setStatus("idle"), 3000);
    }
  };

  const handleLogoUpload = async (file: File) => {
    setUploadStatus(t("common.uploading"));
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        setUploadStatus(t("common.uploadFailed"));
        return;
      }

      const data = await res.json();
      if (data.url) {
        handleChange("logoUrl", data.url);
        setUploadStatus(t("common.uploadedSuccessfully"));
      } else {
        setUploadStatus(t("common.uploadFailed"));
      }
    } catch {
      setUploadStatus(t("common.uploadFailed"));
    }

    setTimeout(() => setUploadStatus(""), 3000);
  };

  return (
    <section className="mx-auto max-w-[860px]">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-[-.02em] text-[#0E1116]">
          {t("settings.title")}
        </h1>
        {status === "saved" && (
          <span className="inline-flex items-center gap-1.5 rounded-badge bg-[#EAFBF2] px-3 py-1.5 font-mono text-[11px] font-semibold text-ok">
            <Check size={13} strokeWidth={2.2} />
            {t("common.saved")}
          </span>
        )}
        {status === "error" && (
          <span className="inline-flex items-center gap-1.5 rounded-badge bg-[#FDECEC] px-3 py-1.5 font-mono text-[11px] font-semibold text-danger">
            {t("common.errorOccurred")}
          </span>
        )}
      </div>

      <form onSubmit={handleSubmit}>
        {/* Section 1: Company Information */}
        <div className="mt-6 rounded-[18px] border border-[#ECEEF2] bg-white p-[26px]">
          <SectionHeader
            icon={<Building2 size={17} strokeWidth={1.7} />}
            tint="bg-[#EFF6FF] text-accent"
            title={t("settings.companyInfo")}
          />
          <div className="mt-5 flex flex-col gap-4">
            <div>
              <label className={labelCls}>{t("settings.companyName")}</label>
              <input
                type="text"
                className={inputCls}
                value={form.companyName}
                onChange={(e) => handleChange("companyName", e.target.value)}
                placeholder={t("settings.companyNamePlaceholder")}
              />
            </div>
            <div>
              <label className={labelCls}>{t("settings.descriptionLabel")}</label>
              <textarea
                className={`${textareaCls} min-h-[76px] resize-y`}
                value={form.companyDesc}
                onChange={(e) => handleChange("companyDesc", e.target.value)}
                placeholder={t("settings.descriptionPlaceholder")}
              />
            </div>
            <div>
              <label className={labelCls}>{t("settings.address")}</label>
              <textarea
                className={`${textareaCls} min-h-[58px] resize-y`}
                value={form.companyAddress}
                onChange={(e) => handleChange("companyAddress", e.target.value)}
                placeholder={t("settings.addressPlaceholder")}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelCls}>{t("settings.phone")}</label>
                <input
                  type="text"
                  className={inputCls}
                  value={form.companyPhone}
                  onChange={(e) => handleChange("companyPhone", e.target.value)}
                  placeholder="+84 xxx xxx xxx"
                />
              </div>
              <div>
                <label className={labelCls}>{t("settings.email")}</label>
                <input
                  type="email"
                  className={inputCls}
                  value={form.companyEmail}
                  onChange={(e) => handleChange("companyEmail", e.target.value)}
                  placeholder="contact@company.com"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Section 2: Logo */}
        <div className="mt-[18px] rounded-[18px] border border-[#ECEEF2] bg-white p-[26px]">
          <SectionHeader
            icon={<ImageIcon size={17} strokeWidth={1.7} />}
            tint="bg-[#F1EFFE] text-[#6D4FE0]"
            title={t("settings.logo")}
          />
          <div className="mt-5 flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex h-[74px] w-[74px] shrink-0 items-center justify-center overflow-hidden rounded-[14px] border border-[#ECEEF2] bg-[#FAFBFC]">
                {form.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={form.logoUrl}
                    alt="Company logo"
                    className="h-full w-full object-contain p-2"
                  />
                ) : (
                  <span className="h-[26px] w-[26px] rounded-lg bg-accent" />
                )}
              </div>
              <div className="flex flex-col items-start gap-2">
                <label className="inline-flex cursor-pointer items-center gap-[7px] rounded-[10px] bg-[#EFF6FF] px-[15px] py-[9px] text-[12.5px] font-semibold text-accent transition-colors hover:bg-accent/15">
                  <Upload size={14} strokeWidth={2} />
                  {t("settings.uploadNewLogo")}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handleLogoUpload(file);
                    }}
                  />
                </label>
                {form.logoUrl && (
                  <button
                    type="button"
                    className="text-[11.5px] text-[#A6AEBB] transition-colors hover:text-danger"
                    onClick={() => handleChange("logoUrl", "")}
                  >
                    {t("settings.removeLogo")}
                  </button>
                )}
                {uploadStatus && (
                  <p className="text-[11.5px] text-ink-3">{uploadStatus}</p>
                )}
              </div>
            </div>
            <div>
              <label className={labelCls}>{t("settings.orEnterLogoUrl")}</label>
              <input
                type="text"
                className={inputCls}
                value={form.logoUrl}
                onChange={(e) => handleChange("logoUrl", e.target.value)}
                placeholder="https://storage.googleapis.com/..."
              />
            </div>
          </div>
        </div>

        {/* Section 3: Storage Configuration (GCS) */}
        <div className="mt-[18px] rounded-[18px] border border-[#ECEEF2] bg-white p-[26px]">
          <SectionHeader
            icon={<Database size={17} strokeWidth={1.7} />}
            tint="bg-[#F3F4F6] text-[#5B6472]"
            title={t("settings.storageConfig")}
          />
          <div className="mt-5 flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelCls}>{t("settings.projectId")}</label>
                <input
                  type="text"
                  className={inputCls}
                  value={form.gcsProjectId}
                  onChange={(e) => handleChange("gcsProjectId", e.target.value)}
                  placeholder="my-gcp-project"
                />
              </div>
              <div>
                <label className={labelCls}>{t("settings.bucketName")}</label>
                <input
                  type="text"
                  className={inputCls}
                  value={form.gcsBucketName}
                  onChange={(e) => handleChange("gcsBucketName", e.target.value)}
                  placeholder="my-bucket"
                />
              </div>
            </div>
            <div>
              <label className={labelCls}>{t("settings.serviceAccountEmail")}</label>
              <input
                type="text"
                className={inputCls}
                value={form.gcsClientEmail}
                onChange={(e) => handleChange("gcsClientEmail", e.target.value)}
                placeholder="sa@project.iam.gserviceaccount.com"
              />
            </div>
            <div>
              <label className={labelCls}>{t("settings.serviceAccountKey")}</label>
              <textarea
                className="min-h-[100px] w-full resize-y rounded-[11px] border border-[#E2E5EA] px-3.5 py-[11px] font-mono text-[12.5px] text-[#0E1116] focus:border-accent focus:outline-none"
                value={form.gcsPrivateKey}
                onChange={(e) => handleChange("gcsPrivateKey", e.target.value)}
                placeholder={
                  form.gcsPrivateKey === "****"
                    ? t("settings.keySetPlaceholder")
                    : '{"type": "service_account", "project_id": "...", ...}'
                }
                onFocus={(e) => {
                  if (e.target.value === "****") {
                    handleChange("gcsPrivateKey", "");
                  }
                }}
              />
              {form.gcsPrivateKey === "****" && (
                <p className="mt-1.5 text-[11px] text-[#A6AEBB]">
                  {t("settings.keyIsSetHint")}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Submit */}
        <div className="mt-6">
          <button
            type="submit"
            disabled={status === "saving"}
            className="rounded-[12px] bg-accent px-[26px] py-[13px] text-sm font-semibold text-white transition hover:bg-accent-dark disabled:opacity-50"
          >
            {status === "saving" ? t("common.saving") : t("settings.saveSettings")}
          </button>
        </div>
      </form>
    </section>
  );
}
