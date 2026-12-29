import random
import time

RETRYABLE_STATUS_CODES = {429, 502, 503}


def call_with_backoff(fn, retries=2, base_delay=0.6):
    last_exc = None
    for attempt in range(retries + 1):
        try:
            return fn()
        except Exception as exc:
            last_exc = exc
            status = getattr(exc, "status_code", None) or getattr(exc, "code", None)
            msg = str(exc)
            is_retryable = status in RETRYABLE_STATUS_CODES or any(
                code in msg for code in ("429", "502", "503", "UNAVAILABLE")
            )
            if not is_retryable or attempt == retries:
                raise
            sleep_for = base_delay * (2**attempt) + random.uniform(0, 0.25)
            time.sleep(sleep_for)
    # pyrefly: ignore[bad-raise]
    raise last_exc