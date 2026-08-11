import * as FileSystem from 'expo-file-system/legacy';
import {stylizePhoto, StylizeApiError, stripDataUri} from './stylize';

const MEMORIES_DIR = `${FileSystem.documentDirectory ?? ''}memories/`;

async function ensureDir() {
  if (!FileSystem.documentDirectory) {
    return;
  }
  const info = await FileSystem.getInfoAsync(MEMORIES_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(MEMORIES_DIR, {intermediates: true});
  }
}

/** Host a short-lived public URL so Pollinations can img2img without huge query strings. */
async function uploadTempPublicUrl(dataUri: string): Promise<string> {
  const cacheDir = FileSystem.cacheDirectory;
  if (!cacheDir) {
    throw new Error('No cache directory');
  }
  const path = `${cacheDir}stylize-upload.jpg`;
  await FileSystem.writeAsStringAsync(path, stripDataUri(dataUri), {
    encoding: 'base64',
  });

  const form = new FormData();
  form.append('file', {
    uri: path,
    name: 'photo.jpg',
    type: 'image/jpeg',
  } as unknown as Blob);

  const res = await fetch('https://tmpfiles.org/api/v1/upload', {
    method: 'POST',
    body: form,
  });
  if (!res.ok) {
    throw new Error(`Temp upload failed (${res.status})`);
  }
  const json = (await res.json()) as {
    data?: {url?: string};
    status?: string;
  };
  const pageUrl = json?.data?.url;
  if (!pageUrl) {
    throw new Error('Temp upload returned no URL');
  }
  // tmpfiles returns https://tmpfiles.org/12345/name.jpg — direct file is /dl/12345/name.jpg
  return pageUrl.replace('tmpfiles.org/', 'tmpfiles.org/dl/');
}

async function arrayBufferToDataUri(
  buf: ArrayBuffer,
  contentType: string,
): Promise<string> {
  const bytes = new Uint8Array(buf);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  const b64 = globalThis.btoa(binary);
  return `data:${contentType};base64,${b64}`;
}

/**
 * Free fallback when SnapDex API has no /api/stylize yet (old Render deploy).
 */
async function stylizeViaPollinations(
  dataUri: string,
  style: string,
): Promise<string> {
  const publicUrl = await uploadTempPublicUrl(dataUri);
  const prompt =
    style === 'comic'
      ? 'comic book illustration same scene same pose keep framing'
      : 'anime illustration cel shading same scene same pose keep framing';

  const url =
    `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}` +
    `?model=flux&width=768&height=768&nologo=true&enhance=true` +
    `&image=${encodeURIComponent(publicUrl)}` +
    `&strength=0.45`;

  const res = await fetch(url, {headers: {Accept: 'image/*'}});
  if (!res.ok) {
    throw new Error(`Pollinations failed (${res.status})`);
  }
  const contentType = res.headers.get('content-type') || 'image/jpeg';
  if (!contentType.startsWith('image/')) {
    throw new Error('Pollinations returned non-image');
  }
  return arrayBufferToDataUri(await res.arrayBuffer(), contentType);
}

export async function stylizeMemoryPhoto(
  sourceDataUriOrBase64: string,
  style: string = 'anime',
): Promise<{dataUri: string; provider: string}> {
  const raw = stripDataUri(sourceDataUriOrBase64);
  const dataUri = sourceDataUriOrBase64.startsWith('data:')
    ? sourceDataUriOrBase64
    : `data:image/jpeg;base64,${raw}`;

  try {
    const result = await stylizePhoto(raw, style);
    return {dataUri: result.imageBase64, provider: result.provider};
  } catch (err) {
    // Old API without /api/stylize → free fallback so Expo Go still shows anime art
    const canFallback =
      err instanceof StylizeApiError &&
      (err.status === 404 ||
        err.status === 502 ||
        err.status === 0 ||
        err.status === 401 ||
        err.status >= 500);
    if (canFallback || !(err instanceof StylizeApiError)) {
      try {
        const fallback = await stylizeViaPollinations(dataUri, style);
        return {dataUri: fallback, provider: 'pollinations-client'};
      } catch (fallbackErr) {
        if (err instanceof StylizeApiError) {
          throw err;
        }
        throw fallbackErr instanceof Error
          ? fallbackErr
          : new Error('Stylize failed');
      }
    }
    throw err;
  }
}

export async function persistStylizedDataUri(
  dataUri: string,
  cardId: string,
  suffix: string,
): Promise<string> {
  await ensureDir();
  const safe = String(cardId).replace(/[^a-zA-Z0-9_-]/g, '');
  const dest = `${MEMORIES_DIR}${safe}_${suffix}.jpg`;
  const base64 = stripDataUri(dataUri);
  await FileSystem.writeAsStringAsync(dest, base64, {encoding: 'base64'});
  return dest;
}
