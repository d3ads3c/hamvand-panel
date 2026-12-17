function firstHeaderValue(headers: Headers, name: string) {
  return headers.get(name)?.split(",")[0]?.trim() || null;
}

export function isSameOriginRequest(
  headers: Headers,
  requestUrl: URL,
  isProduction = process.env.NODE_ENV === "production",
): boolean {
  const origin = headers.get("origin");
  if (!origin) return false;

  let originUrl: URL;
  try {
    originUrl = new URL(origin);
  } catch {
    return false;
  }
  if (originUrl.origin !== origin) return false;

  const host =
    firstHeaderValue(headers, "x-forwarded-host") ??
    firstHeaderValue(headers, "host") ??
    requestUrl.host;
  let hostUrl: URL;
  try {
    hostUrl = new URL(`${originUrl.protocol}//${host}`);
  } catch {
    return false;
  }
  if (
    hostUrl.username ||
    hostUrl.password ||
    hostUrl.pathname !== "/" ||
    hostUrl.host.toLowerCase() !== originUrl.host.toLowerCase()
  ) {
    return false;
  }

  const forwardedProtocol = firstHeaderValue(headers, "x-forwarded-proto")
    ?.toLowerCase();
  if (forwardedProtocol && forwardedProtocol !== "http" && forwardedProtocol !== "https") {
    return false;
  }
  const expectedProtocol = forwardedProtocol
    ? `${forwardedProtocol}:`
    : isProduction
      ? "https:"
      : requestUrl.protocol;

  return originUrl.protocol === expectedProtocol;
}
