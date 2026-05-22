export function mockTimerStorageKey(testId: string) {
  return `del_mock_timer_start_${testId}`;
}

export function clearMockTimer(testId: string) {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(mockTimerStorageKey(testId));
}

export function initMockTimer(testId: string) {
  if (typeof window === "undefined") return;
  const startKey = mockTimerStorageKey(testId);
  if (!sessionStorage.getItem(startKey)) {
    sessionStorage.setItem(startKey, new Date().toISOString());
  }
}

export function getMockTimerElapsed(testId: string): number {
  if (typeof window === "undefined") return 0;
  initMockTimer(testId);
  const raw = sessionStorage.getItem(mockTimerStorageKey(testId));
  const startedAt = raw ? Date.parse(raw) : Date.now();
  return Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
}

/** Stopwatch display: 00:00:06 */
export function formatElapsedStopwatch(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

export function formatTimeTaken(seconds: number): string {
  return formatElapsedStopwatch(seconds);
}
