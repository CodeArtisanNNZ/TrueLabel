// F24: bound CPU/memory work before multipart parsing; process-local safety limits.
import { HttpException, HttpStatus, Injectable } from '@nestjs/common';

const WINDOW_MS = 60_000;
const MAX_UPLOADS_PER_WINDOW = 6;
const MAX_CONFIRMS_PER_WINDOW = 12;
const MAX_TRACKED_ACCOUNTS = 2_000;
const MAX_CONCURRENT_UPLOADS = 2;
type Operation = 'extract' | 'confirm';

interface RateWindow {
  startedAt: number;
  extract: number;
  confirm: number;
}

@Injectable()
export class OcrRateLimitService {
  private readonly windows = new Map<number, RateWindow>();
  private activeUploads = 0;

  // F24: returns an idempotent release function called after success/failure/cancellation.
  acquire(userId: number, operation: Operation, now = Date.now()): () => void {
    this.expireOldWindows(now);
    const window = this.windows.get(userId) || this.newWindow(userId, now);
    const limit = operation === 'extract' ? MAX_UPLOADS_PER_WINDOW : MAX_CONFIRMS_PER_WINDOW;
    if (window[operation] >= limit ||
        (operation === 'extract' && this.activeUploads >= MAX_CONCURRENT_UPLOADS)) {
      throw this.busy();
    }
    window[operation]++;
    if (operation !== 'extract') return () => undefined;
    this.activeUploads++;
    let released = false;
    return () => {
      if (!released) this.activeUploads--;
      released = true;
    };
  }

  private expireOldWindows(now: number): void {
    for (const [id, window] of this.windows) {
      if (now - window.startedAt >= WINDOW_MS) this.windows.delete(id);
    }
  }

  private newWindow(userId: number, now: number): RateWindow {
    if (this.windows.size >= MAX_TRACKED_ACCOUNTS) throw this.busy();
    const window = { startedAt: now, extract: 0, confirm: 0 };
    this.windows.set(userId, window);
    return window;
  }

  private busy(): HttpException {
    return new HttpException('Too many label requests. Wait a moment or use manual entry.', HttpStatus.TOO_MANY_REQUESTS);
  }
}
