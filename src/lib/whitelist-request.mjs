// Keep the recipient and message format fixed; never accept a destination from a visitor.
export function whitelistRequest(username) {
  if (typeof username !== 'string' || !/^[A-Za-z0-9_]{3,16}$/.test(username)) {
    throw new Error('Enter your Java Edition username: 3–16 letters, numbers, or underscores.');
  }
  const subject = 'Minecraft whitelist request';
  const body = `Hi William,\n\nCould you add my Minecraft Java account to the whitelist?\n\nUsername: ${username}\n\nThanks!`;
  return `mailto:wk@williamkearns.org?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
