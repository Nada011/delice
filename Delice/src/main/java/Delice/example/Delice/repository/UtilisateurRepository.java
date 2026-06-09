package Delice.example.Delice.repository;

import Delice.example.Delice.entity.Utilisateur;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UtilisateurRepository extends JpaRepository<Utilisateur, Long> {

	@EntityGraph(attributePaths = { "role" })
	@Override
	List<Utilisateur> findAll();

	Optional<Utilisateur> findByNomUtilisateur(String nomUtilisateur);

	Optional<Utilisateur> findByEmail(String email);

	Optional<Utilisateur> findByMatricule(String matricule);

	Optional<Utilisateur> findByResetPasswordToken(String resetPasswordToken);
}