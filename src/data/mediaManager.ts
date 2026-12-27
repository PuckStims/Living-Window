import showsData from './shows.json';
import booksData from './books.json';
import type { ReadingSession, TvSession } from '../engine/types';

export interface ShowEntry {
  title: string;
  episodeMinutes: number;
}

export interface BookEntry {
  title: string;
  author: string;
}

interface BookBookmark {
  title: string;
  author: string;
  progressPct: number;
}

const BOOKMARK_STORAGE_KEY = 'windowpane.readingBookmark.v1';
const PCT_PER_READING_MINUTE = 0.85; // ~118 minutes to finish a book across cozy sessions

const shows: ShowEntry[] = showsData;
const books: BookEntry[] = booksData;

function pickRandomItem<T>(items: T[], excludeFn?: (item: T) => boolean): T {
  const pool = excludeFn ? items.filter((item) => !excludeFn(item)) : items;
  const source = pool.length > 0 ? pool : items;
  const idx = Math.floor(Math.random() * source.length);
  return source[idx];
}

export function startTvSession(previousTitle?: string): TvSession {
  const show = pickRandomItem(
    shows,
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
): TvSession {
  if (elapsedMinutes <= 0) return session;
  let remaining = session.minutesRemaining - elapsedMinutes;
  if (remaining > 0) {
    return {
      ...session,
      minutesRemaining: remaining,
    };
  }

  // Rotate to a different random show if the resident stays past episode end
  let currentTitle = session.title;
  let nextShow = pickRandomItem(shows, (s) => s.title === currentTitle);
  while (remaining <= 0) {
    nextShow = pickRandomItem(shows, (s) => s.title === currentTitle);
    currentTitle = nextShow.title;
    remaining += nextShow.episodeMinutes;
  }

  return {
    title: nextShow.title,
    episodeMinutes: nextShow.episodeMinutes,
    minutesRemaining: remaining,
  };
}

export function loadBookBookmark(): BookBookmark {
  try {
    const raw = window.localStorage.getItem(BOOKMARK_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<BookBookmark>;
      if (
        typeof parsed.title === 'string' &&
        typeof parsed.author === 'string' &&
        typeof parsed.progressPct === 'number' &&
        Number.isFinite(parsed.progressPct)
      ) {
        const exists = books.some((b) => b.title === parsed.title);
        if (exists) {
          return {
            title: parsed.title,
            author: parsed.author,
            progressPct: Math.min(99.5, Math.max(0, parsed.progressPct)),
          };
        }
      }
    }
  } catch {
    // Ignore storage access failures
  }

  const initial = pickRandomItem(books);
  const bookmark: BookBookmark = {
    title: initial.title,
    author: initial.author,
    progressPct: 12,
  };
  saveBookBookmark(bookmark);
  return bookmark;
}

export function saveBookBookmark(bookmark: BookBookmark): void {
  try {
    window.localStorage.setItem(BOOKMARK_STORAGE_KEY, JSON.stringify(bookmark));
  } catch {
    // Ignore storage quota / privacy mode failures
  }
}

export function startReadingSession(): ReadingSession {
  const bookmark = loadBookBookmark();
  const sessionTargetMinutes = 15 + Math.floor(Math.random() * 36); // 15-50 minutes
  return {
    title: bookmark.title,
    author: bookmark.author,
    progressPct: bookmark.progressPct,
    sessionTargetMinutes,
    sessionElapsedMinutes: 0,
  };
}

export function advanceReadingSession(
  session: ReadingSession,
  elapsedMinutes: number,
): ReadingSession {
  if (elapsedMinutes <= 0) return session;
  let nextPct = session.progressPct + elapsedMinutes * PCT_PER_READING_MINUTE;
  let title = session.title;
  let author = session.author;

  if (nextPct >= 100) {
    const nextBook = pickRandomItem(books, (b) => b.title === title);
    title = nextBook.title;
    author = nextBook.author;
    nextPct = nextPct % 100;
  }

  saveBookBookmark({ title, author, progressPct: nextPct });

  return {
    ...session,
    title,
    author,
    progressPct: nextPct,
    sessionElapsedMinutes: session.sessionElapsedMinutes + elapsedMinutes,
  };
}
