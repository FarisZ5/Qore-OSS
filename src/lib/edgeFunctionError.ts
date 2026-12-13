type FunctionErrorLike = {
  message?: string;
  context?: {
    clone?: () => { json?: () => Promise<unknown> };
    json?: () => Promise<unknown>;
  };
};

function safePublicMessage(value: unknown) {
  if (typeof value !== 'string') return null;
  const normalized = value.replace(/\s+/g, ' ').trim().slice(0, 240);
  if (!normalized) return null;
  if (/postgres|sqlstate|pgrst|service[_ -]?role|authorization:\s*bearer|api[_ -]?key/i.test(normalized)) {
    return null;
  }
  return normalized;
}

function messageFromBody(body: unknown) {
  if (!body || typeof body !== 'object') return null;
  const raw = (body as { error?: unknown; message?: unknown }).error ?? (body as { message?: unknown }).message;
  return safePublicMessage(raw);
}

export async function edgeFunctionErrorMessage(
  functionName: string,
  data: unknown,
  error: FunctionErrorLike | null,
) {
  const dataMessage = messageFromBody(data);
  if (dataMessage) return dataMessage;

  const context = error?.context;
  if (context) {
    try {
      const response = typeof context.clone === 'function' ? context.clone() : context;
      if (typeof response.json === 'function') {
        const responseMessage = messageFromBody(await response.json());
        if (responseMessage) return responseMessage;
      }
    } catch {
      // Non-JSON gateway responses intentionally fall through to a safe message.
    }
  }

  if (error?.message?.includes('Failed to send a request')) {
    return `Unable to connect to the "${functionName}" service. Check your connection and try again.`;
  }
  return 'The request could not be completed. Please try again.';
}
