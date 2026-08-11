import {API_BASE_URL} from './config';

export class StylizeApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'StylizeApiError';
    this.status = status;
  }
}

export async function stylizePhoto(
  imageBase64: string,
  style: string = 'anime',
): Promise<{imageBase64: string; provider: string}> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 120_000);
  try {
    const res = await fetch(`${API_BASE_URL}/api/stylize`, {
      method: 'POST',
      signal: controller.signal,
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({imageBase64, style}),
    });
    const json = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      imageBase64?: string;
      provider?: string;
      message?: string;
    };
    if (!res.ok || !json.imageBase64) {
      throw new StylizeApiError(
        json.message || `Stylize failed (${res.status})`,
        res.status,
      );
    }
    const data = json.imageBase64.startsWith('data:')
      ? json.imageBase64
      : `data:image/jpeg;base64,${json.imageBase64}`;
    return {imageBase64: data, provider: json.provider || 'unknown'};
  } catch (err) {
    if (err instanceof StylizeApiError) {
      throw err;
    }
    if (err instanceof Error && err.name === 'AbortError') {
      throw new StylizeApiError('Stylize timed out', 408);
    }
    throw new StylizeApiError(
      err instanceof Error ? err.message : 'Network error',
      0,
    );
  } finally {
    clearTimeout(timer);
  }
}

/** Strip data: prefix for API payloads that expect raw base64. */
export function stripDataUri(dataUriOrBase64: string): string {
  const i = dataUriOrBase64.indexOf(',');
  if (dataUriOrBase64.startsWith('data:') && i >= 0) {
    return dataUriOrBase64.slice(i + 1);
  }
  return dataUriOrBase64;
}
