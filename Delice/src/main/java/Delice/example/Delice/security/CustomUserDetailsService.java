package Delice.example.Delice.security;

import Delice.example.Delice.entity.Utilisateur;
import Delice.example.Delice.repository.UtilisateurRepository;
import java.util.List;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class CustomUserDetailsService implements UserDetailsService {

	private final UtilisateurRepository utilisateurRepository;

	public CustomUserDetailsService(UtilisateurRepository utilisateurRepository) {
		this.utilisateurRepository = utilisateurRepository;
	}

	@Override
	public UserDetails loadUserByUsername(String usernameOrEmail) throws UsernameNotFoundException {
		Utilisateur u = utilisateurRepository.findByMatricule(usernameOrEmail)
				.or(() -> utilisateurRepository.findByNomUtilisateur(usernameOrEmail))
				.or(() -> utilisateurRepository.findByEmail(usernameOrEmail))
				.orElseThrow(() -> new UsernameNotFoundException("Utilisateur introuvable"));

		if (!u.isActif()) {
			// During authentication this should behave like a normal auth failure (not a controller 403).
			throw new UsernameNotFoundException("Utilisateur archivé");
		}

		String roleName = (u.getRole() != null && u.getRole().getNom() != null) ? u.getRole().getNom() : "UTILISATEUR";
		if ("USER".equalsIgnoreCase(roleName)) {
			roleName = "UTILISATEUR";
		}
		GrantedAuthority authority = new SimpleGrantedAuthority("ROLE_" + roleName);

		String principal = u.getMatricule() != null && !u.getMatricule().isBlank()
				? u.getMatricule()
				: u.getNomUtilisateur();
		return User.withUsername(principal)
				.password(u.getMotDePasse())
				.authorities(List.of(authority))
				.build();
	}
}

