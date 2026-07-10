"use client";

import { useState, useCallback } from "react";
import {
  Plus,
  X,
  Network,
  CheckCircle2,
  XCircle,
  Loader2,
  RotateCcw,
} from "lucide-react";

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

const labelCls = "mb-1.5 block text-[12.5px] font-semibold text-[#3F4754]";
const inputCls =
  "h-[42px] w-full rounded-[11px] border border-[#E2E5EA] px-3.5 text-[13.5px] text-[#0E1116] focus:border-accent focus:outline-none";
const thCls =
  "px-[18px] py-[13px] font-mono text-[10.5px] font-semibold uppercase tracking-[.05em] text-[#9AA3B2]";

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
    <div className="mx-auto max-w-[1200px]">
      <div className="flex items-start justify-between gap-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-.02em] text-[#0E1116]">
            Proxy (kiểm tra vùng phủ NTT)
          </h1>
          <p className="mt-2 max-w-[560px] text-[13.5px] leading-[1.55] text-[#8A93A3]">
            Proxy residential để chức năng kiểm tra địa chỉ /home-wifi đi vòng qua WAF của NTT. Hệ thống tự
            xoay vòng các proxy đang bật và bỏ qua proxy lỗi.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="flex shrink-0 items-center gap-2 rounded-[11px] bg-accent px-[18px] py-[11px] text-[13.5px] font-semibold text-white transition hover:bg-accent-dark"
        >
          <Plus size={15} strokeWidth={2.2} />
          Thêm proxy
        </button>
      </div>

      {proxies.length === 0 ? (
        <div className="mt-[22px] rounded-[18px] border border-dashed border-[#D8DCE3] bg-white py-16 text-center">
          <Network className="mx-auto h-10 w-10 text-[#B0B7C2]" strokeWidth={1.6} />
          <p className="mt-3 text-[13px] text-ink-3">
            Chưa có proxy. Thêm ít nhất 1 proxy residential để chức năng hoạt động ổn định.
          </p>
        </div>
      ) : (
        <div className="mt-[22px] overflow-hidden rounded-[18px] border border-[#ECEEF2] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#ECEEF2] bg-[#FAFBFC]">
                  <th className={thCls}>Tên</th>
                  <th className={thCls}>Server</th>
                  <th className={thCls}>Auth</th>
                  <th className={thCls}>Ưu tiên</th>
                  <th className={thCls}>Trạng thái</th>
                  <th className={`${thCls} text-right`}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {proxies.map((p) => {
                  const r = results[p.id];
                  return (
                    <tr
                      key={p.id}
                      className="border-t border-[#F2F3F6] align-top transition-colors hover:bg-[#FAFBFC]"
                    >
                      <td className="px-[18px] py-[13px] text-[13.5px] font-semibold text-[#0E1116]">
                        {p.label}
                      </td>
                      <td className="px-[18px] py-[13px] font-mono text-xs text-ink-2">
                        {p.protocol}://{p.host}:{p.port}
                      </td>
                      <td className="px-[18px] py-[13px] text-[13px] text-ink-2">
                        {p.username ? p.username : "—"}
                      </td>
                      <td className="px-[18px] py-[13px] text-[13px] text-ink-2">{p.priority}</td>
                      <td className="px-[18px] py-[13px]">
                        <span
                          className={`rounded-badge px-[9px] py-[3px] font-mono text-[10px] font-semibold ${
                            p.enabled ? "bg-[#EAFBF2] text-ok" : "bg-[#F2F4F7] text-[#8A93A3]"
                          }`}
                        >
                          {p.enabled ? "BẬT" : "TẮT"}
                        </span>
                        {p.failCount > 0 && (
                          <span className="ml-2 font-mono text-[10.5px] text-warn">
                            lỗi×{p.failCount}
                          </span>
                        )}
                        {r && (
                          <div className="mt-1.5 flex items-center gap-[5px] text-[11.5px]">
                            {r.ok ? (
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-ok" />
                            ) : (
                              <XCircle className="h-3.5 w-3.5 shrink-0 text-danger" />
                            )}
                            <span className={r.ok ? "text-ok" : "text-danger"}>
                              {r.ok
                                ? `IP ${r.ip}${r.nttOk ? " · NTT OK" : " · NTT ✗"}${r.ms ? ` · ${r.ms}ms` : ""}`
                                : `Lỗi: ${r.error || "không kết nối được"}`}
                            </span>
                          </div>
                        )}
                        {!r && p.lastError && (
                          <div
                            className="mt-1.5 max-w-[220px] truncate text-[11.5px] text-[#A6AEBB]"
                            title={p.lastError}
                          >
                            {p.lastError}
                          </div>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-[18px] py-[13px]">
                        <div className="flex items-center justify-end gap-[7px]">
                          <button
                            onClick={() => handleTest(p.id)}
                            disabled={!!testing[p.id]}
                            className="inline-flex items-center gap-[5px] rounded-[9px] border border-[#E6E9EE] px-[11px] py-1.5 text-[11.5px] font-semibold text-ink-2 transition-colors hover:bg-[#F5F6F9] disabled:opacity-50"
                            title="Kiểm tra kết nối proxy"
                          >
                            {testing[p.id] ? (
                              <Loader2 size={12} className="animate-spin" />
                            ) : (
                              <RotateCcw size={12} strokeWidth={2} />
                            )}
                            Test
                          </button>
                          <button
                            onClick={() => openEdit(p)}
                            className="rounded-[9px] border border-[#E6E9EE] px-3 py-1.5 text-xs font-semibold text-[#3F4754] transition-colors hover:bg-[#F5F6F9]"
                          >
                            Sửa
                          </button>
                          <button
                            onClick={() => handleDelete(p.id)}
                            className="rounded-[9px] border border-[#FADADA] px-3 py-1.5 text-xs font-semibold text-danger transition-colors hover:bg-[#FDECEC]"
                          >
                            Xóa
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-[rgba(14,17,22,.4)] p-5 pt-16">
          <div className="mx-auto w-full max-w-[560px] rounded-[20px] bg-white shadow-[0_30px_60px_-20px_rgba(0,0,0,.35)]">
            <div className="flex items-center justify-between border-b border-line-soft px-[26px] py-[22px]">
              <h2 className="text-[17px] font-semibold text-[#0E1116]">
                {editing ? "Sửa proxy" : "Thêm proxy"}
              </h2>
              <button
                onClick={() => setModal(false)}
                className="flex h-[30px] w-[30px] items-center justify-center rounded-[9px] text-ink-3 transition-colors hover:bg-[#F2F4F7] hover:text-ink"
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex max-h-[60vh] flex-col gap-[15px] overflow-y-auto px-[26px] py-[22px]">
              <div>
                <label className={labelCls}>Tên (ghi nhớ)</label>
                <input
                  className={inputCls}
                  value={form.label}
                  onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))}
                  placeholder="VD: Bright Data JP residential"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-[110px_1fr_120px]">
                <div>
                  <label className={labelCls}>Giao thức</label>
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
                  <label className={labelCls}>Host</label>
                  <input
                    className={inputCls}
                    value={form.host}
                    onChange={(e) => setForm((f) => ({ ...f, host: e.target.value }))}
                    placeholder="gate.example.com"
                  />
                </div>
                <div>
                  <label className={labelCls}>Port</label>
                  <input
                    className={inputCls}
                    inputMode="numeric"
                    value={form.port}
                    onChange={(e) => setForm((f) => ({ ...f, port: e.target.value.replace(/[^0-9]/g, "") }))}
                    placeholder="7000"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className={labelCls}>Username (tuỳ chọn)</label>
                  <input
                    className={inputCls}
                    value={form.username}
                    onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))}
                    autoComplete="off"
                  />
                </div>
                <div>
                  <label className={labelCls}>Password (tuỳ chọn)</label>
                  <input
                    className={inputCls}
                    value={form.password}
                    onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                    autoComplete="off"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className={labelCls}>Ưu tiên (nhỏ = ưu tiên hơn)</label>
                  <input
                    type="number"
                    className={inputCls}
                    value={form.priority}
                    onChange={(e) => setForm((f) => ({ ...f, priority: parseInt(e.target.value) || 0 }))}
                  />
                </div>
                <div className="flex items-end pb-2.5">
                  <label className="flex cursor-pointer items-center gap-2.5 text-[13px] text-[#3F4754]">
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={form.enabled}
                      onChange={(e) => setForm((f) => ({ ...f, enabled: e.target.checked }))}
                    />
                    <span
                      className={`relative h-5 w-[34px] shrink-0 rounded-badge transition-colors ${
                        form.enabled ? "bg-accent" : "bg-[#D8DCE3]"
                      }`}
                    >
                      <span
                        className={`absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${
                          form.enabled ? "translate-x-[14px]" : "translate-x-0"
                        }`}
                      />
                    </span>
                    Bật (tham gia xoay vòng)
                  </label>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 border-t border-line-soft px-[26px] py-[18px]">
              <button
                onClick={() => setModal(false)}
                className="rounded-[10px] border border-[#E2E5EA] bg-white px-[18px] py-2.5 text-[13px] font-semibold text-[#3F4754] transition hover:border-ink"
              >
                Huỷ
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="rounded-[10px] bg-accent px-[18px] py-2.5 text-[13px] font-semibold text-white transition hover:bg-accent-dark disabled:opacity-50"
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
