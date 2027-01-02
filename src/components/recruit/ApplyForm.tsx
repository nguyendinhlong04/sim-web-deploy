"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, FileText, Upload, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import AskInChat from "./AskInChat";
import { shake } from "@/lib/motion";
import { SIMCARD_URL } from "@/lib/simcard";

/** Residence statuses SimCard accepts, with the name printed on the card. */
const RESIDENCE = [
  ["permanent", "永住者"],
  ["spouse_japanese", "日本人の配偶者等"],
  ["spouse_permanent", "永住者の配偶者等"],
  ["long_term", "定住者"],
  ["engineer", "技術・人文知識・国際業務"],
  ["specified_skilled", "特定技能"],
  ["student", "留学"],
  ["dependent", "家族滞在"],
  ["designated", "特定活動"],
  ["other", ""],
  ["outside_japan", ""],
  ["not_required", ""],
] as const;
const LEVELS = ["n1", "n2", "n3", "n4", "n5", "none"];
const MAX_FILES = 3;
const MAX_BYTES = 10 * 1024 * 1024;
const FILE_TYPES = ".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp";

const CONTROL =
  "min-h-12 w-full rounded-[12px] border bg-white px-3.5 py-2.5 text-base text-ink outline-none transition-colors placeholder:text-ink-3 focus:border-accent focus:ring-2 focus:ring-accent/20";

type Props = {
  jobId: number;
  jobTitle: string;
  shopName: string;
  askResidence: boolean;
  nationalities: { value: string; label: string }[];
  heading: React.ReactNode;
};

type ErrorKey =
  | "e_required"
  | "e_check"
  | "e_phone"
  | "e_email"
  | "e_tooMany"
  | "e_tooBig"
  | "e_fileType"
  | "e_fix"
  | "e_closed"
  | "e_limit"
  | "e_failed";

export default function ApplyForm({
  jobId,
  jobTitle,
  shopName,
  askResidence,
  nationalities,
  heading,
}: Props) {
  const t = useTranslations("Recruit");
  const locale = useLocale();
  const form = useRef<HTMLFormElement>(null);
  const done = useRef<HTMLHeadingElement>(null);
  // Kept for every retry, so a lost answer never files the same person twice.
  const requestId = useRef("");
  const [residence, setResidence] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<Record<string, ErrorKey>>({});
  const [failure, setFailure] = useState<ErrorKey | null>(null);
  const [sending, setSending] = useState(false);
  const [code, setCode] = useState<string | null>(null);

  useEffect(() => {
    if (!code) return;
    window.scrollTo(0, 0);
    done.current?.focus({ preventScroll: true });
  }, [code]);

  const clear = (name: string) =>
    setErrors(({ [name]: _removed, ...rest }) => rest);

  const fail = (next: Record<string, ErrorKey>) => {
    setErrors(next);
    setFailure("e_fix");
    const first = form.current?.querySelector<HTMLElement>(
      Object.keys(next)
        .map((name) => `[name="${name}"]`)
        .join(","),
    );
    first?.focus();
    shake(first?.closest("label") ?? first);
  };

  const addFiles = (picked: File[]) => {
    const good = picked.filter(
      (f) =>
        f.size <= MAX_BYTES &&
        FILE_TYPES.split(",").some((ext) => f.name.toLowerCase().endsWith(ext)),
    );
    const all = [...files, ...good];
    clear("files");
    if (picked.some((f) => f.size > MAX_BYTES)) {
      setErrors((e) => ({ ...e, files: "e_tooBig" }));
    } else if (good.length < picked.length) {
      setErrors((e) => ({ ...e, files: "e_fileType" }));
    } else if (all.length > MAX_FILES) {
      setErrors((e) => ({ ...e, files: "e_tooMany" }));
    }
    setFiles(all.slice(0, MAX_FILES));
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending) return;
    const data = new FormData(event.currentTarget);
    const text = (name: string) => String(data.get(name) ?? "").trim();

    const bad: Record<string, ErrorKey> = {};
    if (!text("fullName")) bad.fullName = "e_required";
    const digits = text("phone").replace(/\D/g, "").length;
    if (digits < 8 || digits > 15 || /[^\d+\-() .]/.test(text("phone")))
      bad.phone = "e_phone";
    if (!/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(text("email")))
      bad.email = "e_email";
    if (askResidence && !text("nationality")) bad.nationality = "e_required";
    if (askResidence && !text("residenceStatus"))
      bad.residenceStatus = "e_required";
    if (!text("japaneseLevel")) bad.japaneseLevel = "e_required";
    if (!data.get("consent")) bad.consent = "e_required";
    if (Object.keys(bad).length > 0) return fail(bad);

    data.set("consent", "true");
    data.set("language", locale);
    data.set("clientRequestId", (requestId.current ||= crypto.randomUUID()));
    for (const file of files) data.append("files", file);

    setErrors({});
    setFailure(null);
    setSending(true);
    try {
      const res = await fetch(
        `${SIMCARD_URL}/api/public/recruit/jobs/${jobId}/applications`,
        { method: "POST", body: data },
      );
      // 429 from the rate limiter has no body.
      const body = await res.json().catch(() => null);
      if (res.ok && body?.code) return setCode(body.code);
      if (body?.code === "invalid_fields" && body.fields?.length) {
        return fail(
          Object.fromEntries(
            (body.fields as string[]).map((name) => [name, "e_check"]),
          ),
        );
      }
      if (res.status === 413) return fail({ files: "e_tooBig" });
      if (res.status === 415) return fail({ files: "e_fileType" });
      setFailure(
        res.status === 410 || res.status === 404
          ? "e_closed"
          : res.status === 429
            ? "e_limit"
            : "e_failed",
      );
    } catch {
      setFailure("e_failed");
    } finally {
      setSending(false);
    }
  };

  if (code) {
    return (
      <div className="flex flex-col items-center gap-5 py-6 text-center">
        <span className="badge-pop flex h-[72px] w-[72px] items-center justify-center rounded-full bg-ok/10 text-ok">
          <Check className="draw-check h-8 w-8" strokeWidth={2.4} aria-hidden />
        </span>
        <h1
          ref={done}
          tabIndex={-1}
          className="text-[28px] font-semibold leading-[1.2] tracking-[-.03em] text-ink outline-none"
        >
          {t("doneTitle")}
        </h1>
        <p className="text-base leading-[1.6] text-ink-2">{t("doneBody")}</p>
        <dl className="w-full divide-y divide-line-soft rounded-[18px] border border-[#E7EBF4] bg-white px-5 text-[15px]">
          {[
            [t("code"), code],
            [t("position"), jobTitle],
          ].map(([label, value]) => (
            <div key={label} className="flex justify-between gap-5 py-3">
              <dt className="shrink-0 text-ink-2">{label}</dt>
              <dd className="text-right font-semibold text-ink">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="flex w-full flex-col gap-3 [&_button]:sm:w-full">
          <Link
            href={`/${locale}/tuyen-dung`}
            className="flex min-h-12 items-center justify-center rounded-[14px] bg-accent px-6 py-3 text-[15px] font-semibold text-white transition-colors duration-200 hover:bg-accent-dark"
          >
            {t("others")}
          </Link>
          <AskInChat>{t("chat")}</AskInChat>
        </div>
      </div>
    );
  }

  const fieldError = (name: string) =>
    errors[name] && (
      <p id={`error-${name}`} className="mt-1.5 text-sm text-[#C2341F]">
        {t(errors[name])}
      </p>
    );

  const field = (
    name: string,
    label: string,
    control: (props: {
      id: string;
      name: string;
      className: string;
      "aria-invalid": boolean;
      "aria-describedby": string | undefined;
      onChange: () => void;
    }) => React.ReactNode,
    optional = false,
  ) => (
    <div>
      <label
        htmlFor={`apply-${name}`}
        className="mb-1.5 block text-[15px] font-semibold text-ink"
      >
        {label}
        {optional && (
          <span className="font-normal text-ink-2"> {t("optional")}</span>
        )}
      </label>
      {control({
        id: `apply-${name}`,
        name,
        className: `${CONTROL} ${errors[name] ? "border-danger" : "border-[#CBD3E3]"}`,
        "aria-invalid": Boolean(errors[name]),
        "aria-describedby": errors[name] ? `error-${name}` : undefined,
        onChange: () => clear(name),
      })}
      {fieldError(name)}
    </div>
  );

  return (
    <>
      {heading}
      <form
        ref={form}
        noValidate
        onSubmit={submit}
        className="mt-6 flex flex-col gap-5"
      >
        {field("fullName", t("fullName"), (p) => (
          <input {...p} type="text" autoComplete="name" maxLength={100} />
        ))}
        {field("phone", t("phone"), (p) => (
          <input
            {...p}
            type="tel"
            autoComplete="tel"
            maxLength={32}
            placeholder="080-1234-5678"
          />
        ))}
        {field("email", t("email"), (p) => (
          <input
            {...p}
            type="email"
            autoComplete="email"
            maxLength={200}
            placeholder="name@email.com"
          />
        ))}
        {field(
          "otherContact",
          t("otherContact"),
          (p) => (
            <input
              {...p}
              type="text"
              maxLength={200}
              placeholder={t("otherContactHint")}
            />
          ),
          true,
        )}
        {askResidence && (
          <>
            {field("nationality", t("nationality"), (p) => (
              <select
                {...p}
                defaultValue=""
                onChange={(e) => {
                  p.onChange();
                  // Japanese nationals have no residence status.
                  if (e.target.value === "jp") {
                    setResidence("not_required");
                    clear("residenceStatus");
                  } else if (residence === "not_required") setResidence("");
                }}
              >
                <option value="" disabled>
                  {t("choose")}
                </option>
                {nationalities.map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            ))}
            {field("residenceStatus", t("residence"), (p) => (
              <select
                {...p}
                value={residence}
                onChange={(e) => {
                  p.onChange();
                  setResidence(e.target.value);
                }}
              >
                <option value="" disabled>
                  {t("choose")}
                </option>
                {RESIDENCE.map(([value, japanese]) => (
                  <option key={value} value={value}>
                    {t(`r_${value}`)}
                    {japanese && locale !== "ja" && ` (${japanese})`}
                  </option>
                ))}
              </select>
            ))}
          </>
        )}
        {field("japaneseLevel", t("japanese"), (p) => (
          <select {...p} defaultValue="">
            <option value="" disabled>
              {t("choose")}
            </option>
            {LEVELS.map((level) => (
              <option key={level} value={level}>
                {level === "none" ? t("notStudied") : level.toUpperCase()}
              </option>
            ))}
          </select>
        ))}

        <div>
          <span className="mb-1.5 block text-[15px] font-semibold text-ink">
            {t("cv")}
            <span className="font-normal text-ink-2"> {t("optional")}</span>
          </span>
          {files.length > 0 && (
            <ul className="mb-2 flex flex-col gap-2">
              {files.map((file, i) => (
                <li
                  key={`${file.name}-${i}`}
                  className="flex items-center gap-3 rounded-[12px] border border-line bg-white py-1 pl-3.5 pr-1 text-[15px] text-ink"
                >
                  <FileText
                    className="h-[18px] w-[18px] shrink-0 text-accent"
                    aria-hidden
                  />
                  <span className="min-w-0 flex-1 truncate">{file.name}</span>
                  <button
                    type="button"
                    aria-label={t("remove", { name: file.name })}
                    onClick={() => {
                      setFiles(files.filter((_, n) => n !== i));
                      clear("files");
                    }}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] text-ink-2 hover:bg-page hover:text-ink"
                  >
                    <X className="h-[18px] w-[18px]" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {files.length < MAX_FILES && (
            <label
              className={`flex cursor-pointer items-center gap-4 rounded-[12px] border border-dashed bg-white px-4 py-3.5 transition-colors duration-200 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20 hover:border-accent ${errors.files ? "border-danger" : "border-[#A9B8D6]"}`}
            >
              <Upload className="h-5 w-5 shrink-0 text-accent" aria-hidden />
              <span className="min-w-0">
                <span className="block text-[15px] font-semibold text-accent">
                  {t("cvPick")}
                </span>
                <span className="block text-sm text-ink-2">{t("cvHint")}</span>
              </span>
              {/* No name: the chosen files are kept in state and added on submit. */}
              <input
                type="file"
                multiple
                accept={FILE_TYPES}
                className="sr-only"
                onChange={(e) => {
                  addFiles([...(e.target.files ?? [])]);
                  e.target.value = "";
                }}
              />
            </label>
          )}
          {fieldError("files")}
        </div>

        {field(
          "intro",
          t("about"),
          (p) => (
            <textarea
              {...p}
              rows={4}
              maxLength={2000}
              placeholder={t("aboutHint")}
            />
          ),
          true,
        )}

        {/* Hidden from people; only bots fill it in. */}
        <input
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden
          className="hidden"
        />

        <div>
          <label className="flex cursor-pointer items-start gap-3 text-[15px] leading-[1.55] text-[#3F4754]">
            <input
              type="checkbox"
              name="consent"
              onChange={() => clear("consent")}
              aria-invalid={Boolean(errors.consent)}
              aria-describedby={errors.consent ? "error-consent" : undefined}
              className="mt-0.5 h-5 w-5 shrink-0 accent-accent"
            />
            <span>{t("consent", { name: shopName })}</span>
          </label>
          {fieldError("consent")}
        </div>

        {failure && (
          <p
            role="alert"
            className="rounded-[12px] border border-danger/30 bg-danger/[.06] px-4 py-3 text-[15px] text-[#A82B19]"
          >
            {t(failure)}
          </p>
        )}
        <button
          type="submit"
          disabled={sending}
          className="min-h-[52px] rounded-[14px] bg-accent px-6 py-3 text-base font-semibold text-white transition-colors duration-200 hover:bg-accent-dark disabled:opacity-60"
        >
          {sending ? t("sending") : t("submit")}
        </button>
      </form>
    </>
  );
}
