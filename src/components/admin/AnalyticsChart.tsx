"use client";

import { useEffect, useState, useCallback } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { useAdminLocale } from "@/contexts/AdminLocaleContext";
import {
  Users,
  Eye,
  Clock,
  TrendingDown,
  Monitor,
  Smartphone,
  Tablet,
  RefreshCw,
} from "lucide-react";

const ACCENT = "#2557E6";
const ACCENT_SOFT = "#BBCBF3";

interface Overview {
  totalSessions: number;
  totalPageviews: number;
  avgDuration: number;
  bounceRate: number;
}

interface TrendPoint {
  date: string;
  sessions: number;
  pageviews: number;
}

interface PageData {
  urlPath: string;
  views: number;
  totalDuration: number;
  avgDuration: number;
}

interface SourceData {
  source: string;
  sessions: number;
  avgDuration: number;
}

interface DeviceItem {
  name: string;
  count: number;
}

interface DevicesData {
  devices: DeviceItem[];
  browsers: DeviceItem[];
  os: DeviceItem[];
  languages: DeviceItem[];
}

interface LocationData {
  country: string;
  city: string;
  sessions: number;
  avgDuration: number;
}

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}m ${s}s`;
}

function DeviceIcon({ type }: { type: string }) {
  const t = type.toLowerCase();
  if (t === "mobile") return <Smartphone size={17} strokeWidth={1.7} />;
  if (t === "tablet") return <Tablet size={17} strokeWidth={1.7} />;
  return <Monitor size={17} strokeWidth={1.7} />;
}

function StatCard({
  label,
  value,
  sub,
  icon,
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-[16px] border border-[#ECEEF2] bg-white p-5">
      <div className="flex items-center justify-between">
        <span className="text-[12.5px] text-[#8A93A3]">{label}</span>
        <span className="text-[#8A93A3]">{icon}</span>
      </div>
      <p className="mt-[9px] text-[25px] font-semibold tracking-[-.02em] text-[#0E1116]">
        {value}
      </p>
      {sub && <p className="mt-1 text-[11px] text-[#A6AEBB]">{sub}</p>}
    </div>
  );
}

const cardCls = "rounded-[16px] border border-[#ECEEF2] bg-white p-5";
const cardTitleCls = "mb-3.5 text-[13.5px] font-semibold text-[#0E1116]";
const listRowCls =
  "flex items-center justify-between gap-3 border-t border-[#F4F5F8] py-[9px]";

export default function AnalyticsChart() {
  const { t } = useAdminLocale();
  const [days, setDays] = useState(30);
  const [utmFilter, setUtmFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [trends, setTrends] = useState<TrendPoint[]>([]);
  const [pages, setPages] = useState<PageData[]>([]);
  const [sources, setSources] = useState<SourceData[]>([]);
  const [devices, setDevices] = useState<DevicesData | null>(null);
  const [locations, setLocations] = useState<LocationData[]>([]);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    const qs = `days=${days}${utmFilter ? `&utm_source=${encodeURIComponent(utmFilter)}` : ""}`;

    const [ov, tr, pg, sr, dv, lc] = await Promise.all([
      fetch(`/api/admin/analytics/overview?${qs}`).then((r) => r.json()),
      fetch(`/api/admin/analytics/trends?${qs}`).then((r) => r.json()),
      fetch(`/api/admin/analytics/pages?${qs}`).then((r) => r.json()),
      // sources stays unfiltered so the UTM dropdown keeps every option
      fetch(`/api/admin/analytics/sources?days=${days}`).then((r) => r.json()),
      fetch(`/api/admin/analytics/devices?${qs}`).then((r) => r.json()),
      fetch(`/api/admin/analytics/locations?${qs}`).then((r) =>
        r.json()
      ),
    ]);

    setOverview(ov);
    setTrends(tr);
    setPages(pg);
    setSources(sr);
    setDevices(dv);
    setLocations(lc);
    setLoading(false);
  }, [days, utmFilter]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const utmOptions = sources
    .filter((s) => s.source !== "(direct)")
    .map((s) => s.source);

  const deviceTotal = devices
    ? devices.devices.reduce((sum, d) => sum + d.count, 0)
    : 0;

  return (
    <div>
      {/* Header: title + range picker */}
      <div className="flex flex-wrap items-center justify-between gap-3.5">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-.02em] text-[#0E1116]">
            {t("analytics.title")}
          </h1>
          <p className="mt-1.5 text-[13.5px] text-[#8A93A3]">
            {t("analytics.subtitle")}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-[9px]">
          {[7, 30, 90].map((d) => (
            <button
              key={d}
              onClick={() => setDays(d)}
              className={
                days === d
                  ? "rounded-[9px] bg-accent px-3.5 py-2 text-[12.5px] font-semibold text-white"
                  : "rounded-[9px] border border-[#E2E5EA] bg-white px-3.5 py-2 text-[12.5px] font-medium text-ink-2 transition-colors hover:bg-[#F7F8FA]"
              }
            >
              {d} {t("analytics.days")}
            </button>
          ))}
          <select
            value={utmFilter}
            onChange={(e) => setUtmFilter(e.target.value)}
            className="h-[35px] rounded-[9px] border border-[#E2E5EA] bg-white px-2.5 text-[12.5px] text-ink-2 focus:border-accent focus:outline-none"
          >
            <option value="">{t("analytics.allSources")}</option>
            {utmOptions.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <button
            onClick={fetchAll}
            className="flex h-[35px] w-[35px] items-center justify-center rounded-[9px] border border-[#E2E5EA] bg-white text-ink-3 transition-colors hover:text-ink"
            title={t("analytics.refresh")}
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {loading && !overview ? (
        <div className="flex items-center justify-center py-24">
          <RefreshCw className="h-6 w-6 animate-spin text-[#B0B7C2]" />
        </div>
      ) : (
        <>
          {/* Overview cards */}
          {overview && (
            <div className="mt-[22px] grid grid-cols-2 gap-4 lg:grid-cols-4">
              <StatCard
                label={t("analytics.totalSessions")}
                value={overview.totalSessions.toLocaleString()}
                icon={<Users size={16} strokeWidth={1.8} />}
              />
              <StatCard
                label={t("analytics.pageViews")}
                value={overview.totalPageviews.toLocaleString()}
                icon={<Eye size={16} strokeWidth={1.8} />}
              />
              <StatCard
                label={t("analytics.avgDuration")}
                value={formatDuration(overview.avgDuration)}
                icon={<Clock size={16} strokeWidth={1.8} />}
              />
              <StatCard
                label={t("analytics.bounceRate")}
                value={`${overview.bounceRate}%`}
                icon={<TrendingDown size={16} strokeWidth={1.8} />}
              />
            </div>
          )}

          {/* Trend chart */}
          <div className="mt-5 rounded-[16px] border border-[#ECEEF2] bg-white p-[22px]">
            <h3 className="mb-4 text-[13.5px] font-semibold text-[#0E1116]">
              {t("analytics.trafficTrend")}
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={trends} barGap={2}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#F0F2F5"
                  vertical={false}
                />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: "#8A93A3" }}
                  tickLine={false}
                  axisLine={{ stroke: "#E6E9EE" }}
                  tickFormatter={(v) => v.slice(5)}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "#8A93A3" }}
                  tickLine={false}
                  axisLine={false}
                  width={40}
                />
                <Tooltip
                  cursor={{ fill: "#F7F8FA" }}
                  contentStyle={{
                    borderRadius: 10,
                    border: "1px solid #ECEEF2",
                    fontSize: 12.5,
                  }}
                />
                <Bar
                  dataKey="sessions"
                  name={t("analytics.sessions")}
                  fill={ACCENT}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={16}
                />
                <Bar
                  dataKey="pageviews"
                  name={t("analytics.pageviews")}
                  fill={ACCENT_SOFT}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={16}
                />
              </BarChart>
            </ResponsiveContainer>
            <div className="mt-[9px] flex items-center gap-4 text-[11.5px] text-[#8A93A3]">
              <span className="flex items-center gap-[5px]">
                <span
                  className="inline-block h-2 w-2 rounded-[2px]"
                  style={{ background: ACCENT }}
                />
                {t("analytics.sessions")}
              </span>
              <span className="flex items-center gap-[5px]">
                <span
                  className="inline-block h-2 w-2 rounded-[2px]"
                  style={{ background: ACCENT_SOFT }}
                />
                {t("analytics.pageviews")}
              </span>
            </div>
          </div>

          {/* Top pages + UTM sources */}
          <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className={cardCls}>
              <h3 className={cardTitleCls}>{t("analytics.topPages")}</h3>
              {pages.length === 0 ? (
                <p className="text-[12.5px] text-ink-3">{t("common.noData")}</p>
              ) : (
                <div className="max-h-64 overflow-y-auto">
                  {pages.map((p) => (
                    <div key={p.urlPath} className={listRowCls}>
                      <span
                        className="min-w-0 truncate font-mono text-xs text-[#3F4754]"
                        title={p.urlPath}
                      >
                        {p.urlPath}
                      </span>
                      <span className="shrink-0 font-mono text-[12.5px] font-semibold text-[#0E1116]">
                        {p.views.toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className={cardCls}>
              <h3 className={cardTitleCls}>{t("analytics.trafficSources")}</h3>
              {sources.length === 0 ? (
                <p className="text-[12.5px] text-ink-3">{t("common.noData")}</p>
              ) : (
                <div className="max-h-64 overflow-y-auto">
                  {sources.map((s) => (
                    <div key={s.source} className={listRowCls}>
                      <span className="min-w-0 truncate text-[12.5px] font-semibold text-[#0E1116]">
                        {s.source}
                      </span>
                      <span className="shrink-0 font-mono text-[12.5px] text-[#0E1116]">
                        {s.sessions.toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Devices */}
          {devices && (
            <div className={`mt-5 ${cardCls}`}>
              <h3 className={cardTitleCls}>{t("analytics.devices")}</h3>
              {devices.devices.length === 0 ? (
                <p className="text-[12.5px] text-ink-3">{t("common.noData")}</p>
              ) : (
                <div className="flex flex-col gap-3 sm:flex-row sm:gap-6">
                  {devices.devices.map((d) => {
                    const pct =
                      deviceTotal > 0
                        ? Math.round((d.count / deviceTotal) * 100)
                        : 0;
                    return (
                      <div
                        key={d.name}
                        className="flex flex-1 items-center gap-2.5 rounded-[12px] border border-[#ECEEF2] p-[13px]"
                        title={`${d.count.toLocaleString()}`}
                      >
                        <span className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[9px] bg-[#EFF6FF] text-accent">
                          <DeviceIcon type={d.name} />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-[12.5px] font-semibold capitalize text-[#0E1116]">
                            {d.name}
                          </span>
                          <span className="mt-0.5 block font-mono text-[11px] text-[#8A93A3]">
                            {pct}%
                          </span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Browsers + Languages */}
          {devices && (
            <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className={cardCls}>
                <h3 className={cardTitleCls}>{t("analytics.browsers")}</h3>
                {devices.browsers.length === 0 ? (
                  <p className="text-[12.5px] text-ink-3">
                    {t("common.noData")}
                  </p>
                ) : (
                  <div className="max-h-64 overflow-y-auto">
                    {devices.browsers.map((b) => (
                      <div key={b.name} className={listRowCls}>
                        <span className="min-w-0 truncate text-[12.5px] font-semibold text-[#0E1116]">
                          {b.name}
                        </span>
                        <span className="shrink-0 font-mono text-[12.5px] text-[#0E1116]">
                          {b.count.toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className={cardCls}>
                <h3 className={cardTitleCls}>
                  {t("analytics.browserLanguages")}
                </h3>
                {devices.languages.length === 0 ? (
                  <p className="text-[12.5px] text-ink-3">
                    {t("common.noData")}
                  </p>
                ) : (
                  <div className="max-h-64 overflow-y-auto">
                    {(() => {
                      const total = devices.languages.reduce(
                        (s, l) => s + l.count,
                        0
                      );
                      return devices.languages.map((l) => (
                        <div key={l.name} className={listRowCls}>
                          <span className="min-w-0 truncate text-[12.5px] font-semibold text-[#0E1116]">
                            {l.name}
                          </span>
                          <span className="flex shrink-0 items-center gap-3">
                            <span className="font-mono text-[12.5px] text-[#0E1116]">
                              {l.count.toLocaleString()}
                            </span>
                            <span className="w-10 text-right font-mono text-[11.5px] text-[#8A93A3]">
                              {total > 0
                                ? Math.round((l.count / total) * 100)
                                : 0}
                              %
                            </span>
                          </span>
                        </div>
                      ));
                    })()}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Locations */}
          <div className={`mt-5 ${cardCls}`}>
            <h3 className={cardTitleCls}>{t("analytics.topLocations")}</h3>
            {locations.length === 0 ? (
              <p className="text-[12.5px] text-ink-3">{t("common.noData")}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-line-soft">
                      <th className="py-2 pr-3 font-mono text-[10px] font-semibold uppercase tracking-[.05em] text-[#9AA3B2]">
                        {t("analytics.country")}
                      </th>
                      <th className="py-2 pr-3 font-mono text-[10px] font-semibold uppercase tracking-[.05em] text-[#9AA3B2]">
                        {t("analytics.city")}
                      </th>
                      <th className="py-2 pl-3 text-right font-mono text-[10px] font-semibold uppercase tracking-[.05em] text-[#9AA3B2]">
                        {t("analytics.sessionCount")}
                      </th>
                      <th className="py-2 pl-3 text-right font-mono text-[10px] font-semibold uppercase tracking-[.05em] text-[#9AA3B2]">
                        {t("analytics.avgDuration")}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {locations.map((l, i) => (
                      <tr
                        key={i}
                        className="border-b border-[#F4F5F8] last:border-0"
                      >
                        <td className="py-[9px] pr-3 text-[12.5px] text-[#0E1116]">
                          {l.country}
                        </td>
                        <td className="py-[9px] pr-3 text-[12.5px] text-ink-2">
                          {l.city}
                        </td>
                        <td className="py-[9px] pl-3 text-right font-mono text-[12.5px] text-[#0E1116]">
                          {l.sessions}
                        </td>
                        <td className="py-[9px] pl-3 text-right font-mono text-[12.5px] text-[#0E1116]">
                          {formatDuration(l.avgDuration)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
