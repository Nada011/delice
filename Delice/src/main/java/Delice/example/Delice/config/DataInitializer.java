package Delice.example.Delice.config;

import Delice.example.Delice.entity.Role;
import Delice.example.Delice.entity.RoleName;
import Delice.example.Delice.entity.Utilisateur;
import Delice.example.Delice.repository.RoleRepository;
import Delice.example.Delice.repository.UtilisateurRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

@Component
@Order(1)
public class DataInitializer implements CommandLineRunner {

	private final RoleRepository roleRepository;
	private final UtilisateurRepository utilisateurRepository;
	private final PasswordEncoder passwordEncoder;

	private final String adminMatricule;
	private final String adminEmail;
	private final String adminPassword;

	public DataInitializer(RoleRepository roleRepository, UtilisateurRepository utilisateurRepository,
			PasswordEncoder passwordEncoder, @Value("${app.admin.matricule:00000001}") String adminMatricule,
			@Value("${app.admin.email:admin@example.com}") String adminEmail,
			@Value("${app.admin.password:admin123}") String adminPassword) {
		this.roleRepository = roleRepository;
		this.utilisateurRepository = utilisateurRepository;
		this.passwordEncoder = passwordEncoder;
		this.adminMatricule = adminMatricule;
		this.adminEmail = adminEmail;
		this.adminPassword = adminPassword;
	}

	@Override
	public void run(String... args) {
		ensureRoleExists(RoleName.ADMIN);
		ensureRoleExists(RoleName.TECHNICIEN);
		ensureRoleExists(RoleName.UTILISATEUR);
		Role adminRole = roleRepository.findByNom(RoleName.ADMIN.name()).orElseThrow();

		Utilisateur admin = utilisateurRepository.findByMatricule(adminMatricule)
				.or(() -> utilisateurRepository.findByNomUtilisateur(adminMatricule))
				.orElseGet(Utilisateur::new);

		admin.setMatricule(adminMatricule);
		admin.setNomUtilisateur(adminMatricule);
		admin.setPrenom("Amine");
		admin.setNom("Ben Salah");
		admin.setEmail(adminEmail);
		admin.setDepartement("Direction generale");
		admin.setPoste("Administrateur");
		admin.setMotDePasse(passwordEncoder.encode(adminPassword));
		admin.setRole(adminRole);
		admin.setActif(true);
		utilisateurRepository.save(admin);
	}

	private void ensureRoleExists(RoleName roleName) {
		roleRepository.findByNom(roleName.name()).orElseGet(() -> {
			Role r = new Role();
			r.setNom(roleName.name());
			return roleRepository.save(r);
		});
	}
}

