import { describe, expect, it } from 'vitest';
import {
  advanceReadingSession,
  advanceTvSession,
  BOOKS,
  createDefaultBookmark,
  PAGES_PER_READING_MINUTE,
  startReadingSession,
  startTvSession,
} from '../../data/mediaManager';
import { Mulberry32 } from '../core/rng';

describe('mediaManager TV & page-paced book transitions', () => {
  it('decrements TV episode time and rotates to a different show past episode end', () => {
    const rng = new Mulberry32(12345);
    const initial = startTvSession(rng);
    expect(initial.minutesRemaining).toBe(initial.episodeMinutes);

    const mid = advanceTvSession(initial, 10, rng);
    expect(mid.episodeEnded).toBe(false);
    expect(mid.tvSession.title).toBe(initial.title);
    expect(mid.tvSession.minutesRemaining).toBe(initial.episodeMinutes - 10);

    const rolled = advanceTvSession(mid.tvSession, initial.episodeMinutes, rng);
    expect(rolled.episodeEnded).toBe(true);
    expect(rolled.tvSession.title).not.toBe(initial.title);
    expect(rolled.tvSession.minutesRemaining).toBeGreaterThan(0);
    expect(rolled.tvSession.minutesRemaining).toBeLessThanOrEqual(
      rolled.tvSession.episodeMinutes,
    );
  });

  it('handles multi-episode skips cleanly', () => {
    const rng = new Mulberry32(999);
    const initial = startTvSession(rng);
    const afterLongWatch = advanceTvSession(initial, 75, rng);

    expect(afterLongWatch.episodeEnded).toBe(true);
    expect(afterLongWatch.tvSession.minutesRemaining).toBeGreaterThan(0);
    expect(afterLongWatch.tvSession.minutesRemaining).toBeLessThanOrEqual(
      afterLongWatch.tvSession.episodeMinutes,
    );
  });

  it('paces reading at ~0.65 pages/min using books.json page counts and rolls over at 100%', () => {
    const rng = new Mulberry32(777);
    const witches = BOOKS.find((b) => b.title === 'Witches Abroad')!;
    const acheron = BOOKS.find((b) => b.title === 'Acheron')!;
    expect(witches.pages).toBe(352);
    expect(acheron.pages).toBe(736);

    const bookmark = {
      title: witches.title,
      author: witches.author,
      currentPage: 35,
      totalPages: witches.pages,
      progressPct: 10,
    };
    const session = startReadingSession(bookmark, rng);

    // 40 minutes at 0.65 pages/min = +26 pages (~7.39% of 352 pages)
    const step40 = advanceReadingSession(session, bookmark, 40, rng);
    const expectedPages = Math.round(
      (0.1 * witches.pages) + 40 * PAGES_PER_READING_MINUTE,
    );
    expect(step40.bookBookmark.title).toBe('Witches Abroad');
    expect(step40.bookBookmark.currentPage).toBe(expectedPages);

    // Rollover from 98% across 100% into a different book
    const nearEndBookmark = {
      ...createDefaultBookmark(rng),
      title: witches.title,
      author: witches.author,
      totalPages: witches.pages,
      currentPage: 345,
      progressPct: 98,
    };
    const nearEndSession = startReadingSession(nearEndBookmark, rng);
    const rolled = advanceReadingSession(nearEndSession, nearEndBookmark, 30, rng);

    expect(rolled.bookBookmark.title).not.toBe(witches.title);
    expect(rolled.readingSession.title).toBe(rolled.bookBookmark.title);
    expect(rolled.bookBookmark.progressPct).toBeGreaterThanOrEqual(0);
    expect(rolled.bookBookmark.progressPct).toBeLessThan(100);
  });
});
