import showsData from './shows.json';
import booksData from './books.json';
import type { RngSource } from '../engine/core/rng';
import type { ReadingSession, TvSession } from '../engine/types';

export interface ShowEntry {
  title: string;
  episodeMinutes: number;
}

export interface BookEntry {
  title: string;
  author: string;
  pages: number;
}

export interface BookBookmark {
  title: string;
  author: string;
  currentPage: number;
  totalPages: number;
  progressPct: number;
}

export const PAGES_PER_READING_MINUTE = 0.65; // ~39 pages/hour

export const SHOWS: readonly ShowEntry[] = showsData;
export const BOOKS: readonly BookEntry[] = booksData;

export function pickRandomItem<T>(
  items: readonly T[],
  rng: RngSource,
  excludeFn?: (item: T) => boolean,
): T {
  const pool = excludeFn ? items.filter((item) => !excludeFn(item)) : items;
  const source = pool.length > 0 ? pool : items;
  return rng.pick(source);
}

export function findBookMeta(title: string): BookEntry | undefined {
  return BOOKS.find((b) => b.title === title);
}

export function pageFromPct(progressPct: number, totalPages: number): number {
  const clamped = Math.max(0, Math.min(100, progressPct));
  return Math.min(totalPages, Math.max(1, Math.round((clamped / 100) * totalPages)));
}

export function createDefaultBookmark(rng: RngSource): BookBookmark {
  const initial = pickRandomItem(BOOKS, rng);
  const progressPct = 12;
  return {
    title: initial.title,
    author: initial.author,
    totalPages: initial.pages,
    currentPage: pageFromPct(progressPct, initial.pages),
    progressPct,
  };
}

export function isKnownBookTitle(title: string): boolean {
  return BOOKS.some((b) => b.title === title);
}

export function startTvSession(
  rng: RngSource,
  previousTitle?: string,
): TvSession {
  const show = pickRandomItem(
    SHOWS,
    rng,
    previousTitle ? (s) => s.title === previousTitle : undefined,
  );
  return {
    title: show.title,
    episodeMinutes: show.episodeMinutes,
    minutesRemaining: show.episodeMinutes,
  };
}

export function advanceTvSession(
  session: TvSession,
  elapsedMinutes: number,
  rng: RngSource,
): { tvSession: TvSession; episodeEnded: boolean } {
  if (elapsedMinutes <= 0) {
    return { tvSession: session, episodeEnded: false };
  }
  let remaining = session.minutesRemaining - elapsedMinutes;
  if (remaining > 0) {
    return {
      tvSession: {
        ...session,
        minutesRemaining: remaining,
      },
      episodeEnded: false,
    };
  }

  let currentTitle = session.title;
  let nextShow = pickRandomItem(SHOWS, rng, (s) => s.title === currentTitle);
  while (remaining <= 0) {
    nextShow = pickRandomItem(SHOWS, rng, (s) => s.title === currentTitle);
    currentTitle = nextShow.title;
    remaining += nextShow.episodeMinutes;
  }

  return {
    tvSession: {
      title: nextShow.title,
      episodeMinutes: nextShow.episodeMinutes,
      minutesRemaining: remaining,
    },
    episodeEnded: true,
  };
}

export function startReadingSession(
  bookmark: BookBookmark,
  rng: RngSource,
): ReadingSession {
  const sessionTargetMinutes = rng.int(15, 50);
  return {
    title: bookmark.title,
    author: bookmark.author,
    currentPage: bookmark.currentPage,
    totalPages: bookmark.totalPages,
    progressPct: bookmark.progressPct,
    sessionTargetMinutes,
    sessionElapsedMinutes: 0,
  };
}

export function advanceReadingSession(
  session: ReadingSession,
  bookmark: BookBookmark,
  elapsedMinutes: number,
  rng: RngSource,
): { readingSession: ReadingSession; bookBookmark: BookBookmark } {
  if (elapsedMinutes <= 0) {
    return { readingSession: session, bookBookmark: bookmark };
  }

  let currentPagesRead =
    (session.progressPct / 100) * session.totalPages +
    elapsedMinutes * PAGES_PER_READING_MINUTE;
  let title = session.title;
  let author = session.author;
  let totalPages = session.totalPages;

  while (currentPagesRead >= totalPages) {
    currentPagesRead -= totalPages;
    const nextBook = pickRandomItem(BOOKS, rng, (b) => b.title === title);
    title = nextBook.title;
    author = nextBook.author;
    totalPages = nextBook.pages;
  }

  const nextPct = (currentPagesRead / totalPages) * 100;
  const currentPage = pageFromPct(nextPct, totalPages);

  const nextBookmark: BookBookmark = {
    title,
    author,
    currentPage,
    totalPages,
    progressPct: nextPct,
  };

  return {
    readingSession: {
      ...session,
      title,
      author,
      currentPage,
      totalPages,
      progressPct: nextPct,
      sessionElapsedMinutes: session.sessionElapsedMinutes + elapsedMinutes,
    },
    bookBookmark: nextBookmark,
  };
}
