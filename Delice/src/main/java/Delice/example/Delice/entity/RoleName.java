package Delice.example.Delice.entity;

import java.util.Locale;

public enum RoleName {
	ADMIN,
	TECHNICIEN,
	UTILISATEUR;

	public static RoleName fromValue(String value) {
		if (value == null || value.isBlank()) {
			throw new IllegalArgumentException("Role requis");
		}
		String normalized = value.trim().toUpperCase(Locale.ROOT);
		if ("USER".equals(normalized)) {
			return UTILISATEUR;
		}
		return RoleName.valueOf(normalized);
	}
}
