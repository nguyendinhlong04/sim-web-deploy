"use client";

import { useEffect, useState, useCallback } from "react";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { useAdminLocale } from "@/contexts/AdminLocaleContext";
import {
  Users,
  Eye,
  Clock,
  TrendingDown,
  Globe,
  Monitor,
  Smartphone,
  Tablet,
  RefreshCw,
  Languages,
} from "lucide-react";

const COLORS = [
  "#3b82f6",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#ec4899",
  "#14b8a6",
  "#f97316",
];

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
  if (t === "mobile") return <Smartphone className="h-4 w-4" />;
  if (t === "tablet") return <Tablet className="h-4 w-4" />;
  return <Monitor className="h-4 w-4" />;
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
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-gray-500">{label}</span>
        <span className="text-gray-400">{icon}</span>
      </div>
      <p className="mt-2 text-2xl font-bold text-gray-900">{value}</p>
      {sub && <p className="mt-1 text-xs text-gray-400">{sub}</p>}
    </div>
  );
}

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

  if (loading && !overview) {
    return (
      <div className="flex items-center justify-center py-20">
        <RefreshCw className="h-6 w-6 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        {[7, 30, 90].map((d) => (
          <button
            key={d}
            onClick={() => setDays(d)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
              days === d
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-50"
            }`}
          >
            {d} {t("analytics.days")}
          </button>
        ))}
        <select
          value={utmFilter}
          onChange={(e) => setUtmFilter(e.target.value)}
          className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-600 focus:border-blue-500 focus:outline-none"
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
          className="ml-auto text-gray-400 hover:text-gray-600"
          title={t("analytics.refresh")}
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {/* Overview Cards */}
      {overview && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard
            label={t("analytics.totalSessions")}
            value={overview.totalSessions.toLocaleString()}
            icon={<Users className="h-5 w-5" />}
          />
          <StatCard
            label={t("analytics.pageViews")}
            value={overview.totalPageviews.toLocaleString()}
            icon={<Eye className="h-5 w-5" />}
          />
          <StatCard
            label={t("analytics.avgDuration")}
            value={formatDuration(overview.avgDuration)}
            icon={<Clock className="h-5 w-5" />}
          />
          <StatCard
            label={t("analytics.bounceRate")}
            value={`${overview.bounceRate}%`}
            icon={<TrendingDown className="h-5 w-5" />}
          />
        </div>
      )}

      {/* Trend Chart */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <h3 className="mb-4 text-sm font-semibold text-gray-700">
          {t("analytics.trafficTrend")}
        </h3>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={trends}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 11 }}
              tickFormatter={(v) => v.slice(5)}
            />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip
              contentStyle={{
                borderRadius: 8,
                border: "1px solid #e5e7eb",
                fontSize: 13,
              }}
            />
            <Legend />
            <Line
              type="monotone"
              dataKey="sessions"
              stroke="#3b82f6"
              strokeWidth={2}
              dot={false}
              name={t("analytics.sessions")}
            />
            <Line
              type="monotone"
              dataKey="pageviews"
              stroke="#10b981"
              strokeWidth={2}
              dot={false}
              name={t("analytics.pageviews")}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Two-column row: Top Pages + UTM Sources */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Top Pages */}
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h3 className="mb-4 text-sm font-semibold text-gray-700">
            {t("analytics.topPages")}
          </h3>
          {pages.length === 0 ? (
            <p className="text-sm text-gray-400">{t("common.noData")}</p>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart
                  data={pages.slice(0, 8)}
                  layout="vertical"
                  margin={{ left: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#f0f0f0"
                    horizontal={false}
                  />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis
                    type="category"
                    dataKey="urlPath"
                    width={140}
                    tick={{ fontSize: 11 }}
                    tickFormatter={(v) =>
                      v.length > 22 ? v.slice(0, 22) + "..." : v
                    }
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 8,
                      border: "1px solid #e5e7eb",
                      fontSize: 13,
                    }}
                  />
                  <Bar dataKey="views" fill="#3b82f6" radius={[0, 4, 4, 0]} name={t("analytics.views")} />
                </BarChart>
              </ResponsiveContainer>
              <div className="mt-3 max-h-48 overflow-y-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-gray-100 text-gray-500">
                      <th className="py-1.5 text-left font-medium">{t("analytics.page")}</th>
                      <th className="py-1.5 text-right font-medium">{t("analytics.views")}</th>
                      <th className="py-1.5 text-right font-medium">
                        {t("analytics.avgTime")}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {pages.map((p) => (
                      <tr
                        key={p.urlPath}
                        className="border-b border-gray-50 text-gray-700"
                      >
                        <td
                          className="max-w-[180px] truncate py-1.5"
                          title={p.urlPath}
                        >
                          {p.urlPath}
                        </td>
                        <td className="py-1.5 text-right font-mono">
                          {p.views}
                        </td>
                        <td className="py-1.5 text-right font-mono">
                          {formatDuration(p.avgDuration)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {/* UTM Sources */}
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h3 className="mb-4 text-sm font-semibold text-gray-700">
            {t("analytics.trafficSources")}
          </h3>
          {sources.length === 0 ? (
            <p className="text-sm text-gray-400">{t("common.noData")}</p>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={sources.slice(0, 8)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis
                    dataKey="source"
                    tick={{ fontSize: 11 }}
                    tickFormatter={(v) =>
                      v.length > 12 ? v.slice(0, 12) + "..." : v
                    }
                  />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 8,
                      border: "1px solid #e5e7eb",
                      fontSize: 13,
                    }}
                  />
                  <Bar
                    dataKey="sessions"
                    fill="#8b5cf6"
                    radius={[4, 4, 0, 0]}
                    name={t("analytics.sessions")}
                  />
                </BarChart>
              </ResponsiveContainer>
              <div className="mt-3 max-h-48 overflow-y-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-gray-100 text-gray-500">
                      <th className="py-1.5 text-left font-medium">{t("analytics.source")}</th>
                      <th className="py-1.5 text-right font-medium">
                        {t("analytics.sessions")}
                      </th>
                      <th className="py-1.5 text-right font-medium">
                        {t("analytics.avgTime")}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {sources.map((s) => (
                      <tr
                        key={s.source}
                        className="border-b border-gray-50 text-gray-700"
                      >
                        <td className="py-1.5 font-medium">{s.source}</td>
                        <td className="py-1.5 text-right font-mono">
                          {s.sessions}
                        </td>
                        <td className="py-1.5 text-right font-mono">
                          {formatDuration(s.avgDuration)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Two-column row: Devices + Browsers */}
      {devices && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Device Types */}
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <h3 className="mb-4 text-sm font-semibold text-gray-700">
              {t("analytics.devices")}
            </h3>
            {devices.devices.length === 0 ? (
              <p className="text-sm text-gray-400">{t("common.noData")}</p>
            ) : (
              <div className="flex items-center gap-6">
                <ResponsiveContainer width="50%" height={180}>
                  <PieChart>
                    <Pie
                      data={devices.devices}
                      dataKey="count"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={70}
                      innerRadius={40}
                    >
                      {devices.devices.map((_, i) => (
                        <Cell
                          key={i}
                          fill={COLORS[i % COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-2">
                  {devices.devices.map((d, i) => (
                    <div key={d.name} className="flex items-center gap-2 text-sm">
                      <span
                        className="inline-block h-3 w-3 rounded-full"
                        style={{
                          backgroundColor: COLORS[i % COLORS.length],
                        }}
                      />
                      <DeviceIcon type={d.name} />
                      <span className="text-gray-700 capitalize">
                        {d.name}
                      </span>
                      <span className="ml-auto font-mono text-gray-500">
                        {d.count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Browsers */}
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <h3 className="mb-4 text-sm font-semibold text-gray-700">
              {t("analytics.browsers")}
            </h3>
            {devices.browsers.length === 0 ? (
              <p className="text-sm text-gray-400">{t("common.noData")}</p>
            ) : (
              <div className="flex items-center gap-6">
                <ResponsiveContainer width="50%" height={180}>
                  <PieChart>
                    <Pie
                      data={devices.browsers}
                      dataKey="count"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={70}
                      innerRadius={40}
                    >
                      {devices.browsers.map((_, i) => (
                        <Cell
                          key={i}
                          fill={COLORS[i % COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-2">
                  {devices.browsers.map((b, i) => (
                    <div key={b.name} className="flex items-center gap-2 text-sm">
                      <span
                        className="inline-block h-3 w-3 rounded-full"
                        style={{
                          backgroundColor: COLORS[i % COLORS.length],
                        }}
                      />
                      <span className="text-gray-700">{b.name}</span>
                      <span className="ml-auto font-mono text-gray-500">
                        {b.count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Languages */}
      {devices && devices.languages.length > 0 && (
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h3 className="mb-4 text-sm font-semibold text-gray-700 flex items-center gap-2">
            <Languages className="h-4 w-4" />
            {t("analytics.browserLanguages")}
          </h3>
          <div className="flex items-start gap-6">
            <ResponsiveContainer width="40%" height={220}>
              <PieChart>
                <Pie
                  data={devices.languages}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  innerRadius={45}
                >
                  {devices.languages.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex-1 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 text-gray-500">
                    <th className="py-2 text-left font-medium">{t("common.language")}</th>
                    <th className="py-2 text-right font-medium">{t("analytics.sessionCount")}</th>
                    <th className="py-2 text-right font-medium">{t("analytics.share")}</th>
                  </tr>
                </thead>
                <tbody>
                  {(() => {
                    const total = devices.languages.reduce((s, l) => s + l.count, 0);
                    return devices.languages.map((l, i) => (
                      <tr
                        key={l.name}
                        className="border-b border-gray-50 text-gray-700"
                      >
                        <td className="py-2 flex items-center gap-2">
                          <span
                            className="inline-block h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: COLORS[i % COLORS.length] }}
                          />
                          {l.name}
                        </td>
                        <td className="py-2 text-right font-mono">{l.count}</td>
                        <td className="py-2 text-right font-mono text-gray-500">
                          {total > 0 ? Math.round((l.count / total) * 100) : 0}%
                        </td>
                      </tr>
                    ));
                  })()}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Locations */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <h3 className="mb-4 text-sm font-semibold text-gray-700 flex items-center gap-2">
          <Globe className="h-4 w-4" />
          {t("analytics.topLocations")}
        </h3>
        {locations.length === 0 ? (
          <p className="text-sm text-gray-400">{t("common.noData")}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-gray-500">
                  <th className="py-2 text-left font-medium">{t("analytics.country")}</th>
                  <th className="py-2 text-left font-medium">{t("analytics.city")}</th>
                  <th className="py-2 text-right font-medium">{t("analytics.sessionCount")}</th>
                  <th className="py-2 text-right font-medium">{t("analytics.avgDuration")}</th>
                </tr>
              </thead>
              <tbody>
                {locations.map((l, i) => (
                  <tr
                    key={i}
                    className="border-b border-gray-50 text-gray-700"
                  >
                    <td className="py-2">{l.country}</td>
                    <td className="py-2">{l.city}</td>
                    <td className="py-2 text-right font-mono">{l.sessions}</td>
                    <td className="py-2 text-right font-mono">
                      {formatDuration(l.avgDuration)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
