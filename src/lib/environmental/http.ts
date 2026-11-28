export class ProviderFetchError extends Error {
  constructor(
    public readonly provider: string,
    public readonly statusCode: number | null,
    message: string,
    public readonly isRateLimit = false
  ) {
    super(message);
    this.name = "ProviderFetchError";
  }
}

export async function fetchJsonWithRetry<T>(params: {
  provider: string;
  url: string;
  headers?: Record<string, string>;
  timeoutMs?: number;
  retries?: number;
}): Promise<T> {
  const { provider, url, headers = {}, timeoutMs = 8000, retries = 2 } = params;
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        method: "GET",
        headers: {
          Accept: "application/json",
          ...headers,
        },
        signal: controller.signal,
        cache: "no-store",
      });

      clearTimeout(timer);

      if (response.status === 429) {
        throw new ProviderFetchError(
          provider,
          429,
          `${provider} rate limit exceeded (HTTP 429).`,
          true
        );
      }

      if (!response.ok) {
        const retryable = response.status >= 500;
        const err = new ProviderFetchError(
          provider,
          response.status,
          `${provider} returned HTTP ${response.status}.`
        );
        if (!retryable || attempt === retries) {
          throw err;
        }
        lastError = err;
      } else {
        const json = (await response.json()) as T;
        return json;
      }
    } catch (error) {
      clearTimeout(timer);
      lastError = error;

      if (error instanceof ProviderFetchError && error.isRateLimit) {
        throw error;
      }
      if (attempt === retries) {
        if (error instanceof ProviderFetchError) throw error;
        const message =
          error instanceof Error && error.name === "AbortError"
            ? `${provider} request timed out after ${timeoutMs}ms.`
            : `${provider} network request failed: ${error instanceof Error ? error.message : String(error)}`;
        throw new ProviderFetchError(provider, null, message);
      }
    }

    // Small exponential backoff before retrying transient errors
    await new Promise((resolve) => setTimeout(resolve, 250 * (attempt + 1)));
  }

  throw lastError instanceof Error
    ? lastError
    : new ProviderFetchError(provider, null, `${provider} request failed.`);
}
