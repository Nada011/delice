package Delice.example.Delice.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.annotation.PostConstruct;
import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class JwtService {

	private final String secret;
	private final long expirationMinutes;
	private SecretKey key;

	public JwtService(
			@Value("${app.jwt.secret}") String secret,
			@Value("${app.jwt.expiration-minutes}") long expirationMinutes
	) {
		this.secret = secret;
		this.expirationMinutes = expirationMinutes;
	}

	@PostConstruct
	void init() {
		byte[] keyBytes = secret.getBytes(StandardCharsets.UTF_8);
		if (keyBytes.length < 32) {
			throw new IllegalStateException("app.jwt.secret must be at least 32 characters.");
		}
		this.key = Keys.hmacShaKeyFor(keyBytes);
	}

	public String generateToken(String subject, String role) {
		return generateToken(subject, role, null, null, null);
	}

	public String generateToken(String subject, String role, String prenom, String nom, String email) {
		Instant now = Instant.now();
		String normalizedRole = normalizeRole(role);
		var builder = Jwts.builder()
				.subject(subject)
				.claim("roles", List.of("ROLE_" + normalizedRole))
				.issuedAt(Date.from(now))
				.expiration(Date.from(now.plusSeconds(expirationMinutes * 60)));
		if (prenom != null && !prenom.isBlank()) {
			builder.claim("prenom", prenom.trim());
		}
		if (nom != null && !nom.isBlank()) {
			builder.claim("nom", nom.trim());
		}
		if (email != null && !email.isBlank()) {
			builder.claim("email", email.trim());
		}
		return builder.signWith(key).compact();
	}

	public Claims parseValidatedClaims(String token) {
		try {
			return parseAllClaims(token);
		} catch (Exception ex) {
			return null;
		}
	}

	public String extractSubject(Claims claims) {
		return claims.getSubject();
	}

	public List<String> extractRoles(Claims claims) {
		Object rolesClaim = claims.get("roles");
		if (rolesClaim instanceof List<?> rolesList) {
			return rolesList.stream()
					.filter(String.class::isInstance)
					.map(String.class::cast)
					.map(this::ensureRolePrefix)
					.toList();
		}
		if (rolesClaim instanceof String role) {
			return List.of(ensureRolePrefix(role));
		}
		return List.of();
	}

	private Claims parseAllClaims(String token) {
		return Jwts.parser()
				.verifyWith(key)
				.build()
				.parseSignedClaims(token)
				.getPayload();
	}

	private String normalizeRole(String role) {
		if (role == null || role.isBlank()) {
			return "UTILISATEUR";
		}
		String cleaned = role.trim().toUpperCase();
		if (cleaned.startsWith("ROLE_")) {
			cleaned = cleaned.substring(5);
		}
		if ("USER".equals(cleaned)) {
			return "UTILISATEUR";
		}
		return cleaned;
	}

	private String ensureRolePrefix(String role) {
		String normalized = normalizeRole(role);
		return "ROLE_" + normalized;
	}
}