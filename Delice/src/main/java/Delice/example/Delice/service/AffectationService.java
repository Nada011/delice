package Delice.example.Delice.service;

import Delice.example.Delice.dto.AffectationDTO;
import Delice.example.Delice.dto.EquipementDTO;
import java.util.List;

public interface AffectationService {

    AffectationDTO create(AffectationDTO dto);

    List<AffectationDTO> getAll();

    AffectationDTO getById(Long id);

    AffectationDTO update(Long id, AffectationDTO dto);

    void delete(Long id);

    List<AffectationDTO> getHistorique();

    List<AffectationDTO> getByUtilisateur(Long utilisateurId);

    List<AffectationDTO> getHistoriqueByUtilisateur(Long utilisateurId);

    List<EquipementDTO> getEquipementsAffectes(Long utilisateurId);

    /** Cloture toutes les affectations non archivees d'un utilisateur (ex. archivage du compte). */
    void terminerAffectationsOuvertesPourUtilisateur(Long utilisateurId);
}