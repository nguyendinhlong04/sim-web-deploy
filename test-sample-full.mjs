const base = process.argv[2] || "http://localhost:3000";

async function post(path, body) {
  const res = await fetch(base + path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  return { ok: res.ok, data, status: res.status };
}

function normalize(s) {
  return (s || "")
    .replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/[ー－]/g, "-")
    .replace(/\s+/g, "")
    .toLowerCase();
}

function pick(cands, full) {
  const target = normalize(full);
  let best = cands[0];
  let score = -1;
  for (const c of cands) {
    const l = normalize(c.label);
    let s = 0;
    if (target.includes(l)) s += 6;
    if (l.includes(target)) s += 2;
    const nums = l.match(/\d+/g) || [];
    for (const n of nums) if (target.includes(n)) s += 1;
    if (s > score) {
      score = s;
      best = c;
    }
  }
  return best;
}

async function runCase(item) {
  const t0 = Date.now();
  const session = await post("/api/area-check/session", {
    locale: "ja",
    service: "softbank_hikari",
    housingType: "apartment",
  });
  const sid = session.data.sessionId;
  let trail = [];
  let cands = [];
  let step = await post("/api/area-check/step", {
    sessionId: sid,
    action: "SEARCH_BY_POSTAL",
    postalCode: item.postal,
    service: "softbank_hikari",
    housingType: "apartment",
  });
  for (let i = 0; i < 8; i++) {
    if (!step.ok || step.data?.errorCode) {
      return `ERR:${step.data?.errorCode || step.status} ${Date.now() - t0}ms`;
    }
    if (step.data?.state === "RESULT_READY") {
      return `OK:${step.data?.result?.status || "UNKNOWN"} ${Date.now() - t0}ms`;
    }
    cands = step.data?.addressCandidates || [];
    if (!cands.length) return `ERR:NO_CANDIDATES ${Date.now() - t0}ms`;
    const chosen = pick(cands, item.full);
    step = await post("/api/area-check/step", {
      sessionId: sid,
      action: "SELECT_ADDRESS_CANDIDATE",
      candidateId: chosen.id,
      service: "softbank_hikari",
      housingType: "apartment",
      postalCode: item.postal,
      candidatePath: trail.join("|"),
      addressCandidates: cands,
    });
    trail.push(chosen.id);
  }
  return `ERR:MAX_STEPS ${Date.now() - t0}ms`;
}

const samples = [
  { label: "[E] 1310031", postal: "1310031", full: "東京都墨田区墨田1丁目9-12 第2ホワイトハイム白鬚 101号" },
  { label: "[E] 3470124", postal: "3470124", full: "埼玉県加須市中ノ目596-4 ビレッジハウスなかのめ1号棟 401号" },
  { label: "[E] 3000011", postal: "3000011", full: "茨城県土浦市神立中央5丁目5-6 シンキセントラル5C103号" },
  { label: "[W] 5500027", postal: "5500027", full: "大阪府大阪市西区九条1丁目4-19 ラパンジール九条II 405号" },
  { label: "[W] 5130049", postal: "5130049", full: "三重県鈴鹿市北長太町311-12" },
  { label: "[W] 8140174", postal: "8140174", full: "福岡県福岡市早良区田隈3丁目22-25" },
];

(async () => {
  for (const s of samples) {
    const out = await runCase(s);
    console.log(s.label, out);
    if (s.label.startsWith("[W]")) await new Promise((r) => setTimeout(r, 12000));
  }
})();
