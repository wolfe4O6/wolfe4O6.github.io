export const whitelistEndpoint = 'https://formsubmit.co/wk@williamkearns.org';
export const whitelistSubject = 'Minecraft whitelist request';

// Validation improves the form experience; approval must treat every email as untrusted.
export function whitelistRequest(username) {
  if (typeof username !== 'string' || username.length < 3 || username.length > 16 || /[^A-Za-z0-9_]/.test(username)) {
    throw new Error('Enter your Java Edition username: 3–16 letters, numbers, or underscores.');
  }
  return { username, _subject: whitelistSubject };
}
