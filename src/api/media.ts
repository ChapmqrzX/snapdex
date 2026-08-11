import * as FileSystem from 'expo-file-system/legacy';
import {API_BASE_URL} from './config';
import type {CatCard} from '../types';

const MEMORIES_DIR = `${FileSystem.documentDirectory ?? ''}memories/`;

/** Turn relative /media paths into full HTTPS URLs for Image. */
export function resolveImageUri(uri?: string | null): string | undefined {
  if (!uri) {
    return undefined;
  }
  if (
    uri.startsWith('http://') ||
    uri.startsWith('https://') ||
    uri.startsWith('data:') ||
    uri.startsWith('file:') ||
    uri.startsWith('content:') ||
    uri.startsWith('ph://') ||
    uri.startsWith('assets-library:')
  ) {
    return uri;
  }
  if (uri.startsWith('/')) {
    return `${API_BASE_URL}${uri}`;
  }
  return uri;
}

export function isLocalImageUri(uri?: string | null): boolean {
  if (!uri) {
    return false;
  }
  return (
    uri.startsWith('file:') ||
    uri.startsWith('content:') ||
    uri.startsWith('ph://') ||
    uri.startsWith('assets-library:')
  );
}

export function isRemoteImageUri(uri?: string | null): boolean {
  if (!uri) {
    return false;
  }
  return (
    uri.startsWith('http://') ||
    uri.startsWith('https://') ||
    uri.startsWith('/media/')
  );
}

export function isDataImageUri(uri?: string | null): boolean {
  return !!uri && uri.startsWith('data:image');
}

async function ensureMemoriesDir() {
  if (!FileSystem.documentDirectory) {
    return;
  }
  const info = await FileSystem.getInfoAsync(MEMORIES_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(MEMORIES_DIR, {intermediates: true});
  }
}

async function localFileExists(uri?: string | null): Promise<boolean> {
  if (!isLocalImageUri(uri)) {
    return false;
  }
  try {
    const info = await FileSystem.getInfoAsync(uri!);
    return !!info.exists;
  } catch {
    return false;
  }
}

/**
 * Copy photo into permanent app storage + base64 data URI backup.
 * Uses expo-file-system only (no expo-image-manipulator).
 */
export async function encodeMemoryPhoto(
  sourceUri: string,
  cardId: string,
): Promise<{fileUri: string; dataUri: string} | null> {
  if (!sourceUri) {
    return null;
  }
  try {
    await ensureMemoriesDir();
    const safe = String(cardId).replace(/[^a-zA-Z0-9_-]/g, '');
    const lower = sourceUri.toLowerCase();
    const ext = lower.includes('.png')
      ? 'png'
      : lower.includes('.webp')
        ? 'webp'
        : 'jpg';
    const mime =
      ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
    const dest = `${MEMORIES_DIR}${safe}.${ext}`;

    const already = await FileSystem.getInfoAsync(dest);
    if (!already.exists) {
      await FileSystem.copyAsync({from: sourceUri, to: dest});
    }

    const fileUri = (await FileSystem.getInfoAsync(dest)).exists
      ? dest
      : sourceUri;
    const base64 = await FileSystem.readAsStringAsync(fileUri, {
      encoding: 'base64',
    });
    if (!base64) {
      return {fileUri, dataUri: ''};
    }
    return {
      fileUri,
      dataUri: `data:${mime};base64,${base64}`,
    };
  } catch {
    try {
      const base64 = await FileSystem.readAsStringAsync(sourceUri, {
        encoding: 'base64',
      });
      if (!base64) {
        return null;
      }
      return {
        fileUri: sourceUri,
        dataUri: `data:image/jpeg;base64,${base64}`,
      };
    } catch {
      return null;
    }
  }
}

/** @deprecated use encodeMemoryPhoto */
export async function persistMemoryImage(
  sourceUri: string,
  cardId: string,
): Promise<string> {
  const encoded = await encodeMemoryPhoto(sourceUri, cardId);
  return encoded?.fileUri || sourceUri;
}

/**
 * Ordered candidates for Image.
 * Prefer durable on-device file, then in-memory data URI, then remote.
 */
export function displayImageCandidates(card: {
  imageUri?: string;
  localImageUri?: string;
  remoteImageUri?: string;
  imageDataUri?: string;
}): string[] {
  const out: string[] = [];
  const add = (uri?: string | null) => {
    const resolved = resolveImageUri(uri);
    if (resolved && !out.includes(resolved)) {
      out.push(resolved);
    }
  };

  add(card.localImageUri);
  add(card.imageDataUri);
  if (isDataImageUri(card.imageUri)) {
    add(card.imageUri);
  }
  add(card.remoteImageUri);
  if (isRemoteImageUri(card.imageUri)) {
    add(card.imageUri);
  }
  if (isLocalImageUri(card.imageUri)) {
    add(card.imageUri);
  }
  if (
    card.imageUri &&
    !isDataImageUri(card.imageUri) &&
    !isRemoteImageUri(card.imageUri) &&
    !isLocalImageUri(card.imageUri)
  ) {
    add(card.imageUri);
  }
  return out;
}

export function displayImageUri(card: {
  imageUri?: string;
  localImageUri?: string;
  remoteImageUri?: string;
  imageDataUri?: string;
}): string | undefined {
  return displayImageCandidates(card)[0];
}

async function uploadLocalImage(
  token: string,
  cardId: string,
  localUri: string,
): Promise<string | null> {
  try {
    const info = await FileSystem.getInfoAsync(localUri);
    if (!info.exists) {
      return null;
    }
    const dataBase64 = await FileSystem.readAsStringAsync(localUri, {
      encoding: 'base64',
    });

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 60000);
    try {
      const res = await fetch(`${API_BASE_URL}/media`, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          cardId,
          dataBase64,
          mimeType: 'image/jpeg',
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.url) {
        return null;
      }
      const path = String(data.url);
      return path.startsWith('http') ? path : `${API_BASE_URL}${path}`;
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return null;
  }
}

async function hydrateFromRemote(card: CatCard): Promise<CatCard | null> {
  if (card.imageDataUri) {
    return null;
  }
  const remote = resolveImageUri(
    card.remoteImageUri ||
      (isRemoteImageUri(card.imageUri) ? card.imageUri : undefined),
  );
  if (!remote || !remote.startsWith('http')) {
    return null;
  }
  try {
    await ensureMemoriesDir();
    const dest = `${MEMORIES_DIR}${String(card.id).replace(/[^a-zA-Z0-9_-]/g, '')}_dl.jpg`;
    const dl = await FileSystem.downloadAsync(remote, dest);
    if (dl.status < 200 || dl.status >= 300) {
      return null;
    }
    const encoded = await encodeMemoryPhoto(dl.uri, card.id);
    if (!encoded?.dataUri) {
      return null;
    }
    return {
      ...card,
      imageUri: encoded.fileUri,
      localImageUri: encoded.fileUri,
      imageDataUri: encoded.dataUri,
      remoteImageUri: remote,
    };
  } catch {
    return null;
  }
}

/**
 * Ensure every card has a durable photo when a source file still exists,
 * and upload for multiplayer when possible.
 */
export async function ensureRemoteCardImages(
  token: string,
  cards: CatCard[],
): Promise<{cards: CatCard[]; changed: boolean}> {
  let changed = false;
  const next: CatCard[] = [];

  for (const card of cards) {
    let updated = card;

    const localCandidate =
      ((await localFileExists(card.localImageUri)) && card.localImageUri) ||
      ((await localFileExists(card.imageUri)) && card.imageUri) ||
      undefined;

    if (localCandidate && !updated.imageDataUri) {
      const encoded = await encodeMemoryPhoto(localCandidate, card.id);
      if (encoded?.dataUri) {
        updated = {
          ...updated,
          imageUri: encoded.fileUri,
          localImageUri: encoded.fileUri,
          imageDataUri: encoded.dataUri,
        };
        changed = true;
      }
    }

    if (isRemoteImageUri(updated.imageUri) && !updated.remoteImageUri) {
      updated = {
        ...updated,
        remoteImageUri: resolveImageUri(updated.imageUri),
      };
      changed = true;
    }

    if (!updated.imageDataUri) {
      const hydrated = await hydrateFromRemote(updated);
      if (hydrated) {
        updated = hydrated;
        changed = true;
      }
    }

    const uploadSource =
      (updated.localImageUri &&
        (await localFileExists(updated.localImageUri)) &&
        updated.localImageUri) ||
      undefined;

    if (uploadSource && !updated.remoteImageUri) {
      const remote = await uploadLocalImage(token, card.id, uploadSource);
      if (remote) {
        updated = {...updated, remoteImageUri: remote};
        changed = true;
      }
    }

    next.push(updated);
  }

  return {cards: next, changed};
}

/** Strip heavy data-URIs before AsyncStorage (keep file paths + remote URLs). */
export function cardsForLocalPersist(cards: CatCard[]): CatCard[] {
  return cards.map(card => {
    const local = isLocalImageUri(card.localImageUri)
      ? card.localImageUri
      : isLocalImageUri(card.imageUri)
        ? card.imageUri
        : undefined;
    const remote =
      card.remoteImageUri ||
      (isRemoteImageUri(card.imageUri)
        ? resolveImageUri(card.imageUri)
        : undefined);
    return {
      ...card,
      imageDataUri: undefined,
      localImageUri: local,
      remoteImageUri: remote,
      imageUri: local || remote || undefined,
    };
  });
}

/** Payload for server — durable data URI so friends always see the photo. */
export function cardsForServerSync(cards: CatCard[]): CatCard[] {
  return cards.map(card => {
    const shareable =
      card.imageDataUri ||
      (isDataImageUri(card.imageUri) ? card.imageUri : undefined) ||
      card.remoteImageUri ||
      (isRemoteImageUri(card.imageUri)
        ? resolveImageUri(card.imageUri)
        : undefined);
    return {
      ...card,
      imageUri: shareable,
      imageDataUri: isDataImageUri(shareable) ? shareable : card.imageDataUri,
      localImageUri: undefined,
      remoteImageUri: card.remoteImageUri,
    };
  });
}

/** Keep this phone's durable photos when server state arrives. */
export function mergeCardsPreservingLocals(
  localCards: CatCard[],
  serverCards: CatCard[],
): CatCard[] {
  const localById = new Map(localCards.map(c => [c.id, c]));
  return serverCards.map(server => {
    const local = localById.get(server.id);
    if (!local) {
      const data =
        server.imageDataUri ||
        (isDataImageUri(server.imageUri) ? server.imageUri : undefined);
      const remote =
        server.remoteImageUri ||
        (isRemoteImageUri(server.imageUri)
          ? resolveImageUri(server.imageUri)
          : undefined);
      return {
        ...server,
        imageDataUri: data,
        remoteImageUri: remote,
        imageUri: data || remote || server.imageUri,
      };
    }

    const data =
      local.imageDataUri ||
      server.imageDataUri ||
      (isDataImageUri(local.imageUri) ? local.imageUri : undefined) ||
      (isDataImageUri(server.imageUri) ? server.imageUri : undefined);
    const remote =
      local.remoteImageUri ||
      server.remoteImageUri ||
      (isRemoteImageUri(server.imageUri)
        ? resolveImageUri(server.imageUri)
        : isRemoteImageUri(local.imageUri)
          ? resolveImageUri(local.imageUri)
          : undefined);
    const localFile = isLocalImageUri(local.localImageUri)
      ? local.localImageUri
      : isLocalImageUri(local.imageUri)
        ? local.imageUri
        : undefined;

    return {
      ...server,
      name: server.name || local.name,
      emoji: server.emoji || local.emoji,
      imageDataUri: data,
      remoteImageUri: remote,
      localImageUri: localFile,
      imageUri: data || remote || localFile || server.imageUri || local.imageUri,
    };
  });
}

/** Repair dead local paths and rebuild data URIs when possible. */
export async function repairLocalCardImages(
  cards: CatCard[],
): Promise<{cards: CatCard[]; changed: boolean}> {
  let changed = false;
  const next: CatCard[] = [];

  for (const card of cards) {
    let updated = {...card};

    if (!updated.imageDataUri && isDataImageUri(updated.imageUri)) {
      updated.imageDataUri = updated.imageUri;
      changed = true;
    }

    const localCandidate =
      ((await localFileExists(updated.localImageUri)) &&
        updated.localImageUri) ||
      ((await localFileExists(updated.imageUri)) && updated.imageUri) ||
      undefined;

    if (
      updated.localImageUri &&
      !(await localFileExists(updated.localImageUri))
    ) {
      updated.localImageUri = undefined;
      changed = true;
    }
    if (
      isLocalImageUri(updated.imageUri) &&
      !(await localFileExists(updated.imageUri))
    ) {
      updated.imageUri =
        updated.imageDataUri ||
        resolveImageUri(updated.remoteImageUri) ||
        undefined;
      changed = true;
    }

    if (localCandidate && !updated.imageDataUri) {
      const encoded = await encodeMemoryPhoto(localCandidate, card.id);
      if (encoded?.dataUri) {
        updated = {
          ...updated,
          imageUri: encoded.fileUri,
          localImageUri: encoded.fileUri,
          imageDataUri: encoded.dataUri,
        };
        changed = true;
      }
    }

    if (!updated.imageDataUri) {
      const hydrated = await hydrateFromRemote(updated);
      if (hydrated) {
        updated = hydrated;
        changed = true;
      }
    }

    const best = displayImageUri(updated);
    if (best && best !== updated.imageUri) {
      updated.imageUri = best;
      changed = true;
    }

    next.push(updated);
  }

  return {cards: next, changed};
}
