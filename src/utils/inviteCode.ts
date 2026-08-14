/** Invite code = account username (lowercase key), shown uppercase for UX */

export function inviteCodeFromUsername(username: string): string {
  return String(username || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 24);
}

export function normalizeInviteCode(raw: string): string {
  return inviteCodeFromUsername(raw);
}

export function formatInviteCodeDisplay(username: string): string {
  const code = inviteCodeFromUsername(username);
  return code.toUpperCase();
}
