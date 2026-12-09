// Form rules shared by sign-up and sign-in. Phase 2 enforces the same rules on the server.

export const USERNAME_RULE = '3–20 characters: letters, numbers or underscores.';
export const PASSWORD_RULE = 'At least 8 characters, with a letter and a number.';

export function validateEmail(v: string): string | undefined {
  const s = v.trim();
  if (!s) return 'Enter your email address.';
  if (s.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)) return 'Enter an email like name@example.com.';
}

export function validateUsername(v: string): string | undefined {
  const s = v.trim();
  if (!s) return 'Choose a username.';
  if (!/^[A-Za-z0-9_]{3,20}$/.test(s)) return `Usernames are ${USERNAME_RULE.toLowerCase()}`;
}

export function validateNewPassword(v: string): string | undefined {
  if (!v) return 'Create a password.';
  if (v.length < 8) return 'Use at least 8 characters.';
  if (v.length > 72) return 'Use 72 characters or fewer.';
  if (!/[A-Za-z]/.test(v) || !/\d/.test(v)) return 'Include at least one letter and one number.';
}
