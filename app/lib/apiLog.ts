export type ApiLogContext = {
  requestId: string;
  route: string;
  method: string;
  path: string;
};

export function beginApiRequest(request: Request, route: string): ApiLogContext {
  const requestId = crypto.randomUUID();
  const url = new URL(request.url);
  return {
    requestId,
    route,
    method: request.method,
    path: url.pathname,
  };
}

export function logApi(ctx: ApiLogContext, event: string, fields: Record<string, unknown> = {}): void {
  console.log(
    JSON.stringify({
      event,
      requestId: ctx.requestId,
      route: ctx.route,
      method: ctx.method,
      path: ctx.path,
      ts: new Date().toISOString(),
      ...fields,
    }),
  );
}

export function apiJson(ctx: ApiLogContext, body: unknown, init: ResponseInit = {}): Response {
  const headers = new Headers(init.headers);
  headers.set('x-request-id', ctx.requestId);
  return Response.json(body, { ...init, headers });
}

export function apiError(
  ctx: ApiLogContext,
  status: number,
  error: string,
  options: { debug?: string; err?: unknown } = {},
): Response {
  if (options.err) {
    const message = options.err instanceof Error ? options.err.message : String(options.err);
    const stack = options.err instanceof Error ? options.err.stack : undefined;
    logApi(ctx, 'api_error', { status, error, message, stack: stack?.split('\n').slice(0, 3).join(' | ') });
  } else {
    logApi(ctx, 'api_error', { status, error });
  }

  const body: { error: string; requestId: string; debug?: string } = {
    error,
    requestId: ctx.requestId,
  };
  if (status >= 500 && options.debug) {
    body.debug = options.debug;
  }

  return apiJson(ctx, body, { status });
}