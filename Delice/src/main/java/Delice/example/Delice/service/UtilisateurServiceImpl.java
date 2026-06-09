package Delice.example.Delice.service;

import Delice.example.Delice.dto.UtilisateurDTO;
import Delice.example.Delice.entity.Role;
import Delice.example.Delice.entity.RoleName;
import Delice.example.Delice.entity.Utilisateur;
import Delice.example.Delice.repository.RoleRepository;
import Delice.example.Delice.repository.UtilisateurRepository;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class UtilisateurServiceImpl implements UtilisateurService {

	private static final Logger log = LoggerFactory.getLogger(UtilisateurServiceImpl.class);

	private final UtilisateurRepository repository;
	private final RoleRepository roleRepository;
	private final PasswordEncoder passwordEncoder;
	private final EmailService emailService;
	private final AffectationService affectationService;
	private final String resetBaseUrl;

	public UtilisateurServiceImpl(UtilisateurRepository repository, RoleRepository roleRepository,
			PasswordEncoder passwordEncoder, EmailService emailService, AffectationService affectationService,
			@Value("${app.reset-password.base-url:http://localhost:8080/reset-password}") String resetBaseUrl) {
		this.repository = repository;
		this.roleRepository = roleRepository;
		this.passwordEncoder = passwordEncoder;
		this.emailService = emailService;
		this.affectationService = affectationService;
		this.resetBaseUrl = resetBaseUrl;
	}

	@Override
	public UtilisateurDTO create(UtilisateurDTO dto) {
		String matricule = requireMatricule(dto.getMatricule());
		validateUniqueFields(dto.getEmail(), matricule, null);
		validatePasswords(dto.getMotDePasse(), dto.getConfirmationMotDePasse());
		Utilisateur u = new Utilisateur();
		u.setMatricule(matricule);
		u.setNomUtilisateur(matricule);
		u.setEmail(requireEmail(dto.getEmail()));
		applyProfileFields(u, dto);
		u.setMotDePasse(passwordEncoder.encode(dto.getMotDePasse()));
		String roleName = parseAndNormalizeRole(dto.getRole());
		Role role = roleRepository.findByNom(roleName)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Rôle introuvable"));
		u.setRole(role);
		u.setActif(true);

		return toDTO(repository.save(u));
	}

    @Override
    public List<UtilisateurDTO> getAll() {
        return repository.findAll().stream().map(this::toDTO).collect(Collectors.toList());
    }

    @Override
    public UtilisateurDTO getById(Long id) {
        return toDTO(repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Utilisateur introuvable")));
    }

	@Override
	public UtilisateurDTO getByMatricule(String matricule) {
		String key = normalizeOptional(matricule);
		if (key == null) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Matricule requis");
		}
		return toDTO(repository.findByMatricule(key)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Utilisateur introuvable")));
	}

	@Override
	public UtilisateurDTO update(Long id, UtilisateurDTO dto) {
		Utilisateur u = repository.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Utilisateur introuvable"));
		applyProfileFields(u, dto);
		String roleName = parseAndNormalizeRole(dto.getRole());
		Role role = roleRepository.findByNom(roleName)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Rôle introuvable"));
		u.setRole(role);

		return toDTO(repository.save(u));
	}

	@Override
	public UtilisateurDTO updateByMatricule(String matricule, UtilisateurDTO dto) {
		String key = normalizeOptional(matricule);
		if (key == null) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Matricule requis");
		}
		Utilisateur u = repository.findByMatricule(key)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Utilisateur introuvable"));
		return update(u.getId(), dto);
	}

    @Override
    public void delete(Long id) {
        repository.deleteById(id);
    }

	@Override
	@Transactional
	public UtilisateurDTO archive(Long id) {
		Utilisateur u = repository.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Utilisateur introuvable"));
		affectationService.terminerAffectationsOuvertesPourUtilisateur(id);
		u.setActif(false);
		return toDTO(repository.save(u));
	}

	@Override
	public UtilisateurDTO dearchive(Long id) {
		Utilisateur u = repository.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Utilisateur introuvable"));
		u.setActif(true);
		return toDTO(repository.save(u));
	}

	@Override
	public void changeMyPassword(String username, String newPassword) {
		if (newPassword == null || newPassword.isBlank()) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "newPassword requis");
		}
		Utilisateur u = repository.findByNomUtilisateur(username)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Utilisateur introuvable"));
		u.setMotDePasse(passwordEncoder.encode(newPassword));
		repository.save(u);
		if (u.getEmail() != null && !u.getEmail().isBlank()) {
			emailService.send(u.getEmail(), "Mot de passe modifie",
					"Bonjour " + u.getNomUtilisateur()
							+ ",\n\nVotre mot de passe a ete modifie avec succes.\nSi ce n'etait pas vous, contactez l'administrateur.");
		}
	}

	@Override
	public void requestPasswordReset(String email) {
		if (email == null || email.isBlank()) {
			return;
		}
		long t0 = System.currentTimeMillis();
		AtomicBoolean accountFound = new AtomicBoolean(false);
		String normalized = email.trim();
		repository.findByEmail(normalized).ifPresent(u -> {
			accountFound.set(true);
			String token = UUID.randomUUID().toString();
			u.setResetPasswordToken(token);
			u.setResetPasswordTokenExpiry(OffsetDateTime.now().plusMinutes(30));
			repository.save(u);

			String link = resetBaseUrl + "?token=" + URLEncoder.encode(token, StandardCharsets.UTF_8);
			emailService.send(u.getEmail(), "Recuperation de mot de passe",
					"Bonjour " + u.getNomUtilisateur()
							+ ",\n\nCliquez sur ce lien pour reinitialiser votre mot de passe:\n" + link
							+ "\n\nCe lien expire dans 30 minutes.");
		});
		long elapsed = System.currentTimeMillis() - t0;
		log.info("forgot-password completed in {} ms (accountFound={})", elapsed, accountFound.get());
	}

	@Override
	public void resetPassword(String token, String newPassword) {
		if (token == null || token.isBlank()) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "token requis");
		}
		if (newPassword == null || newPassword.isBlank()) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "newPassword requis");
		}
		Utilisateur u = repository.findByResetPasswordToken(token)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "token invalide"));
		if (u.getResetPasswordTokenExpiry() == null || u.getResetPasswordTokenExpiry().isBefore(OffsetDateTime.now())) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "token expire");
		}

		u.setMotDePasse(passwordEncoder.encode(newPassword));
		u.setResetPasswordToken(null);
		u.setResetPasswordTokenExpiry(null);
		repository.save(u);
	}

	private UtilisateurDTO toDTO(Utilisateur u) {
		UtilisateurDTO dto = new UtilisateurDTO();
		dto.setId(u.getId());
		dto.setNomUtilisateur(u.getNomUtilisateur());
		dto.setEmail(u.getEmail());
		dto.setRole(u.getRole() != null ? u.getRole().getNom() : null);
		dto.setActif(u.isActif());
		dto.setMatricule(u.getMatricule());
		dto.setPrenom(u.getPrenom());
		dto.setNom(u.getNom());
		dto.setDateNaissance(u.getDateNaissance());
		dto.setDepartement(u.getDepartement());
		dto.setPoste(u.getPoste());
		return dto;
	}

	private void applyProfileFields(Utilisateur u, UtilisateurDTO dto) {
		u.setPrenom(normalizeOptional(dto.getPrenom()));
		u.setNom(normalizeOptional(dto.getNom()));
		u.setDateNaissance(dto.getDateNaissance());
		u.setDepartement(normalizeOptional(dto.getDepartement()));
		u.setPoste(normalizeOptional(dto.getPoste()));
	}

	private String requireMatricule(String matricule) {
		String mat = normalizeOptional(matricule);
		if (mat == null) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Matricule requis");
		}
		if (!mat.matches("\\d{8}")) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
					"Matricule invalide : exactement 8 chiffres requis");
		}
		return mat;
	}

	private String requireEmail(String email) {
		String em = normalizeOptional(email);
		if (em == null) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Email requis");
		}
		return em;
	}

	private String normalizeOptional(String value) {
		if (value == null) {
			return null;
		}
		String trimmed = value.trim();
		return trimmed.isEmpty() ? null : trimmed;
	}

	private String parseAndNormalizeRole(String value) {
		try {
			return RoleName.fromValue(value).name();
		} catch (IllegalArgumentException ex) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
					"Role invalide. Valeurs autorisees: ADMIN, TECHNICIEN, UTILISATEUR");
		}
	}

	private void validateUniqueFields(String email, String matricule, Long currentId) {
		if (email != null && !email.isBlank()) {
			repository.findByEmail(email).ifPresent(existing -> {
				if (currentId == null || !existing.getId().equals(currentId)) {
					throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Email deja utilise");
				}
			});
		}
		String mat = normalizeOptional(matricule);
		if (mat != null) {
			repository.findByMatricule(mat).ifPresent(existing -> {
				if (currentId == null || !existing.getId().equals(currentId)) {
					throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Matricule deja utilise");
				}
			});
			repository.findByNomUtilisateur(mat).ifPresent(existing -> {
				if (currentId == null || !existing.getId().equals(currentId)) {
					throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Matricule deja utilise");
				}
			});
		}
	}

	private void validatePasswords(String motDePasse, String confirmationMotDePasse) {
		if (motDePasse == null || motDePasse.isBlank()) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Mot de passe requis");
		}
		if (motDePasse.length() < 8) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Mot de passe: 8 caracteres minimum");
		}
		if (confirmationMotDePasse == null || !motDePasse.equals(confirmationMotDePasse)) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Confirmation mot de passe invalide");
		}
	}
}