import { expect, test } from 'vitest';
import { spotifyTrackUrl } from './spotify';

test.each(['', '.', '..', '\ud800'])('does not link an unusable Spotify path segment %j', (id) => {
  expect(spotifyTrackUrl(id)).toBeUndefined();
});

test('keeps special characters inside a single Spotify track segment', () => {
  expect(spotifyTrackUrl('à/01?')).toBe('https://open.spotify.com/track/%C3%A0%2F01%3F');
});
