package Delice.example.Delice.service;

import Delice.example.Delice.dto.DeclarePanneRequest;
import Delice.example.Delice.dto.MaintenanceDTO;
import java.util.List;
import org.springframework.security.core.Authentication;

public interface MaintenanceService {

    MaintenanceDTO create(MaintenanceDTO dto);

    List<MaintenanceDTO> getAll();

    MaintenanceDTO getById(Long id);

    MaintenanceDTO update(Long id, MaintenanceDTO dto);

    void delete(Long id);

    List<MaintenanceDTO> getHistorique();

    List<MaintenanceDTO> getHistoriqueByEquipement(Long equipementId);

    MaintenanceDTO declarePanne(DeclarePanneRequest req, Authentication auth);

    MaintenanceDTO prendreEnCharge(Long id, Authentication auth);

    MaintenanceDTO cloturer(Long id, Authentication auth);

    List<MaintenanceDTO> getMesInterventions(String username);

    List<MaintenanceDTO> getMesSignalements(String username);

    List<MaintenanceDTO> getSignalementsEnAttente();

    List<MaintenanceDTO> getTimelineEquipement(Long equipementId);
}
