interface ProxyRequest {
  method?: string;
  query: Record<string, string | string[] | undefined>;
}

interface ProxyResponse {
  status(code: number): ProxyResponse;
  setHeader(name: string, value: string): void;
  send(body: string): void;
  json(body: unknown): void;
}

const ALLOWED_PATHS = new Set(['feeds/videos.xml', 'results', 'oembed']);

export default async function handler(req: ProxyRequest, res: ProxyResponse) {
  if (req.method && req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const rawPath = req.query.path;
  const targetPath = (Array.isArray(rawPath) ? rawPath.join('/') : rawPath || '').replace(/^\/+/, '');

  if (!ALLOWED_PATHS.has(targetPath)) {
    res.status(400).json({ error: 'Unsupported YouTube proxy path' });
    return;
  }

  const upstreamUrl = new URL(`https://www.youtube.com/${targetPath}`);
  for (const [key, value] of Object.entries(req.query)) {
    if (key === 'path' || value === undefined) continue;
    if (Array.isArray(value)) {
      value.forEach((v) => upstreamUrl.searchParams.append(key, v));
    } else {
      upstreamUrl.searchParams.set(key, value);
    }
  }

  try {
    const upstreamRes = await fetch(upstreamUrl.toString(), {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });

    const body = await upstreamRes.text();
    const contentType =
      upstreamRes.headers.get('content-type') ||
      (targetPath.endsWith('.xml') ? 'application/xml; charset=utf-8' : 'text/html; charset=utf-8');

    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 's-maxage=120, stale-while-revalidate=300');
    res.status(upstreamRes.status).send(body);
  } catch (err) {
    res.status(502).json({
      error: 'Upstream YouTube proxy request failed',
      detail: err instanceof Error ? err.message : String(err),
    });
  }
}
