"use client";

import { useState, useCallback } from "react";
import { Plus, Pencil, Trash2, X, Network, Activity, CheckCircle2, XCircle, Loader2 } from "lucide-react";

export type Proxy = {
  id: string;
  label: string;
  protocol: string;
  host: string;
  port: number;
  username: string | null;
  password: string | null;
  enabled: boolean;
  priority: number;
  failCount: number;
  lastOkAt: string | null;
  lastFailAt: string | null;
  lastError: string | null;
  lastUsedAt: string | null;
};

type TestResult = { ok: boolean; ip?: string | null; nttOk?: boolean; nttStatus?: number; ms?: number; error?: string };

const inputCls =
  "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none";

const emptyForm = {
  label: "",
  protocol: "http",
  host: "",
  port: "",
  username: "",
  password: "",
  priority: 100,
  enabled: true,
};

export default function ProxiesClient({ initialProxies }: { initialProxies: Proxy[] }) {
  const [proxies, setProxies] = useState<Proxy[]>(initialProxies);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<Proxy | null>(null);
  const [form, setForm] = useState<typeof emptyForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState<Record<string, boolean>>({});
  const [results, setResults] = useState<Record<string, TestResult>>({});

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/proxies");
    const data = await res.json();
    setProxies(data.items || []);
  }, []);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setModal(true);
  }

  function openEdit(p: Proxy) {
    setEditing(p);
    setForm({
      label: p.label,
      protocol: p.protocol || "http",
      host: p.host,
      port: String(p.port),
      username: p.username || "",
      password: p.password || "",
      priority: p.priority,
      enabled: p.enabled,
    });
    setModal(true);
  }

  async function handleSave() {
    const port = parseInt(form.port, 10);
    if (!form.label.trim() || !form.host.trim() || !port || port < 1 || port > 65535) {
      alert("Vui lòng nhập Tên, Host và Port hợp lệ (1–65535).");
      return;
    }
    setSaving(true);
    const payload = {
      label: form.label.trim(),
      protocol: form.protocol,
      host: form.host.trim(),
      port,
      username: form.username.trim() || null,
      password: form.password.trim() || null,
      priority: Number(form.priority) || 100,
      enabled: form.enabled,
    };
    const url = editing ? `/api/admin/proxies/${editing.id}` : "/api/admin/proxies";
    const method = editing ? "PUT" : "POST";
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setSaving(false);
    if (!res.ok) {
      alert("Lưu thất bại. Kiểm tra lại thông tin.");
      return;
    }
    setModal(false);
    load();
  }

  async function handleDelete(id: string) {
    if (!confirm("Xoá proxy này?")) return;
    await fetch(`/api/admin/proxies/${id}`, { method: "DELETE" });
    load();
  }

  async function handleTest(id: string) {
    setTesting((s) => ({ ...s, [id]: true }));
    setResults((r) => ({ ...r, [id]: undefined as unknown as TestResult }));
    try {
      const res = await fetch(`/api/admin/proxies/${id}/test`, { method: "POST" });
      const data = (await res.json()) as TestResult;
      setResults((r) => ({ ...r, [id]: data }));
    } catch {
      setResults((r) => ({ ...r, [id]: { ok: false, error: "request failed" } }));
    }
    setTesting((s) => ({ ...s, [id]: false }));
    load();
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Proxy (kiểm tra vùng phủ NTT)</h1>
          <p className="text-sm text-gray-500">
            Proxy residential để chức năng kiểm tra địa chỉ /home-wifi đi vòng qua WAF của NTT. Hệ thống tự
            xoay vòng các proxy đang bật và bỏ qua proxy lỗi.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="flex shrink-0 items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Thêm proxy
        </button>
      </div>

      {proxies.length === 0 ? (
        <div className="rounded-lg border-2 border-dashed border-gray-300 py-16 text-center">
          <Network className="mx-auto h-10 w-10 text-gray-400" />
          <p className="mt-2 text-gray-500">Chưa có proxy. Thêm ít nhất 1 proxy residential để chức năng hoạt động ổn định.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Tên</th>
                <th className="px-4 py-3">Server</th>
                <th className="px-4 py-3">Auth</th>
                <th className="px-4 py-3">Ưu tiên</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {proxies.map((p) => {
                const r = results[p.id];
                return (
                  <tr key={p.id} className="hover:bg-gray-50 align-top">
                    <td className="px-4 py-3 font-medium text-gray-900">{p.label}</td>
                    <td className="px-4 py-3 font-mono text-xs text-gray-600">
                      {p.protocol}://{p.host}:{p.port}
                    </td>
                    <td className="px-4 py-3 text-gray-500">{p.username ? p.username : "—"}</td>
                    <td className="px-4 py-3 text-gray-500">{p.priority}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          p.enabled ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {p.enabled ? "Bật" : "Tắt"}
                      </span>
                      {p.failCount > 0 && (
                        <span className="ml-2 text-xs text-amber-600">lỗi×{p.failCount}</span>
                      )}
                      {r && (
                        <div className="mt-1 flex items-center gap-1 text-xs">
                          {r.ok ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-green-600" />
                          ) : (
                            <XCircle className="h-3.5 w-3.5 text-red-600" />
                          )}
                          <span className={r.ok ? "text-green-700" : "text-red-700"}>
                            {r.ok
                              ? `IP ${r.ip}${r.nttOk ? " · NTT OK" : " · NTT ✗"}${r.ms ? ` · ${r.ms}ms` : ""}`
                              : `Lỗi: ${r.error || "không kết nối được"}`}
                          </span>
                        </div>
                      )}
                      {!r && p.lastError && (
                        <div className="mt-1 text-xs text-gray-400 truncate max-w-[220px]" title={p.lastError}>
                          {p.lastError}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        onClick={() => handleTest(p.id)}
                        disabled={!!testing[p.id]}
                        className="mr-2 inline-flex items-center gap-1 rounded border border-gray-200 px-2 py-1 text-xs text-gray-600 hover:bg-gray-100 disabled:opacity-50"
                        title="Kiểm tra kết nối proxy"
                      >
                        {testing[p.id] ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Activity className="h-3.5 w-3.5" />
                        )}
                        Test
                      </button>
                      <button
                        onClick={() => openEdit(p)}
                        className="mr-1 rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-blue-600"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(p.id)}
                        className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">{editing ? "Sửa proxy" : "Thêm proxy"}</h2>
              <button onClick={() => setModal(false)} className="rounded p-1 text-gray-400 hover:bg-gray-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Tên (ghi nhớ)</label>
                <input
                  className={inputCls}
                  value={form.label}
                  onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))}
                  placeholder="VD: Bright Data JP residential"
                />
              </div>
              <div className="grid grid-cols-[110px_1fr_120px] gap-3">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">Giao thức</label>
                  <select
                    className={inputCls}
                    value={form.protocol}
                    onChange={(e) => setForm((f) => ({ ...f, protocol: e.target.value }))}
                  >
                    <option value="http">http</option>
                    <option value="https">https</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">Host</label>
                  <input
                    className={inputCls}
                    value={form.host}
                    onChange={(e) => setForm((f) => ({ ...f, host: e.target.value }))}
                    placeholder="gate.example.com"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">Port</label>
                  <input
                    className={inputCls}
                    inputMode="numeric"
                    value={form.port}
                    onChange={(e) => setForm((f) => ({ ...f, port: e.target.value.replace(/[^0-9]/g, "") }))}
                    placeholder="7000"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">Username (tuỳ chọn)</label>
                  <input
                    className={inputCls}
                    value={form.username}
                    onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))}
                    autoComplete="off"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">Password (tuỳ chọn)</label>
                  <input
                    className={inputCls}
                    value={form.password}
                    onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                    autoComplete="off"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Ưu tiên (nhỏ = ưu tiên hơn)
                  </label>
                  <input
                    type="number"
                    className={inputCls}
                    value={form.priority}
                    onChange={(e) => setForm((f) => ({ ...f, priority: parseInt(e.target.value) || 0 }))}
                  />
                </div>
                <div className="flex items-end">
                  <label className="flex items-center gap-2 text-sm text-gray-700">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-gray-300"
                      checked={form.enabled}
                      onChange={(e) => setForm((f) => ({ ...f, enabled: e.target.checked }))}
                    />
                    Bật (tham gia xoay vòng)
                  </label>
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setModal(false)}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
              >
                Huỷ
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? "Đang lưu…" : editing ? "Cập nhật" : "Tạo"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
