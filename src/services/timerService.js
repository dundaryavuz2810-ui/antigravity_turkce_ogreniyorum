import { DAILY_BUCKETS, DAILY_GOAL_MINUTES } from '../data/categories.js';
import { getLocalDateKey, normalizeDailyRollover } from './storageService.js';

const IDLE_TIMEOUT_MS = 45000; // 45 saniye etkileşim yoksa aktif sayaç durur

export class ActiveStudyTimer {
  constructor({ onMinuteTick, onStateChange, onGoalReached }) {
    this.onMinuteTick = onMinuteTick;
    this.onStateChange = onStateChange;
    this.onGoalReached = onGoalReached;
    this.activeBucket = 'grammar';
    this.lastInteractionAt = Date.now();
    this.intervalId = null;
    this.isPaused = false;
    this.pauseReason = '';
    this._boundActivity = () => this.recordInteraction();
    this._boundVisibility = () => this.evaluateActivity();
  }

  setBucket(bucketId) {
    if (DAILY_BUCKETS.some((b) => b.id === bucketId)) {
      this.activeBucket = bucketId;
    }
  }

  recordInteraction() {
    const wasPaused = this.isPaused;
    this.lastInteractionAt = Date.now();
    if (document.visibilityState === 'visible' && wasPaused) {
      this.isPaused = false;
      this.pauseReason = '';
      this.onStateChange?.({ isPaused: false, pauseReason: '', bucket: this.activeBucket });
    }
  }

  evaluateActivity() {
    const hidden = document.visibilityState !== 'visible';
    const idle = Date.now() - this.lastInteractionAt > IDLE_TIMEOUT_MS;
    const nextPaused = hidden || idle;
    const nextReason = hidden
      ? 'Sekme arka planda — süre duraklatıldı'
      : idle
        ? 'Hareketsizlik algılandı — süre duraklatıldı'
        : '';

    if (nextPaused !== this.isPaused || nextReason !== this.pauseReason) {
      this.isPaused = nextPaused;
      this.pauseReason = nextReason;
      this.onStateChange?.({ isPaused: nextPaused, pauseReason: nextReason, bucket: this.activeBucket });
    }
    return !nextPaused;
  }

  start(getProgress) {
    this.stop();
    this.lastInteractionAt = Date.now();
    window.addEventListener('pointerdown', this._boundActivity, { passive: true });
    window.addEventListener('keydown', this._boundActivity, { passive: true });
    window.addEventListener('scroll', this._boundActivity, { passive: true });
    window.addEventListener('focus', this._boundVisibility);
    document.addEventListener('visibilitychange', this._boundVisibility);

    this.intervalId = window.setInterval(() => {
      if (!this.evaluateActivity()) return;
      const progress = getProgress();
      if (!progress) return;
      normalizeDailyRollover(progress);
      progress.dailySecondsBuffer = (progress.dailySecondsBuffer || 0) + 1;

      if (progress.dailySecondsBuffer >= 60) {
        progress.dailySecondsBuffer -= 60;
        const today = getLocalDateKey();
        progress.dailyMinutesToday = (progress.dailyMinutesToday || 0) + 1;
        progress.totalMinutes = (progress.totalMinutes || 0) + 1;
        progress.weeklyMinutes[today] = progress.dailyMinutesToday;
        progress.dailyBuckets[this.activeBucket] = (progress.dailyBuckets[this.activeBucket] || 0) + 1;

        this.onMinuteTick?.(progress);

        if (
          progress.dailyMinutesToday >= DAILY_GOAL_MINUTES &&
          progress.dailyGoalNotifiedDate !== today
        ) {
          progress.dailyGoalNotifiedDate = today;
          this.onGoalReached?.(progress);
        }
      }
    }, 1000);
  }

  stop() {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    window.removeEventListener('pointerdown', this._boundActivity);
    window.removeEventListener('keydown', this._boundActivity);
    window.removeEventListener('scroll', this._boundActivity);
    window.removeEventListener('focus', this._boundVisibility);
    document.removeEventListener('visibilitychange', this._boundVisibility);
  }
}

export function getDailySummary(progress) {
  const safe = progress || {};
  const todayMin = Math.max(0, Number(safe.dailyMinutesToday || 0));
  const remaining = Math.max(0, DAILY_GOAL_MINUTES - todayMin);
  const pct = Math.min(100, Math.round((todayMin / DAILY_GOAL_MINUTES) * 100));
  const buckets = DAILY_BUCKETS.map((b) => {
    const done = Number(safe.dailyBuckets?.[b.id] || 0);
    return {
      ...b,
      doneMinutes: done,
      pct: Math.min(100, Math.round((done / b.targetMinutes) * 100))
    };
  });
  return {
    goalMinutes: DAILY_GOAL_MINUTES,
    todayMinutes: todayMin,
    remainingMinutes: remaining,
    completionPct: pct,
    isGoalCompleted: todayMin >= DAILY_GOAL_MINUTES,
    buckets
  };
}
