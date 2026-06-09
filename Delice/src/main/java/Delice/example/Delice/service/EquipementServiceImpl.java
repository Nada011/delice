package Delice.example.Delice.service;

import Delice.example.Delice.dto.EquipementDTO;
import Delice.example.Delice.entity.Affectation;
import Delice.example.Delice.entity.Categorie;
import Delice.example.Delice.entity.Equipement;
import Delice.example.Delice.entity.StatutEquipement;
import Delice.example.Delice.entity.Utilisateur;
import Delice.example.Delice.repository.AffectationRepository;
import Delice.example.Delice.repository.CategorieRepository;
import Delice.example.Delice.repository.DemandeEquipementRepository;
import Delice.example.Delice.repository.EquipementRepository;
import Delice.example.Delice.repository.MaintenanceRepository;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class EquipementServiceImpl implements EquipementService {

    private final EquipementRepository repository;
    private final CategorieRepository categorieRepository;
    private final AffectationRepository affectationRepository;
    private final MaintenanceRepository maintenanceRepository;
    private final DemandeEquipementRepository demandeEquipementRepository;
    private final UtilisateurLookupService utilisateurLookup;
    private final EquipementIdentifiantService identifiantService;

    public EquipementServiceImpl(EquipementRepository repository,
                                 CategorieRepository categorieRepository,
                                 AffectationRepository affectationRepository,
                                 MaintenanceRepository maintenanceRepository,
                                 DemandeEquipementRepository demandeEquipementRepository,
                                 UtilisateurLookupService utilisateurLookup,
                                 EquipementIdentifiantService identifiantService) {
        this.repository = repository;
        this.categorieRepository = categorieRepository;
        this.affectationRepository = affectationRepository;
        this.maintenanceRepository = maintenanceRepository;
        this.demandeEquipementRepository = demandeEquipementRepository;
        this.utilisateurLookup = utilisateurLookup;
        this.identifiantService = identifiantService;
    }

    @Override
    @Transactional
    public List<EquipementDTO> create(EquipementDTO dto) {
        int qte = normalizeQuantite(dto.getQuantite());
        if (qte > 500) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Quantite maximale : 500 unites par lot");
        }

        List<EquipementDTO> created = new ArrayList<>();
        String prefix = identifiantService.buildPrefix(dto.getNom());
        long startIndex = repository.countByIdentifiantStartingWith(prefix + "-") + 1;

        for (int i = 0; i < qte; i++) {
            Equipement e = new Equipement();
            e.setNom(dto.getNom());
            e.setDescription(dto.getDescription());
            e.setStatut(parseStatut(dto.getStatut()));
            e.setDateAjout(dto.getDateAjout() != null ? dto.getDateAjout() : LocalDate.now());
            e.setCategorie(resolveCategorie(dto.getCategorieId()));

            if (qte == 1 && dto.getIdentifiant() != null && !dto.getIdentifiant().isBlank()) {
                String idf = dto.getIdentifiant().trim().toUpperCase();
                if (repository.findByIdentifiant(idf).isPresent()) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                            "Identifiant deja utilise : " + idf);
                }
                e.setIdentifiant(idf);
            } else {
                e.setIdentifiant(identifiantService.identifiantForIndex(dto.getNom(), (int) (startIndex + i)));
            }

            created.add(toDTO(repository.save(e)));
        }
        return created;
    }

    @Override
    public List<EquipementDTO> getAll() {
        return repository.findAll().stream().map(this::toDTO).collect(Collectors.toList());
    }

    @Override
    public EquipementDTO getById(Long id) {
        Equipement e = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Équipement introuvable"));
        return toDTO(e);
    }

    @Override
    public EquipementDTO update(Long id, EquipementDTO dto) {
        Equipement e = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Équipement introuvable"));

        e.setNom(dto.getNom());
        e.setDescription(dto.getDescription());
        e.setStatut(parseStatut(dto.getStatut()));
        if (dto.getCategorieId() != null) {
            e.setCategorie(resolveCategorie(dto.getCategorieId()));
        }

        return toDTO(repository.save(e));
    }

    @Override
    @Transactional
    public void delete(Long id) {
        Equipement e = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Equipement introuvable"));

        demandeEquipementRepository.deleteAll(demandeEquipementRepository.findByEquipementId(id));
        affectationRepository.deleteAll(affectationRepository.findByEquipementId(id));
        maintenanceRepository.deleteAll(maintenanceRepository.findByEquipementId(id));
        repository.delete(e);
    }

    @Override
    public List<EquipementDTO> getDisponibles() {
        LocalDate today = LocalDate.now();
        Set<Long> occupes = new HashSet<>(affectationRepository.findEquipementIdsWithActiveAffectation(today));
        return repository.findAll().stream()
                .filter(e -> e.getStatut() == StatutEquipement.ACTIF)
                .filter(e -> !occupes.contains(e.getId()))
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    @Override
    public List<EquipementDTO> getMesEquipements(String loginKey) {
        Utilisateur u = utilisateurLookup.resolveByLogin(loginKey);
        LocalDate today = LocalDate.now();
        return affectationRepository.findByUtilisateurIdAndArchivedFalse(u.getId()).stream()
                .filter(a -> peutVoirAffectation(a, today))
                .map(Affectation::getEquipement)
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    private boolean peutVoirAffectation(Affectation a, LocalDate today) {
        if (a.getDateDebut() == null || a.getDateDebut().isAfter(today)) {
            return false;
        }
        return a.getDateFin() == null || !a.getDateFin().isBefore(today);
    }

    @Override
    public EquipementDTO updateStatut(Long id, String statut) {
        Equipement e = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Équipement introuvable"));
        e.setStatut(parseStatut(statut));
        return toDTO(repository.save(e));
    }

    private EquipementDTO toDTO(Equipement e) {
        EquipementDTO dto = new EquipementDTO();
        dto.setId(e.getId());
        dto.setIdentifiant(resolveIdentifiant(e));
        dto.setNom(e.getNom());
        dto.setDescription(e.getDescription());
        dto.setStatut(e.getStatut() != null ? e.getStatut().name() : null);
        dto.setDateAjout(e.getDateAjout());
        if (e.getCategorie() != null) {
            dto.setCategorieId(e.getCategorie().getId());
        }
        enrichAffectation(dto, e.getId());
        return dto;
    }

    private void enrichAffectation(EquipementDTO dto, Long equipementId) {
        if (equipementId == null) {
            return;
        }
        LocalDate today = LocalDate.now();
        List<Affectation> actives = affectationRepository.findByEquipementIdAndArchivedFalse(equipementId).stream()
                .filter(a -> isAffectationActive(a, today))
                .toList();
        if (actives.isEmpty()) {
            return;
        }
        Affectation a = actives.get(0);
        Utilisateur u = a.getUtilisateur();
        if (u == null) {
            return;
        }
        dto.setUtilisateurAffecteId(u.getId());
        dto.setUtilisateurAffecteMatricule(u.getMatricule());
        String prenom = u.getPrenom() != null ? u.getPrenom().trim() : "";
        String nom = u.getNom() != null ? u.getNom().trim() : "";
        String full = (prenom + " " + nom).trim();
        dto.setUtilisateurAffecteNom(full.isEmpty() ? u.getMatricule() : full);
    }

    private boolean isAffectationActive(Affectation a, LocalDate today) {
        if (a.isArchived()) {
            return false;
        }
        if (a.getDateDebut() != null && a.getDateDebut().isAfter(today)) {
            return false;
        }
        return a.getDateFin() == null || !a.getDateFin().isBefore(today);
    }

    private String resolveIdentifiant(Equipement e) {
        if (e.getIdentifiant() != null && !e.getIdentifiant().isBlank()) {
            return e.getIdentifiant();
        }
        return identifiantService.fallbackFromId(e.getId());
    }

    private Categorie resolveCategorie(Long categorieId) {
        if (categorieId == null) {
            return null;
        }
        return categorieRepository.findById(categorieId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Catégorie introuvable pour id=" + categorieId));
    }

    private StatutEquipement parseStatut(String statut) {
        if (statut == null || statut.isBlank()) {
            return StatutEquipement.ACTIF;
        }
        try {
            return StatutEquipement.valueOf(statut);
        } catch (IllegalArgumentException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "statut invalide : utiliser ACTIF, EN_MAINTENANCE ou HORS_SERVICE");
        }
    }

    private int normalizeQuantite(Integer quantite) {
        if (quantite == null || quantite < 1) {
            return 1;
        }
        return quantite;
    }
}
