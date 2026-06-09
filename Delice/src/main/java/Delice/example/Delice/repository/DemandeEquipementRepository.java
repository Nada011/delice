package Delice.example.Delice.repository;

import Delice.example.Delice.entity.DemandeEquipement;
import Delice.example.Delice.entity.StatutDemandeEquipement;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DemandeEquipementRepository extends JpaRepository<DemandeEquipement, Long> {

    List<DemandeEquipement> findByDemandeurIdOrderByIdDesc(Long demandeurId);

    List<DemandeEquipement> findByStatutOrderByIdAsc(StatutDemandeEquipement statut);

    List<DemandeEquipement> findAllByOrderByIdDesc();

    long countByDemandeurIdAndEquipementIdAndStatut(Long demandeurId, Long equipementId,
            StatutDemandeEquipement statut);

    List<DemandeEquipement> findByEquipementId(Long equipementId);
}
