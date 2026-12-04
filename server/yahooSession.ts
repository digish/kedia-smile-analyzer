const USER_AGENT =
  'Mozilla/5.0 (compatible; KediaSmile/1.0; +https://github.com/digish/kedia-smile-analyzer)';

type CookieJar = Map<string, string>;

function parseSetCookie(setCookie: string): { name: string; value: string } | null {
  const part = setCookie.split(';')[0]?.trim();
  if (!part) return null;
  const eq = part.indexOf('=');
  if (eq <= 0) return null;
  return { name: part.slice(0, eq), value: part.slice(eq + 1) };
}

function mergeCookies(jar: CookieJar, setCookieHeaders: string[]): void {
  for (const header of setCookieHeaders) {
    const parsed = parseSetCookie(header);
    if (parsed) jar.set(parsed.name, parsed.value);
  }
}

function cookieHeader(jar: CookieJar): string {
  return [...jar.entries()].map(([k, v]) => `${k}=${v}`).join('; ');
}

function setCookieHeaders(res: Response): string[] {
  const headers = res.headers as Headers & { getSetCookie?: () => string[] };
  if (typeof headers.getSetCookie === 'function') {
    return headers.getSetCookie();
  }
  const single = res.headers.get('set-cookie');
  return single ? [single] : [];
}

let sessionPromise: Promise<{ jar: CookieJar; crumb: string }> | null = null;

async function bootstrapSession(): Promise<{ jar: CookieJar; crumb: string }> {
  const jar: CookieJar = new Map();

  // Light bootstrap avoids Yahoo HTML consent flows that can overflow fetch header limits.
  const bootstrap = await fetch(
    'https://query2.finance.yahoo.com/v8/finance/chart/AAPL?interval=1d&range=1d',
    {
      headers: {
        'User-Agent': USER_AGENT,
        accept: 'application/json',
      },
      redirect: 'follow',
    },
  );
  mergeCookies(jar, setCookieHeaders(bootstrap));

  const crumbRes = await fetch('https://query1.finance.yahoo.com/v1/test/getcrumb', {
    headers: {
      'User-Agent': USER_AGENT,
      cookie: cookieHeader(jar),
    },
  });
  mergeCookies(jar, setCookieHeaders(crumbRes));
  const crumb = (await crumbRes.text()).trim();
  if (!crumb || crumb.startsWith('{')) {
    throw new Error('yahoo_session_failed');
  }

  return { jar, crumb };
}

export async function getYahooSession(): Promise<{ jar: CookieJar; crumb: string }> {
  if (!sessionPromise) {
    sessionPromise = bootstrapSession().catch((err) => {
      sessionPromise = null;
      throw err;
    });
  }
  return sessionPromise;
}

export async function yahooQuoteSummary(
  symbol: string,
  modules: string[],
): Promise<Record<string, unknown> | null> {
  let jar: CookieJar;
  let crumb: string;
  try {
    ({ jar, crumb } = await getYahooSession());
  } catch {
    return null;
  }
  const params = new URLSearchParams({
    modules: modules.join(','),
    crumb,
  });
  const url = `https://query1.finance.yahoo.com/v10/finance/quoteSummary/${encodeURIComponent(symbol)}?${params}`;

  const res = await fetch(url, {
    headers: {
      'User-Agent': USER_AGENT,
      cookie: cookieHeader(jar),
    },
  });

  if (!res.ok) {
    sessionPromise = null;
    return null;
  }

  const json = (await res.json()) as {
    finance?: { result?: Array<Record<string, unknown>>; error?: { description?: string } };
  };

  if (json.finance?.error) {
    sessionPromise = null;
    return null;
  }

  return json.finance?.result?.[0] ?? null;
}