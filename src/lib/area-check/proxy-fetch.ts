import { ProxyAgent, fetch as undiciFetch } from "undici";

/**
 * Node-side fetch that can route a request through a residential proxy.
 *
 * NTT West's F5 WAF intermittently blocks datacenter IPs (Vercel/GCP). The
 * area-check runner mints WAF cookies in a proxied browser and then drives the
 * JSON API with pure-node fetch — those node calls MUST go out through the SAME
 * proxy IP, otherwise the cookies (bound to the proxy IP) are flagged. This
 * wrapper applies an undici ProxyAgent dispatcher when a proxy URL is given,
 * and falls back to global fetch (direct) when it is not.
 */

const agents = new Map<string, ProxyAgent>();

function dispatcherFor(url: string): ProxyAgent {
  let a = agents.get(url);
  if (!a) {
    a = new ProxyAgent({ uri: url });
    agents.set(url, a);
  }
  return a;
}

export async function nodeFetch(
  url: string,
  init?: Record<string, unknown>,
  proxyUrl?: string,
): Promise<Response> {
  if (proxyUrl) {
    return undiciFetch(url, { ...(init || {}), dispatcher: dispatcherFor(proxyUrl) }) as unknown as Response;
  }
  return fetch(url, init as RequestInit);
}

// Drop cached agents (e.g. after a proxy is edited/disabled in admin).
export function resetProxyAgents(): void {
  for (const a of agents.values()) a.close().catch(() => {});
  agents.clear();
}
