package Delice.example.Delice.service;

import Delice.example.Delice.dto.CreateDemandeEquipementRequest;
import Delice.example.Delice.dto.DemandeEquipementDTO;
import Delice.example.Delice.dto.TraiterDemandeRequest;
import java.util.List;
import org.springframework.security.core.Authentication;

public interface DemandeEquipementService {

    DemandeEquipementDTO creer(CreateDemandeEquipementRequest req, Authentication auth);

    List<DemandeEquipementDTO> mesDemandes(Authentication auth);

    List<DemandeEquipementDTO> enAttente();

    List<DemandeEquipementDTO> toutes();

    DemandeEquipementDTO approuver(Long id, TraiterDemandeRequest req, Authentication auth);

    DemandeEquipementDTO refuser(Long id, TraiterDemandeRequest req, Authentication auth);
}
