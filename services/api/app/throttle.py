from __future__ import annotations

import threading
import time
from collections import defaultdict

from fastapi import HTTPException


class FailureThrottle:
    """Counts attempts/failures per key in a fixed sliding window.

    Best effort and process-local: it shields the database from repeated
    unauthenticated or abusive traffic on single-process deployments, not a
    distributed abuse-control system.
    """

    def __init__(self, limit: int, window_seconds: float = 60.0, max_keys: int = 10000):
        self.limit = limit
        self.window = window_seconds
        self.max_keys = max_keys
        self._events: dict[str, list[float]] = defaultdict(list)
        self._lock = threading.Lock()

    def _evict_locked(self, now: float) -> None:
        if len(self._events) <= self.max_keys:
            return
        for stale in [k for k, v in self._events.items() if not v or now - v[-1] >= self.window]:
            del self._events[stale]
        if len(self._events) > self.max_keys:
            # Bound memory even under a high-cardinality IP spray attack.
            overflow = len(self._events) - self.max_keys
            oldest = sorted(self._events.items(), key=lambda item: item[1][-1] if item[1] else 0.0)
            for key, _ in oldest[:overflow]:
                del self._events[key]

    def ensure_allowed(self, key: str) -> None:
        """Raise 429 if `key` has already reached `limit` within the window."""
        if not key:
            key = 'unknown'
        now = time.monotonic()
        with self._lock:
            entries = self._events.get(key)
            if not entries:
                return
            recent = [stamp for stamp in entries if now - stamp < self.window]
            if recent:
                self._events[key] = recent
            else:
                del self._events[key]
            saturated = len(recent) >= self.limit
        if saturated:
            raise HTTPException(429, 'Too many attempts from this address; retry later')

    def check(self, key: str) -> None:
        """Record an event; raise 429 once the window holds more than `limit`."""
        if not key:
            key = 'unknown'
        now = time.monotonic()
        with self._lock:
            self._evict_locked(now)
            recent = [stamp for stamp in self._events[key] if now - stamp < self.window]
            recent.append(now)
            self._events[key] = recent
            saturated = len(recent) > self.limit
        if saturated:
            raise HTTPException(429, 'Too many failed attempts from this address; retry later')
