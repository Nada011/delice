package Delice.example.Delice.repository;

import Delice.example.Delice.entity.Categorie;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CategorieRepository extends JpaRepository<Categorie, Long> {

	Optional<Categorie> findByNom(String nom);
}