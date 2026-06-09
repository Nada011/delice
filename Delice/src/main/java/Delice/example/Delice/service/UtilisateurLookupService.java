package Delice.example.Delice.service;

import Delice.example.Delice.entity.Utilisateur;
import Delice.example.Delice.repository.UtilisateurRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class UtilisateurLookupService {

    private final UtilisateurRepository repository;

    public UtilisateurLookupService(UtilisateurRepository repository) {
        this.repository = repository;
    }

    /** Connexion JWT / Security : matricule (prioritaire), nom interne ou email. */
    public Utilisateur resolveByLogin(String loginKey) {
        if (loginKey == null || loginKey.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Identifiant requis");
        }
        String key = loginKey.trim();
        return repository.findByMatricule(key)
                .or(() -> repository.findByNomUtilisateur(key))
                .or(() -> repository.findByEmail(key))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Utilisateur introuvable"));
    }
}
