// xcty uses a username as the login identifier, mapped to a synthetic email for
// Supabase auth. If the user types an actual email, it's used as-is.
export function usernameToEmail(input: string): string {
  const v = input.trim();
  if (v.includes("@")) return v.toLowerCase();
  const local = v.toLowerCase().replace(/[^a-z0-9._-]/g, "");
  return `${local}@xcty.app`;
}
