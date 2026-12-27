// Central transfer-rate meter for downloads that are not measured by the Go
// torrent daemon (the app update APK and the progress-only fallback). It uses
// the same rolling window of completed bytes as the daemon so the speed starts
// steady instead of showing a first-second burst that then drops off.
const RATE_WINDOW_MS = 4000;
const RATE_WARMUP_MS = 1500;
const RATE_MAX_SAMPLES = 64;

interface RateSample {
  at: number;
  bytes: number;
}

export class DownloadRate {
  private samples: RateSample[] = [];
  private speed = 0;

  observe(bytes: number, now: number = Date.now()): number {
    const last = this.samples[this.samples.length - 1];
    // A counter reset or a pause longer than the window starts a new baseline.
    if (last && (bytes < last.bytes || now - last.at > RATE_WINDOW_MS)) {
      this.samples = [];
      this.speed = 0;
    }

    const current = this.samples[this.samples.length - 1];
    if (current && now <= current.at) {
      if (bytes > current.bytes) {
        this.samples[this.samples.length - 1] = { at: current.at, bytes };
      }
    } else {
      this.samples.push({ at: now, bytes });
    }

    const cutoff = now - RATE_WINDOW_MS;
    while (this.samples.length > 2 && this.samples[0].at <= cutoff) {
      this.samples.shift();
    }
    if (this.samples.length > RATE_MAX_SAMPLES) {
      this.samples.splice(0, this.samples.length - RATE_MAX_SAMPLES);
    }
    if (this.samples.length < 2) {
      this.speed = 0;
      return 0;
    }

    const first = this.samples[0];
    const end = this.samples[this.samples.length - 1];
    const span = end.at - first.at;
    if (span < RATE_WARMUP_MS) {
      return this.speed;
    }
    if (span <= 0 || end.bytes < first.bytes) {
      this.speed = 0;
      return 0;
    }
    this.speed = ((end.bytes - first.bytes) * 1000) / span;
    return this.speed;
  }

  reset(): void {
    this.samples = [];
    this.speed = 0;
  }
}
