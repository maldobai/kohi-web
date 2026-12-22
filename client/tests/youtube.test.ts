import assert from 'node:assert/strict';
import { test } from 'node:test';

import { youtubeUrl } from '../src/app/domain/youtube.ts';

test('YouTube links keep the video, playlist, position and time without sharing tokens', () => {
  assert.equal(
    youtubeUrl('https://youtu.be/M7lc1UVf-VE?si=drop&list=PL123&index=2&start=65'),
    'https://www.youtube.com/watch?v=M7lc1UVf-VE&list=PL123&t=65&index=2',
  );
  assert.equal(
    youtubeUrl('music.youtube.com/playlist?list=PL123'),
    'https://www.youtube.com/playlist?list=PL123',
  );
});

test('unrelated hosts, invalid IDs and empty links are rejected', () => {
  for (const link of [
    '',
    'https://example.org/watch?v=M7lc1UVf-VE',
    'youtu.be/short',
    'youtube.com/playlist',
  ]) {
    assert.equal(youtubeUrl(link), null);
  }
});
