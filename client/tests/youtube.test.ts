import assert from 'node:assert/strict';
import { test } from 'node:test';

import { pickUrl, youtubeEmbed, youtubeUrl } from '../src/app/domain/youtube.ts';
import { catalog } from './catalog.ts';

test('all artist picks use valid YouTube IDs and retain playlist position', () => {
  for (const pick of catalog.picks) {
    const url = pickUrl(pick);
    assert.equal(youtubeUrl(url), url);
    assert.equal(new URL(youtubeEmbed(url)!).origin, 'https://www.youtube-nocookie.com');
  }
  const coding = catalog.picks.find((pick) => pick.artist === 'Productivity FM')!;
  assert.equal(
    pickUrl(coding),
    'https://www.youtube.com/watch?v=FEm4U3Uq8U4&list=PLF9IyuDzfXyw11a13RP0hNulvP5nh-LYc&index=2',
  );
  assert.equal(new URL(youtubeEmbed(pickUrl(coding))!).searchParams.get('index'), '1');
  assert.equal(youtubeEmbed('https://example.org/watch?v=FEm4U3Uq8U4'), null);
  assert.equal(
    youtubeEmbed('https://youtu.be/FEm4U3Uq8U4?t=1m23s'),
    'https://www.youtube-nocookie.com/embed/FEm4U3Uq8U4?start=83',
  );
});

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
