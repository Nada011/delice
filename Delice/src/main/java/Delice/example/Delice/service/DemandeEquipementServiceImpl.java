package Delice.example.Delice.service;

import Delice.example.Delice.dto.AffectationDTO;
import Delice.example.Delice.dto.CreateDemandeEquipementRequest;
import Delice.example.Delice.dto.DemandeEquipementDTO;
import Delice.example.Delice.dto.TraiterDemandeRequest;
import Delice.example.Delice.entity.DemandeEquipement;
import Delice.example.Delice.entity.Equipement;
import Delice.example.Delice.entity.StatutDemandeEquipement;
import Delice.example.Delice.entity.StatutEquipement;
import Delice.example.Delice.entity.Utilisateur;
import Delice.example.Delice.repository.DemandeEquipementRepository;
import Delice.example.Delice.repository.EquipementRepository;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class DemandeEquipementServiceImpl implements DemandeEquipementService {

    private static final DateTimeFormatter ISO = DateTimeFormatter.ISO_LOCAL_DATE_TIME;

    private final DemandeEquipementRepository repository;
    private final UtilisateurLookupService utilisateurLookup;
    private final EquipementRepository equipementRepository;
    private final AffectationService affectationService;
    private final EquipementService equipementService;

    public DemandeEquipementServiceImpl(DemandeEquipementRepository repository,
            UtilisateurLookupService utilisateurLookup,
            EquipementRepository equipementRepository,
            AffectationService affectationService,
            EquipementService equipementService) {
        this.repository = repository;
        this.utilisateurLookup = utilisateurLookup;
        this.equipementRepository = equipementRepository;
        this.affectationService = affectationService;
        this.equipementService = equipementService;
    }

    @Override
    public DemandeEquipementDTO creer(CreateDemandeEquipementRequest req, Authentication auth) {
        if (req.getEquipementId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "equipementId requis");
        }
        Utilisateur demandeur = utilisateurLookup.resolveByLogin(auth.getName());
        if (!demandeur.isActif()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Compte archive");
        }

        Equipement equipement = equipementRepository.findById(req.getEquipementId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Equipement introuvable"));

        verifierEquipementDisponible(equipement.getId());

        long pending = repository.countByDemandeurIdAndEquipementIdAndStatut(
                demandeur.getId(), equipement.getId(), StatutDemandeEquipement.EN_ATTENTE);
        if (pending > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Une demande est deja en attente pour cet equipement");
        }

        DemandeEquipement d = new DemandeEquipement();
        d.setDemandeur(demandeur);
        d.setEquipement(equipement);
        d.setMessage(normalizeMessage(req.getMessage()));
        d.setStatut(StatutDemandeEquipement.EN_ATTENTE);
        d.setDateDemande(LocalDateTime.now());

        return toDTO(repository.save(d));
    }

    @Override
    public List<DemandeEquipementDTO> mesDemandes(Authentication auth) {
        Utilisateur u = utilisateurLookup.resolveByLogin(auth.getName());
        return repository.findByDemandeurIdOrderByIdDesc(u.getId()).stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    @Override
    public List<DemandeEquipementDTO> enAttente() {
        return repository.findByStatutOrderByIdAsc(StatutDemandeEquipement.EN_ATTENTE).stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    @Override
    public List<DemandeEquipementDTO> toutes() {
        return repository.findAllByOrderByIdDesc().stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public DemandeEquipementDTO approuver(Long id, TraiterDemandeRequest req, Authentication auth) {
        DemandeEquipement d = loadEnAttente(id);
        Utilisateur admin = utilisateurLookup.resolveByLogin(auth.getName());

        verifierEquipementDisponible(d.getEquipement().getId());

        AffectationDTO affectation = new AffectationDTO();
        affectation.setUtilisateurId(d.getDemandeur().getId());
        affectation.setEquipementId(d.getEquipement().getId());
        affectation.setDateDebut(LocalDate.now());
        affectationService.create(affectation);

        d.setStatut(StatutDemandeEquipement.APPROUVEE);
        d.setDateTraitement(LocalDateTime.now());
        d.setTraitePar(admin);
        d.setCommentaireAdmin(normalizeMessage(req != null ? req.getCommentaireAdmin() : null));

        return toDTO(repository.save(d));
    }

    @Override
    @Transactional
    public DemandeEquipementDTO refuser(Long id, TraiterDemandeRequest req, Authentication auth) {
        DemandeEquipement d = loadEnAttente(id);
        Utilisateur admin = utilisateurLookup.resolveByLogin(auth.getName());

        d.setStatut(StatutDemandeEquipement.REFUSEE);
        d.setDateTraitement(LocalDateTime.now());
        d.setTraitePar(admin);
        d.setCommentaireAdmin(normalizeMessage(req != null ? req.getCommentaireAdmin() : null));

        return toDTO(repository.save(d));
    }

    private DemandeEquipement loadEnAttente(Long id) {
        DemandeEquipement d = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Demande introuvable"));
        if (d.getStatut() != StatutDemandeEquipement.EN_ATTENTE) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Demande deja traitee");
        }
        return d;
    }

    private void verifierEquipementDisponible(Long equipementId) {
        boolean disponible = equipementService.getDisponibles().stream()
                .anyMatch(e -> equipementId.equals(e.getId()));
        if (!disponible) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Equipement non disponible (affecte, en maintenance ou hors service)");
        }
    }

    private String normalizeMessage(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private DemandeEquipementDTO toDTO(DemandeEquipement d) {
        DemandeEquipementDTO dto = new DemandeEquipementDTO();
        dto.setId(d.getId());
        Utilisateur demandeur = d.getDemandeur();
        if (demandeur != null) {
            dto.setDemandeurId(demandeur.getId());
            dto.setDemandeurMatricule(demandeur.getMatricule());
            dto.setDemandeurNom(formatNom(demandeur));
        }
        Equipement e = d.getEquipement();
        if (e != null) {
            dto.setEquipementId(e.getId());
            dto.setEquipementNom(e.getNom());
        }
        dto.setMessage(d.getMessage());
        dto.setStatut(d.getStatut() != null ? d.getStatut().name() : null);
        dto.setDateDemande(d.getDateDemande() != null ? d.getDateDemande().format(ISO) : null);
        dto.setDateTraitement(d.getDateTraitement() != null ? d.getDateTraitement().format(ISO) : null);
        if (d.getTraitePar() != null) {
            dto.setTraiteParId(d.getTraitePar().getId());
            dto.setTraiteParMatricule(d.getTraitePar().getMatricule());
        }
        dto.setCommentaireAdmin(d.getCommentaireAdmin());
        return dto;
    }

    private String formatNom(Utilisateur u) {
        String prenom = u.getPrenom() != null ? u.getPrenom().trim() : "";
        String nom = u.getNom() != null ? u.getNom().trim() : "";
        String full = (prenom + " " + nom).trim();
        if (!full.isEmpty()) {
            return full;
        }
        return u.getMatricule() != null ? u.getMatricule() : "";
    }
}
