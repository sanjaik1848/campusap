/**
 * IP address fetching for attendance validation.
 * Student IP must match staff session IP (same campus network).
 */

const IP_SOURCES = [
  'https://api.ipify.org?format=json',
  'https://api64.ipify.org?format=json',
];

export interface IpResponse {
  ip?: string;
}

async function tryFetchIp(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) return '';
  try {
    const data = (await res.json()) as IpResponse;
    return data.ip || '';
  } catch {
    return '';
  }
}

/**
 * Fetch the device's public IP address.
 * Tries multiple sources if one returns 500 or fails.
 */
export async function fetchPublicIp(): Promise<string> {
  for (const url of IP_SOURCES) {
    try {
      const ip = await tryFetchIp(url);
      if (ip) return ip;
    } catch {
      continue;
    }
  }
  return '';
}
