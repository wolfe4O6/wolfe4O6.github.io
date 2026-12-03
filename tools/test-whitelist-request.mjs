import test from 'node:test';
import assert from 'node:assert/strict';
import { whitelistRequest, whitelistEndpoint, whitelistSubject } from '../src/lib/whitelist-request.mjs';

test('accepts Java usernames and fixes the notification endpoint and subject', () => {
  assert.equal(whitelistEndpoint, 'https://formsubmit.co/wk@williamkearns.org');
  for (const username of ['abc', '_a1', 'Test_Player', 'a'.repeat(16)]) {
    assert.deepEqual(whitelistRequest(username), { username, _subject: whitelistSubject });
  }
});

test('rejects malformed usernames and header, markup, URL, and command injection', () => {
  for (const username of ['', 'ab', 'a'.repeat(17), ' leading', 'trailing ', 'two words',
    'name\n', 'name\r\nBcc:bad@example.com', 'name&bcc=bad@example.com',
    'name?subject=spam', 'name%0d%0aBcc:x', '<script>alert(1)</script>',
    'name;op other', '../whitelist', 'http://bad.test', 'éclair', '玩家123',
    'name\u0000', 'name\u2028', null, undefined, {}, 123]) {
    assert.throws(() => whitelistRequest(username));
  }
});
