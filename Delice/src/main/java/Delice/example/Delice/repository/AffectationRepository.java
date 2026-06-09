package Delice.example.Delice.repository;

import Delice.example.Delice.entity.Affectation;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AffectationRepository extends JpaRepository<Affectation, Long> {

	@Override
	@EntityGraph(attributePaths = { "utilisateur", "equipement", "equipement.categorie" })
	List<Affectation> findAll();

	@Override
	@EntityGraph(attributePaths = { "utilisateur", "equipement", "equipement.categorie" })
	java.util.Optional<Affectation> findById(Long id);

	@EntityGraph(attributePaths = { "utilisateur", "equipement", "equipement.categorie" })
	List<Affectation> findByUtilisateurId(Long utilisateurId);

	@EntityGraph(attributePaths = { "utilisateur", "equipement", "equipement.categorie" })
	List<Affectation> findByUtilisateurIdAndArchivedFalse(Long utilisateurId);

	@EntityGraph(attributePaths = { "utilisateur", "equipement" })
	List<Affectation> findByEquipementId(Long equipementId);

	@EntityGraph(attributePaths = { "utilisateur", "equipement" })
	List<Affectation> findByEquipementIdAndArchivedFalse(Long equipementId);

	@Query("SELECT DISTINCT a.equipement.id FROM Affectation a WHERE a.archived = false "
			+ "AND a.dateDebut <= :today AND (a.dateFin IS NULL OR a.dateFin >= :today)")
	List<Long> findEquipementIdsWithActiveAffectation(@Param("today") LocalDate today);

	@Query("SELECT COUNT(a) FROM Affectation a WHERE a.archived = false AND a.utilisateur.id = :userId "
			+ "AND a.equipement.id = :equipementId AND a.dateDebut <= :today "
			+ "AND (a.dateFin IS NULL OR a.dateFin >= :today)")
	long countActiveAffectation(@Param("userId") Long userId, @Param("equipementId") Long equipementId,
			@Param("today") LocalDate today);

	@Query("SELECT COUNT(a) FROM Affectation a WHERE a.archived = false AND a.equipement.id = :equipementId "
			+ "AND a.dateDebut <= :today AND (a.dateFin IS NULL OR a.dateFin >= :today)")
	long countActiveAffectationByEquipement(@Param("equipementId") Long equipementId, @Param("today") LocalDate today);
}