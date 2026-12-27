package daemon

import (
	"strconv"
	"strings"
	"sync"
	"time"
)

// One central rate tracker for every consumer of torrent stats: the in-app
// progress poller, the native download notification service, the player stall
// check and source probes all read the same smoothed value. A rolling window
// of verified byte counts (not the network read counter, which includes
// unverified pieces) avoids the start-up burst and the spikes caused by
// several callers sampling the previous-call delta at different moments.
const (
	rateWindow     = 4 * time.Second
	rateWarmup     = 1500 * time.Millisecond
	rateMaxSamples = 64
)

type rateSample struct {
	at    time.Time
	bytes int64
}

type rateMeter struct {
	samples []rateSample
	speed   float64
}

func (m *rateMeter) observe(now time.Time, bytes int64) float64 {
	if len(m.samples) > 0 {
		last := m.samples[len(m.samples)-1]
		// A counter reset or a pause longer than the window starts a new
		// baseline, so stale bytes never produce a fake burst.
		if bytes < last.bytes || now.Sub(last.at) > rateWindow {
			m.samples = m.samples[:0]
			m.speed = 0
		}
	}
	m.samples = append(m.samples, rateSample{at: now, bytes: bytes})

	cutoff := now.Add(-rateWindow)
	for len(m.samples) > 2 && !m.samples[0].at.After(cutoff) {
		m.samples = m.samples[1:]
	}
	if len(m.samples) > rateMaxSamples {
		m.samples = m.samples[len(m.samples)-rateMaxSamples:]
	}
	if len(m.samples) < 2 {
		m.speed = 0
		return 0
	}

	first := m.samples[0]
	last := m.samples[len(m.samples)-1]
	span := last.at.Sub(first.at)
	if span < rateWarmup {
		return m.speed
	}
	if span <= 0 || last.bytes < first.bytes {
		m.speed = 0
		return 0
	}
	m.speed = float64(last.bytes-first.bytes) / span.Seconds()
	return m.speed
}

type rateTracker struct {
	mu     sync.Mutex
	meters map[string]*rateMeter
}

var rates = rateTracker{meters: map[string]*rateMeter{}}

func (t *rateTracker) observe(key string, bytes int64, now time.Time) float64 {
	t.mu.Lock()
	defer t.mu.Unlock()
	meter := t.meters[key]
	if meter == nil {
		meter = &rateMeter{}
		t.meters[key] = meter
	}
	return meter.observe(now, bytes)
}

func (t *rateTracker) observeDownload(hash string, bytes int64, now time.Time) float64 {
	return t.observe(normalizeHash(hash)+":dl", bytes, now)
}

func (t *rateTracker) observeUpload(hash string, bytes int64, now time.Time) float64 {
	return t.observe(normalizeHash(hash)+":ul", bytes, now)
}

func (t *rateTracker) observeFileDownload(hash string, index int, bytes int64, now time.Time) float64 {
	return t.observe(normalizeHash(hash)+":"+strconv.Itoa(index)+":dl", bytes, now)
}

func (t *rateTracker) reset(hash string) {
	prefix := normalizeHash(hash) + ":"
	t.mu.Lock()
	defer t.mu.Unlock()
	for key := range t.meters {
		if strings.HasPrefix(key, prefix) {
			delete(t.meters, key)
		}
	}
}

func (t *rateTracker) resetAll() {
	t.mu.Lock()
	defer t.mu.Unlock()
	t.meters = map[string]*rateMeter{}
}
