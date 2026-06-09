package Delice.example.Delice.service;

import Delice.example.Delice.dto.UtilisateurDTO;
import java.util.List;

public interface UtilisateurService {

    UtilisateurDTO create(UtilisateurDTO dto);

    List<UtilisateurDTO> getAll();

    UtilisateurDTO getById(Long id);

    UtilisateurDTO getByMatricule(String matricule);

    UtilisateurDTO update(Long id, UtilisateurDTO dto);

    UtilisateurDTO updateByMatricule(String matricule, UtilisateurDTO dto);

    void delete(Long id);

    UtilisateurDTO archive(Long id);

    UtilisateurDTO dearchive(Long id);

    void changeMyPassword(String username, String newPassword);

    void requestPasswordReset(String email);

    void resetPassword(String token, String newPassword);
}