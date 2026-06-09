package Delice.example.Delice.repository;

import Delice.example.Delice.entity.Maintenance;
import Delice.example.Delice.entity.StatutMaintenance;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MaintenanceRepository extends JpaRepository<Maintenance, Long> {

	List<Maintenance> findByEquipementId(Long equipementId);

	List<Maintenance> findByArchivedFalse();

	List<Maintenance> findByTechnicienIdAndArchivedFalseOrderByIdDesc(Long technicienId);

	List<Maintenance> findByDeclarantIdAndArchivedFalseOrderByIdDesc(Long declarantId);

	List<Maintenance> findByEquipementIdOrderByIdAsc(Long equipementId);

	List<Maintenance> findByArchivedFalseAndStatutMaintenanceOrderByIdAsc(StatutMaintenance statut);
}