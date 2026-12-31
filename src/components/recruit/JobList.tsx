"use client";

import { useState } from "react";
import Link from "next/link";
import { MapPin, Wallet } from "lucide-react";
import { JobTags } from "./JobTags";

type Item = {
  id: number;
  country: string;
  href: string;
  title: string;
  location: string | null;
  salary: string | null;
  type: string;
  level: string;
  deadline: string | null;
};

type Props = {
  jobs: Item[];
  countries: { code: string; name: string }[];
  /** "3 open positions" by country; "" is every country. */
  counts: Record<string, string>;
  allLabel: string;
  viewLabel: string;
};

export default function JobList({
  jobs,
  countries,
  counts,
  allLabel,
  viewLabel,
}: Props) {
  const [country, setCountry] = useState("");
  const shown = jobs.filter((job) => !country || job.country === country);

  return (
    <>
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        {countries.length > 1 && (
          <div className="flex flex-wrap gap-2">
            {[{ code: "", name: allLabel }, ...countries].map(
              ({ code, name }) => (
                <button
                  key={code}
                  type="button"
                  aria-pressed={country === code}
                  onClick={() => setCountry(code)}
                  className={`min-h-11 rounded-[12px] border px-[18px] text-sm font-semibold transition-colors duration-200 ${
                    country === code
                      ? "border-accent bg-accent text-white"
                      : "border-line bg-white text-ink hover:border-ink"
                  }`}
                >
                  {name}
                </button>
              ),
            )}
          </div>
        )}
        <p className="text-sm text-ink-2" aria-live="polite">
          {counts[country]}
        </p>
      </div>

      <ul className="mt-5 flex flex-col gap-4">
        {shown.map((job) => (
          <li key={job.id}>
            <Link
              href={job.href}
              prefetch={false}
              className="group flex flex-col gap-4 rounded-[22px] border border-[#E7EBF4] bg-white p-5 transition-all duration-200 hover:border-accent/40 hover:shadow-[0_18px_36px_-22px_rgba(16,24,40,.3)] sm:p-7 md:flex-row md:items-center md:justify-between md:gap-10"
            >
              <div className="min-w-0">
                <JobTags type={job.type} level={job.level} />
                <h2 className="mt-3 text-[20px] font-semibold leading-snug tracking-[-.02em] text-ink sm:text-[22px]">
                  {job.title}
                </h2>
                <div className="mt-2.5 flex flex-wrap gap-x-6 gap-y-2 text-[14.5px] text-ink-2">
                  {job.location && (
                    <span className="flex min-w-0 items-start gap-2">
                      <MapPin
                        className="mt-[3px] h-4 w-4 shrink-0 text-accent"
                        aria-hidden
                      />
                      {job.location}
                    </span>
                  )}
                  {job.salary && (
                    <span className="flex min-w-0 items-start gap-2">
                      <Wallet
                        className="mt-[3px] h-4 w-4 shrink-0 text-accent"
                        aria-hidden
                      />
                      {job.salary}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex shrink-0 flex-col gap-2 text-sm md:items-end">
                {job.deadline && (
                  <span className="text-ink-2">{job.deadline}</span>
                )}
                <span className="font-semibold text-accent">
                  {viewLabel}{" "}
                  <span className="inline-block transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none">
                    →
                  </span>
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
