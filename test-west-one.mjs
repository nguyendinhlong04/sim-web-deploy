const base = process.argv[2] || "http://localhost:3000";
const postal = process.argv[3] || "6330006";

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

async function main() {
  console.log(`Testing ${postal} against ${base}\n`);

  const s = await post("/api/area-check/session", {
    locale: "ja", service: "softbank_hikari", housingType: "apartment",
  });
  const sid = s.data.sessionId;
  console.log("Session:", sid);

  let r = await post("/api/area-check/step", {
    sessionId: sid, action: "SEARCH_BY_POSTAL", postalCode: postal,
    service: "softbank_hikari", housingType: "apartment",
  });
  console.log(`SEARCH: ${r.ms}ms | HTTP ${r.status} | state=${r.data.state}`);
  console.log(`  candidates: ${r.data.addressCandidates?.length || 0}`);
  if (r.data.addressCandidates?.length > 0) {
    r.data.addressCandidates.forEach(c => console.log(`    - "${c.label}"`));
  }

  if (r.data.errorCode) {
    console.log(`ERROR: ${r.data.errorCode} - ${r.data.message}`);
    return;
  }

  if (r.data.state === "RESULT_READY") {
    console.log(`IMMEDIATE RESULT: ${r.data.result.status} - ${r.data.result.title}`);
    (r.data.result.serviceResults || []).forEach(sr => console.log(`  ${sr.serviceName}: ${sr.status}`));
    return;
  }

  let step = 0;
  while (r.data.state === "ADDRESS_CANDIDATES_READY" && step < 10) {
    const cands = r.data.addressCandidates || [];
    if (cands.length === 0) break;
    const target = cands[0];
    r = await post("/api/area-check/step", {
      sessionId: sid, action: "SELECT_ADDRESS_CANDIDATE", candidateId: target.id,
      service: "softbank_hikari", housingType: "apartment", postalCode: postal,
    });
    step++;
    console.log(`Step ${step}: "${target.label}" -> ${r.ms}ms | HTTP ${r.status} | state=${r.data.state}`);

    if (r.data.errorCode) {
      console.log(`ERROR: ${r.data.errorCode} - ${r.data.message}`);
      return;
    }

    if (r.data.result) {
      console.log(`RESULT: ${r.data.result.status} - ${r.data.result.title}`);
      (r.data.result.serviceResults || []).forEach(sr => console.log(`  ${sr.serviceName}: ${sr.status}`));
      console.log(`Address: ${r.data.resolvedAddress || ""}`);
      return;
    }
  }
  console.log("No result reached");
}

main().catch(console.error);
