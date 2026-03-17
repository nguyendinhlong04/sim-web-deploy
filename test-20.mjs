const base = process.argv[2] || "http://localhost:3000";

async function post(path, body) {
  const t0 = Date.now();
  const res = await fetch(base + path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  return { data, ms: Date.now() - t0, ok: res.ok, status: res.status };
}

async function testAddress(postalCode, label) {
  console.log(`\n${"=".repeat(70)}`);
  console.log(`${label} (${postalCode})`);
  console.log(`${"=".repeat(70)}`);
  const t0 = Date.now();

  try {
    const s = await post("/api/area-check/session", {
      locale: "ja", service: "softbank_hikari", housingType: "apartment",
    });
    const sid = s.data.sessionId;

    let r = await post("/api/area-check/step", {
      sessionId: sid, action: "SEARCH_BY_POSTAL", postalCode,
      service: "softbank_hikari", housingType: "apartment",
    });
    console.log(`  SEARCH: ${r.ms}ms | HTTP ${r.status} | state=${r.data.state} | cands=${r.data.addressCandidates?.length || 0}`);

    if (r.data.errorCode) {
      console.log(`  ERROR: ${r.data.errorCode} - ${r.data.message}`);
      return { ok: false, postal: postalCode, error: r.data.errorCode, time: Date.now() - t0 };
    }

    if (r.data.state === "RESULT_READY") {
      console.log(`  IMMEDIATE RESULT: ${r.data.result.status} - ${r.data.result.title}`);
      for (const sr of (r.data.result.serviceResults || [])) {
        console.log(`    ${sr.serviceName}: ${sr.status}`);
      }
      return { ok: true, postal: postalCode, result: r.data.result.status, time: Date.now() - t0, addr: r.data.resolvedAddress };
    }

    let step = 0;
    while (r.data.state === "ADDRESS_CANDIDATES_READY" && step < 10) {
      const cands = r.data.addressCandidates || [];
      if (cands.length === 0) break;

      const target = cands[0];
      const autoStr = cands.length === 1 ? " [auto]" : ` [picked 1/${cands.length}]`;
      r = await post("/api/area-check/step", {
        sessionId: sid, action: "SELECT_ADDRESS_CANDIDATE", candidateId: target.id,
        service: "softbank_hikari", housingType: "apartment", postalCode,
      });
      step++;
      console.log(`  Step ${step}: "${target.label.slice(0,40)}"${autoStr} -> ${r.ms}ms | HTTP ${r.status} | state=${r.data.state} | cands=${r.data.addressCandidates?.length||0}`);

      if (r.data.errorCode) {
        console.log(`  ERROR: ${r.data.errorCode} - ${r.data.message}`);
        return { ok: false, postal: postalCode, error: r.data.errorCode, time: Date.now() - t0 };
      }

      if (r.data.result) {
        console.log(`  RESULT: ${r.data.result.status} - ${r.data.result.title}`);
        for (const sr of (r.data.result.serviceResults || [])) {
          console.log(`    ${sr.serviceName}: ${sr.status}`);
        }
        return { ok: true, postal: postalCode, result: r.data.result.status, time: Date.now() - t0, addr: r.data.resolvedAddress };
      }
    }
    console.log(`  Total: ${Date.now()-t0}ms (no result reached)`);
    return { ok: false, postal: postalCode, error: "NO_RESULT", time: Date.now() - t0 };
  } catch (e) {
    console.log(`  EXCEPTION: ${e.message}`);
    return { ok: false, postal: postalCode, error: e.message, time: Date.now() - t0 };
  }
}

const addresses = [
  // NTT East (prefix 0,1,2,3,40)
  { postal: "1310031", label: "01 [EAST] 東京都墨田区墨田" },
  { postal: "3470124", label: "02 [EAST] 埼玉県加須市中ノ目" },
  { postal: "4090503", label: "03 [EAST] 山梨県大月市梁川町" },
  { postal: "2891223", label: "04 [EAST] 千葉県山武市埴谷" },
  { postal: "3214326", label: "05 [EAST] 栃木県真岡市島" },
  { postal: "3000011", label: "06 [EAST] 茨城県土浦市神立中央" },
  { postal: "3792304", label: "07 [EAST] 群馬県太田市大原町" },

  // NTT West (prefix 5,6,7,8,41-49,90-93)
  { postal: "5130049", label: "08 [WEST] 三重県鈴鹿市北長太町" },
  { postal: "5030974", label: "09 [WEST] 岐阜県大垣市久瀬川町" },
  { postal: "8140174", label: "10 [WEST] 福岡県福岡市早良区田隈" },
  { postal: "4850011", label: "11 [WEST] 愛知県小牧市大字岩崎" },
  { postal: "6330006", label: "12 [WEST] 奈良県桜井市大字赤尾" },
  { postal: "4360085", label: "13 [WEST] 静岡県掛川市成滝" },
  { postal: "5500027", label: "14 [WEST] 大阪府大阪市西区九条" },
  { postal: "4340044", label: "15 [WEST] 静岡県浜松市浜名区内野" },
  { postal: "5040951", label: "16 [WEST] 岐阜県各務原市那加日吉町" },
  { postal: "5100223", label: "17 [WEST] 三重県鈴鹿市若松北" },
  { postal: "4860945", label: "18 [WEST] 愛知県春日井市勝川町" },
  { postal: "4450083", label: "19 [WEST] 愛知県西尾市中原町半谷" },
  { postal: "4460032", label: "20 [WEST] 愛知県安城市御幸本町" },
];

async function main() {
  console.log(`Testing ${addresses.length} addresses against: ${base}\n`);
  const results = [];

  for (const addr of addresses) {
    results.push(await testAddress(addr.postal, addr.label));
    await new Promise(r => setTimeout(r, 1000));
  }

  console.log("\n" + "=".repeat(70));
  console.log("SUMMARY:");
  console.log("=".repeat(70));

  let eastOk = 0, eastFail = 0, westOk = 0, westFail = 0;
  for (const r of results) {
    const provider = r.postal && parseInt(r.postal[0]) <= 3 || ["40","94","99"].includes(r.postal?.slice(0,2)) ? "EAST" : "WEST";
    const statusStr = r.ok ? `OK ${r.result} (${r.time}ms)` : `FAILED ${r.error || ""} (${r.time}ms)`;
    console.log(`  ${r.postal} [${provider}] ${statusStr}${r.addr ? " -> " + r.addr : ""}`);
    if (provider === "EAST") { r.ok ? eastOk++ : eastFail++; } else { r.ok ? westOk++ : westFail++; }
  }

  const totalOk = results.filter(r => r.ok).length;
  console.log(`\nEAST: ${eastOk}/${eastOk+eastFail} passed | WEST: ${westOk}/${westOk+westFail} passed | TOTAL: ${totalOk}/${results.length}`);
}

main().catch(console.error);
