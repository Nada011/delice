package Delice.example.Delice.controller;

import Delice.example.Delice.dto.AuthRequest;
import Delice.example.Delice.dto.AuthResponse;
import Delice.example.Delice.dto.ForgotPasswordRequest;
import Delice.example.Delice.dto.ResetPasswordRequest;
import Delice.example.Delice.entity.Utilisateur;
import Delice.example.Delice.security.JwtService;
import Delice.example.Delice.security.LoginAttemptService;
import Delice.example.Delice.service.UtilisateurLookupService;
import Delice.example.Delice.service.UtilisateurService;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

	private final UtilisateurLookupService utilisateurLookup;
	private final AuthenticationManager authenticationManager;
	private final JwtService jwtService;
	private final UtilisateurService utilisateurService;
	private final LoginAttemptService loginAttemptService;

	public AuthController(UtilisateurLookupService utilisateurLookup, AuthenticationManager authenticationManager,
			JwtService jwtService, UtilisateurService utilisateurService, LoginAttemptService loginAttemptService) {
		this.utilisateurLookup = utilisateurLookup;
		this.authenticationManager = authenticationManager;
		this.jwtService = jwtService;
		this.utilisateurService = utilisateurService;
		this.loginAttemptService = loginAttemptService;
	}

	@PostMapping("/login")
	public AuthResponse login(@RequestBody AuthRequest req) {
		if (req.getMatriculeOrEmail() == null || req.getMatriculeOrEmail().isBlank()) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "matriculeOrEmail requis");
		}
		if (req.getPassword() == null || req.getPassword().isBlank()) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "password requis");
		}

		String key = req.getMatriculeOrEmail().trim().toLowerCase();
		if (loginAttemptService.isBlocked(key)) {
			long seconds = loginAttemptService.secondsUntilUnlock(key);
			throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
					"Trop de tentatives. Reessayez dans " + seconds + "s.");
		}

		Authentication auth;
		try {
			auth = authenticationManager.authenticate(
					new UsernamePasswordAuthenticationToken(req.getMatriculeOrEmail(), req.getPassword()));
		} catch (AuthenticationException ex) {
			loginAttemptService.onFailure(key);
			throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Identifiants invalides");
		}
		loginAttemptService.onSuccess(key);

		String role = auth.getAuthorities().stream()
				.map(GrantedAuthority::getAuthority)
				.findFirst()
				.map(authority -> authority.replace("ROLE_", ""))
				.orElse("UTILISATEUR");

		Utilisateur u = utilisateurLookup.resolveByLogin(auth.getName());
		String token = jwtService.generateToken(auth.getName(), role, u.getPrenom(), u.getNom(), u.getEmail());
		return new AuthResponse(token, role);
	}

	@PostMapping("/forgot-password")
	public void forgotPassword(@RequestBody ForgotPasswordRequest req) {
		utilisateurService.requestPasswordReset(req.getEmail());
	}

	@PostMapping("/reset-password")
	public void resetPassword(@RequestBody ResetPasswordRequest req) {
		utilisateurService.resetPassword(req.getToken(), req.getNewPassword());
	}
}

