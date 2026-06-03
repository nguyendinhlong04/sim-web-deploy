import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { prisma } from "@/lib/prisma";
import { proxyUrl, markProxyResult } from "@/lib/area-check/proxy-pool";
import { nodeFetch } from "@/lib/area-check/proxy-fetch";

async function isAdmin(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  return !!token;
}

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

type RouteCtx = { params: { id: string } };

// Lightweight connectivity check: confirm the proxy works (egress IP) and that
// NTT West answers through it. Full verification is running a real address check
// on /home-wifi, but this catches dead/misconfigured proxies instantly.
export async function POST(request: NextRequest, { params }: RouteCtx) {
  if (!(await isAdmin(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const p = await prisma.areaProxy.findUnique({ where: { id: params.id } });
  if (!p) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const url = proxyUrl(p);
  const started = Date.now();
  try {
    const ipRes = await nodeFetch(
      "https://api.ipify.org?format=json",
      { headers: { "user-agent": UA } },
      url,
    );
    const ipJson = (await ipRes.json().catch(() => ({}))) as { ip?: string };

    let nttStatus = 0;
    let nttOk = false;
    try {
      const nttRes = await nodeFetch(
        "https://flets.ntt-west.co.jp/area/consts",
        { headers: { "user-agent": UA, "x-requested-with": "XMLHttpRequest" } },
        url,
      );
      nttStatus = nttRes.status;
      const j = (await nttRes.json().catch(() => ({}))) as { csrfToken?: string };
      nttOk = !!j?.csrfToken;
    } catch {
      /* NTT unreachable through this proxy */
    }

    const ms = Date.now() - started;
    markProxyResult(p.id, !!ipJson.ip, nttOk ? undefined : "test: NTT not reachable");
    return NextResponse.json({ ok: !!ipJson.ip, ip: ipJson.ip ?? null, nttStatus, nttOk, ms });
  } catch (e) {
    const ms = Date.now() - started;
    markProxyResult(p.id, false, (e as { message?: string })?.message);
    return NextResponse.json({ ok: false, error: (e as { message?: string })?.message ?? "failed", ms });
  }
}
