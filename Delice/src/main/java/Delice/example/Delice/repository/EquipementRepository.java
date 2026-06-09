package Delice.example.Delice.repository;

import Delice.example.Delice.entity.Equipement;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EquipementRepository extends JpaRepository<Equipement, Long> {

	Optional<Equipement> findByNom(String nom);

	Optional<Equipement> findByIdentifiant(String identifiant);

	long countByIdentifiantStartingWith(String prefix);

	long countByCategorie_Id(Long categorieId);
}