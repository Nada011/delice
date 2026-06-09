package Delice.example.Delice.security;

import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

@Service
public class LoginAttemptService {

	private static final int MAX_ATTEMPTS = 5;

	private static final Duration LOCK_DURATION =
			Duration.ofMinutes(2);

	private static class Attempt {

		AtomicInteger count = new AtomicInteger(0);

		Instant lockUntil;
	}

	private final Map<String, Attempt> attempts =
			new ConcurrentHashMap<>();

	public boolean isBlocked(String key) {

		Attempt attempt = attempts.get(key);

		if (attempt == null || attempt.lockUntil == null) {
			return false;
		}

		if (Instant.now().isAfter(attempt.lockUntil)) {

			attempts.remove(key);

			return false;
		}

		return true;
	}

	public long secondsUntilUnlock(String key) {

		Attempt attempt = attempts.get(key);

		if (attempt == null || attempt.lockUntil == null) {
			return 0;
		}

		long seconds = Duration
				.between(Instant.now(), attempt.lockUntil)
				.getSeconds();

		return Math.max(seconds, 0);
	}

	public void onSuccess(String key) {

		attempts.remove(key);
	}

	public void onFailure(String key) {

		Attempt attempt = attempts.computeIfAbsent(
				key,
				k -> new Attempt()
		);

		int failures = attempt.count.incrementAndGet();

		if (failures >= MAX_ATTEMPTS) {

			attempt.lockUntil =
					Instant.now().plus(LOCK_DURATION);
		}
	}
}