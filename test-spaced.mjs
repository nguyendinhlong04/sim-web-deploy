const base = process.argv[2] || "http://localhost:3000";
const gap = parseInt(process.argv[3] || "45") * 1000;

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

async function testAddress(postal, label) {
  const t0 = Date.now();
  try {
    const s = await post("/api/area-check/session", {
      locale: "ja", service: "softbank_hikari", housingType: "apartment",
    });
    const sid = s.data.sessionId;
    let r = await post("/api/area-check/step", {
      sessionId: sid, action: "SEARCH_BY_POSTAL", postalCode: postal,
      service: "softbank_hikari", housingType: "apartment",
    });
    
    if (r.data.state === "RESULT_READY") {
      const status = r.data.result?.status || "?";
      const services = (r.data.result?.serviceResults || []).map(s => `${s.serviceName}: ${s.status}`).join(", ");
      console.log(`  ${label}: ${status} (${Date.now()-t0}ms) ${services}`);
      return { ok: true, status };
    }
    
    if (r.data.errorCode) {
      console.log(`  ${label}: ERROR ${r.data.errorCode} (${Date.now()-t0}ms)`);
      return { ok: false };
    }
    
    const cands = r.data.addressCandidates || [];
    if (cands.length === 0) {
      console.log(`  ${label}: NO_CANDIDATES (${Date.now()-t0}ms)`);
      return { ok: false };
    }
    
    // Select first candidate
    r = await post("/api/area-check/step", {
      sessionId: sid, action: "SELECT_ADDRESS_CANDIDATE", candidateId: cands[0].id,
      service: "softbank_hikari", housingType: "apartment", postalCode: postal,
    });
    
    if (r.data.result) {
      const status = r.data.result?.status || "?";
      const services = (r.data.result?.serviceResults || []).map(s => `${s.serviceName}: ${s.status}`).join(", ");
      console.log(`  ${label}: ${status} (${Date.now()-t0}ms) ${services}`);
      return { ok: true, status };
    }
    
    if (r.data.errorCode) {
      console.log(`  ${label}: ERROR ${r.data.errorCode} (${Date.now()-t0}ms)`);
      return { ok: false };
    }
    
    console.log(`  ${label}: NO_RESULT (${Date.now()-t0}ms)`);
    return { ok: false };
  } catch (e) {
    console.log(`  ${label}: EXCEPTION ${e.message} (${Date.now()-t0}ms)`);
    return { ok: false };
  }
}

const tests = [
  // NTT East
  { postal: "1310031", label: "[E] 東京都墨田区墨田" },
  { postal: "3470124", label: "[E] 埼玉県加須市中ノ目" },
  { postal: "4090503", label: "[E] 山梨県大月市梁川町" },
  { postal: "2891223", label: "[E] 千葉県山武市埴谷" },
  { postal: "3214326", label: "[E] 栃木県真岡市島" },
  { postal: "3000011", label: "[E] 茨城県土浦市神立中央" },
  { postal: "3792304", label: "[E] 群馬県太田市大原町" },
  // NTT West  
  { postal: "5130049", label: "[W] 三重県鈴鹿市北長太町" },
  { postal: "5030974", label: "[W] 岐阜県大垣市久瀬川町" },
  { postal: "8140174", label: "[W] 福岡県福岡市早良区田隈" },
  { postal: "4850011", label: "[W] 愛知県小牧市大字岩崎" },
  { postal: "6330006", label: "[W] 奈良県桜井市大字赤尾" },
  { postal: "4360085", label: "[W] 静岡県掛川市成滝" },
  { postal: "5500027", label: "[W] 大阪府大阪市西区九条" },
  { postal: "4340044", label: "[W] 静岡県浜松市浜名区内野" },
  { postal: "5040951", label: "[W] 岐阜県各務原市那加日吉町" },
  { postal: "5100223", label: "[W] 三重県鈴鹿市若松北" },
  { postal: "4860945", label: "[W] 愛知県春日井市勝川町" },
  { postal: "4450083", label: "[W] 愛知県西尾市中原町半谷" },
  { postal: "4460032", label: "[W] 愛知県安城市御幸本町" },
];

async function main() {
  console.log(`Testing ${tests.length} addresses against ${base} (${gap/1000}s gap for West)\n`);
  const results = [];
  
  for (let i = 0; i < tests.length; i++) {
    const t = tests[i];
    const isWest = t.label.startsWith("[W]");
    
    // Add gap before West addresses (except first one after East batch)
    if (isWest && i > 7) {
      console.log(`  [waiting ${gap/1000}s...]`);
      await new Promise(r => setTimeout(r, gap));
    }
    
    // For East, no need to wait as much
    if (!isWest && i > 0) {
      await new Promise(r => setTimeout(r, 2000));
    }
    
    results.push({ ...t, ...await testAddress(t.postal, t.label) });
  }
  
  console.log("\n=== SUMMARY ===");
  const eastOk = results.filter(r => r.label.startsWith("[E]") && r.ok).length;
  const westOk = results.filter(r => r.label.startsWith("[W]") && r.ok).length;
  console.log(`EAST: ${eastOk}/7 | WEST: ${westOk}/13 | TOTAL: ${eastOk+westOk}/20`);
}

main().catch(console.error);
