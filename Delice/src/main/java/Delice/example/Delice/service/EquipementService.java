package Delice.example.Delice.service;

import Delice.example.Delice.dto.EquipementDTO;
import java.util.List;

public interface EquipementService {

    List<EquipementDTO> create(EquipementDTO dto);

    List<EquipementDTO> getAll();

    EquipementDTO getById(Long id);

    EquipementDTO update(Long id, EquipementDTO dto);

    EquipementDTO updateStatut(Long id, String statut);

    void delete(Long id);

    /** Equipements actifs sans affectation active (libres pour affectation). */
    List<EquipementDTO> getDisponibles();

    /** Equipements affectes a l'utilisateur connecte (affectation active). */
    List<EquipementDTO> getMesEquipements(String nomUtilisateur);
}