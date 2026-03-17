const base = process.argv[2] || "http://localhost:3000";

async function post(path, body) {
  const t0 = Date.now();
  const res = await fetch(base + path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  return { data, ms: Date.now() - t0, ok: res.ok };
}

async function testAddress(postalCode, label, pathChoices) {
  console.log(`\n${"=".repeat(60)}`);
  console.log(`${label} (${postalCode})`);
  console.log(`${"=".repeat(60)}`);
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
    console.log(`  SEARCH: ${r.ms}ms | state=${r.data.state} | cands=${r.data.addressCandidates?.length || 0} | "${r.data.resolvedAddress || ""}"`);

    if (r.data.errorCode) {
      console.log(`  ERROR: ${r.data.errorCode} - ${r.data.message}`);
      return { ok: false };
    }

    if (r.data.state === "RESULT_READY") {
      console.log(`  IMMEDIATE RESULT: ${r.data.result.status}`);
      for (const sr of (r.data.result.serviceResults || [])) {
        console.log(`    ${sr.serviceName}: ${sr.status}`);
      }
      return { ok: true, result: r.data.result, time: Date.now() - t0 };
    }

    let step = 0;
    while (r.data.state === "ADDRESS_CANDIDATES_READY" && step < 20) {
      const cands = r.data.addressCandidates || [];
      if (cands.length === 0) break;

      let target;
      if (cands.length === 1) {
        target = cands[0];
      } else {
        for (const choice of pathChoices) {
          target = cands.find(c => c.label === choice || c.id === choice);
          if (target) break;
          target = cands.find(c => c.label.includes(choice) || c.id.includes(choice));
          if (target) break;
        }
      }

      if (!target) {
        target = cands[0];
        console.log(`  AUTO-PICK first candidate: "${target.label}"`);
      }

      const autoStr = cands.length === 1 ? " [auto]" : "";
      r = await post("/api/area-check/step", {
        sessionId: sid, action: "SELECT_ADDRESS_CANDIDATE", candidateId: target.id,
        service: "softbank_hikari", housingType: "apartment", postalCode,
      });
      step++;
      console.log(`  Step ${step}: "${target.id}"${autoStr} -> ${r.ms}ms | state=${r.data.state} | cands=${r.data.addressCandidates?.length||0}`);

      if (r.data.errorCode) {
        console.log(`  ERROR: ${r.data.errorCode} - ${r.data.message}`);
        return { ok: false };
      }

      if (r.data.result) {
        console.log(`  RESULT: ${r.data.result.status}`);
        for (const sr of (r.data.result.serviceResults || [])) {
          console.log(`    ${sr.serviceName}: ${sr.status}`);
        }
        return { ok: true, result: r.data.result, time: Date.now() - t0, address: r.data.resolvedAddress };
      }
    }
    console.log(`  Total: ${Date.now()-t0}ms (no result reached)`);
    return { ok: false };
  } catch (e) {
    console.log(`  EXCEPTION: ${e.message}`);
    return { ok: false };
  }
}

async function main() {
  console.log(`Testing against: ${base}\n`);
  const results = [];

  // NTT East addresses
  results.push(await testAddress("2030013",
    "1. [NTT East] 東京都東久留米市新川町 (203-0013)",
    ["新川町", "東京都東久留米市新川町１丁目", "新川町１丁目"]
  ));

  results.push(await testAddress("2410831",
    "2. [NTT East] 神奈川県横浜市旭区左近山 (241-0831)",
    ["左近山", "旭区左近山", "神奈川県横浜市旭区左近山"]
  ));

  results.push(await testAddress("0600001",
    "3. [NTT East] 北海道札幌市中央区北１条西 (060-0001)",
    ["北１条西", "中央区", "北海道札幌市中央区"]
  ));

  // NTT West addresses
  results.push(await testAddress("7371377",
    "4. [NTT West] 広島県呉市倉橋町 (737-1377)",
    ["倉橋町", "呉市倉橋町", "広島県呉市倉橋町"]
  ));

  results.push(await testAddress("5130809",
    "5. [NTT West] 三重県鈴鹿市西条 (513-0809)",
    ["西条", "鈴鹿市西条", "三重県鈴鹿市西条"]
  ));

  results.push(await testAddress("9000001",
    "6. [NTT West] 沖縄県那覇市 (900-0001)",
    ["那覇市", "沖縄県那覇市"]
  ));

  console.log("\n" + "=".repeat(60));
  console.log("SUMMARY:");
  console.log("=".repeat(60));
  results.forEach((r, i) => {
    if (r?.ok) {
      console.log(`  ${i+1}. OK ${r.result.status} (${r.time}ms)`);
    } else {
      console.log(`  ${i+1}. FAILED`);
    }
  });
  const passed = results.filter(r => r?.ok).length;
  console.log(`\n${passed}/${results.length} passed`);
}

main().catch(console.error);
