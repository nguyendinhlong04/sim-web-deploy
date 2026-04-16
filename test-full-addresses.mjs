const base = process.argv[2] || "http://localhost:3000";
const westGapMs = parseInt(process.argv[3] || "20", 10) * 1000;

async function post(path, body) {
  const t0 = Date.now();
  const res = await fetch(base + path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  return { ok: res.ok, status: res.status, data, ms: Date.now() - t0 };
}

function normalize(s) {
  return (s || "")
    .replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/[ー－]/g, "-")
    .replace(/\s+/g, "")
    .toLowerCase();
}

function pickCandidate(candidates, fullAddress) {
  if (!candidates?.length) return null;
  const target = normalize(fullAddress);
  let best = { c: candidates[0], score: -1 };
  for (const c of candidates) {
    const label = normalize(c.label);
    let score = 0;
    if (target.includes(label)) score += 6;
    if (label.includes(target)) score += 4;
    const nums = label.match(/\d+/g) || [];
    for (const n of nums) {
      if (target.includes(n)) score += 2;
    }
    if (score > best.score) best = { c, score };
  }
  return best.c;
}

async function runOne(item) {
  const started = Date.now();
  const session = await post("/api/area-check/session", {
    locale: "ja",
    service: "softbank_hikari",
    housingType: "apartment",
  });
  if (!session.ok || !session.data?.sessionId) {
    return { ok: false, reason: "session_failed", tookMs: Date.now() - started };
  }

  const sid = session.data.sessionId;
  let trail = [];
  let currentCandidates = [];

  let step = await post("/api/area-check/step", {
    sessionId: sid,
    action: "SEARCH_BY_POSTAL",
    postalCode: item.postal,
    service: "softbank_hikari",
    housingType: "apartment",
  });

  for (let guard = 0; guard < 10; guard++) {
    if (!step.ok || step.data?.errorCode) {
      return {
        ok: false,
        reason: step.data?.errorCode || `http_${step.status}`,
        tookMs: Date.now() - started,
      };
    }

    if (step.data?.state === "RESULT_READY") {
      return {
        ok: true,
        status: step.data?.result?.status || "UNKNOWN",
        tookMs: Date.now() - started,
      };
    }

    currentCandidates = step.data?.addressCandidates || [];
    if (!currentCandidates.length) {
      return { ok: false, reason: "no_candidates", tookMs: Date.now() - started };
    }

    const picked = pickCandidate(currentCandidates, item.fullAddress) || currentCandidates[0];
    trail = [...trail, picked.id];

    step = await post("/api/area-check/step", {
      sessionId: sid,
      action: "SELECT_ADDRESS_CANDIDATE",
      candidateId: picked.id,
      service: "softbank_hikari",
      housingType: "apartment",
      postalCode: item.postal,
      candidatePath: trail.slice(0, -1).join("|"),
      addressCandidates: currentCandidates,
    });
  }

  return { ok: false, reason: "max_steps", tookMs: Date.now() - started };
}

const cases = [
  { region: "E", postal: "1310031", fullAddress: "東京都墨田区墨田1丁目9-12 第2ホワイトハイム白鬚 101号" },
  { region: "E", postal: "3470124", fullAddress: "埼玉県加須市中ノ目596-4 ビレッジハウスなかのめ1号棟 401号" },
  { region: "E", postal: "4090503", fullAddress: "山梨県大月市梁川町綱の上708" },
  { region: "W", postal: "5130049", fullAddress: "三重県鈴鹿市北長太町311-12" },
  { region: "W", postal: "5030974", fullAddress: "岐阜県大垣市久瀬川町4丁目25 第3メゾン勝沼 101号" },
  { region: "W", postal: "8140174", fullAddress: "福岡県福岡市早良区田隈3丁目22-25" },
  { region: "W", postal: "4850011", fullAddress: "愛知県小牧市大字岩崎1500 県営岩崎団地1街区1棟 401号" },
  { region: "W", postal: "6330006", fullAddress: "奈良県桜井市大字赤尾106-1 コスモハイツ福田1棟 201号" },
  { region: "E", postal: "2891223", fullAddress: "千葉県山武市埴谷2346-13" },
  { region: "W", postal: "4360085", fullAddress: "静岡県掛川市成滝437-2 キャビンズクラブハウス 102号" },
  { region: "W", postal: "5500027", fullAddress: "大阪府大阪市西区九条1丁目4-19 ラパンジール九条II 405号" },
  { region: "E", postal: "3214326", fullAddress: "栃木県真岡市島550-2" },
  { region: "E", postal: "3000011", fullAddress: "茨城県土浦市神立中央5丁目5-6 シンキセントラル5C103号" },
  { region: "W", postal: "4340044", fullAddress: "静岡県浜松市浜名区内野1181-7 ビレッジハウス2棟 104号" },
  { region: "W", postal: "5040951", fullAddress: "岐阜県各務原市那加日吉町2丁目34 今尾コーポ 1B号" },
  { region: "W", postal: "5100223", fullAddress: "三重県鈴鹿市若松北3丁目11-30" },
  { region: "E", postal: "3792304", fullAddress: "群馬県太田市大原町903-4 プロメナーデ 101号" },
  { region: "W", postal: "4860945", fullAddress: "愛知県春日井市勝川町4丁目170 パークサイドハイツ 402号" },
  { region: "W", postal: "4450083", fullAddress: "愛知県西尾市中原町半谷20 市営中野郷住宅X棟 97号" },
  { region: "W", postal: "4460032", fullAddress: "愛知県安城市御幸本町11-27 第2大嶽ビル 502号" },
];

async function main() {
  console.log(`Running ${cases.length} full-address cases against ${base}`);
  const results = [];
  for (let i = 0; i < cases.length; i++) {
    const c = cases[i];
    if (c.region === "W" && i > 0) {
      await new Promise((r) => setTimeout(r, westGapMs));
    }
    const out = await runOne(c);
    results.push({ ...c, ...out });
    const flag = out.ok ? "OK" : "NG";
    const extra = out.ok ? out.status : out.reason;
    console.log(`${flag} [${c.region}] ${c.postal} ${extra} ${out.tookMs}ms`);
  }
  const ok = results.filter((r) => r.ok).length;
  const eastOk = results.filter((r) => r.region === "E" && r.ok).length;
  const westOk = results.filter((r) => r.region === "W" && r.ok).length;
  const avg = Math.round(results.reduce((a, b) => a + b.tookMs, 0) / results.length);
  console.log(`SUMMARY ok=${ok}/${results.length} east=${eastOk}/7 west=${westOk}/13 avg=${avg}ms`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
