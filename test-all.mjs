const base = "http://localhost:3000";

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
    });
    console.log(`  SEARCH: ${r.ms}ms | cands=${r.data.addressCandidates?.length} | "${r.data.resolvedAddress}"`);
    if (!r.ok) { console.log("  ERROR:", r.data.error); return { ok: false }; }

    let step = 0;
    while (r.ok && r.data.state === "ADDRESS_CANDIDATES_READY" && step < 20) {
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
        console.log(`  STUCK at step ${step}: ${cands.length} cands, no match`);
        console.log(`    Need: ${pathChoices.join(", ")}`);
        console.log(`    Have: ${cands.slice(0,15).map(c=>c.label).join(", ")}${cands.length>15?'...':''}`);
        return { ok: false };
      }

      const autoStr = cands.length === 1 ? " [auto]" : "";
      r = await post("/api/area-check/step", {
        sessionId: sid, action: "SELECT_ADDRESS_CANDIDATE", candidateId: target.id,
      });
      step++;
      console.log(`  Step ${step}: "${target.id}"${autoStr} → ${r.ms}ms | state=${r.data.state} | cands=${r.data.addressCandidates?.length||0} | "${r.data.resolvedAddress}"`);

      if (!r.ok) { console.log("  ERROR:", r.data.error); return { ok: false }; }
      if (r.data.result) {
        console.log(`  ✓ RESULT: ${r.data.result.status}`);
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
  const results = [];

  // 1. 737-1377
  results.push(await testAddress("7371377",
    "1. 広島県呉市倉橋町才ノ木１７６ー１ 町営才ノ木東団地 101号",
    ["才ノ木", "倉橋町才ノ木", "倉橋町", "１７６", "176", "１", "1", "町営才ノ木東団地", "１０１号", "101号"]
  ));

  // 2. 513-0809
  results.push(await testAddress("5130809",
    "2. 三重県鈴鹿市西条１丁目１ー６ 八島産業鈴鹿寮 202号",
    ["西条", "三重県鈴鹿市 西条", "１丁目", "1丁目", "１", "1", "６", "6", "八島産業鈴鹿寮", "２０２号", "202号"]
  ));

  // 3. 241-0831
  results.push(await testAddress("2410831",
    "3. 神奈川県横浜市旭区左近山４４８-３ 左近山団地９-１２号棟 501号",
    ["左近山", "旭区左近山", "４４８", "448", "３", "3", "左近山団地", "左近山団地９", "９－１２号棟", "９-１２号棟", "５０１号", "501号"]
  ));

  // 4. 252-0336
  results.push(await testAddress("2520336",
    "4. 神奈川県相模原市南区当麻１１０２-７ シャトレーあざみがや 101号",
    ["南区当麻", "神奈川県相模原市 南区当麻", "神奈川県相模原市南区当麻", "１１０２", "1102", "７", "7", "シャトレーあざみがや", "１０１号", "101号"]
  ));

  // 5. 203-0013
  results.push(await testAddress("2030013",
    "5. 東京都東久留米市新川町１丁目８-１２ レオパレスウエストリバーⅠ 106号",
    ["新川町", "東京都東久留米市 新川町", "１丁目", "1丁目", "８", "8", "１２", "12", "レオパレスウエストリバー", "レオパレス", "１０６号", "106号"]
  ));

  console.log("\n" + "=".repeat(60));
  console.log("SUMMARY:");
  console.log("=".repeat(60));
  results.forEach((r, i) => {
    if (r?.ok) {
      console.log(`  ${i+1}. ✓ ${r.result.status} (${r.time}ms) - ${r.address}`);
    } else {
      console.log(`  ${i+1}. ✗ Failed`);
    }
  });
}

main().catch(console.error);
