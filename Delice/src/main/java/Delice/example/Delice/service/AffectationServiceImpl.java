package Delice.example.Delice.service;

import Delice.example.Delice.dto.AffectationDTO;
import Delice.example.Delice.dto.EquipementDTO;
import Delice.example.Delice.entity.Affectation;
import Delice.example.Delice.entity.Equipement;
import Delice.example.Delice.entity.StatutAffectation;
import Delice.example.Delice.entity.StatutEquipement;
import Delice.example.Delice.entity.Utilisateur;
import Delice.example.Delice.repository.AffectationRepository;
import Delice.example.Delice.repository.EquipementRepository;
import Delice.example.Delice.repository.UtilisateurRepository;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AffectationServiceImpl implements AffectationService {

    private final AffectationRepository repository;
    private final UtilisateurRepository utilisateurRepository;
    private final EquipementRepository equipementRepository;
    public AffectationServiceImpl(AffectationRepository repository,
                                  UtilisateurRepository utilisateurRepository,
                                  EquipementRepository equipementRepository) {
        this.repository = repository;
        this.utilisateurRepository = utilisateurRepository;
        this.equipementRepository = equipementRepository;
    }

    @Override
    public AffectationDTO create(AffectationDTO dto) {
        validateSingleActiveAffectation(dto.getEquipementId());
        validateDates(dto);
        validateUtilisateurActif(dto.getUtilisateurId());

        Affectation a = new Affectation();

        a.setUtilisateur(utilisateurRepository.findById(dto.getUtilisateurId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Utilisateur introuvable")));

        a.setEquipement(equipementRepository.findById(dto.getEquipementId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Equipement introuvable")));

        a.setDateDebut(dto.getDateDebut());
        a.setDateFin(dto.getDateFin());
        a.setStatut(StatutAffectation.EN_COURS);

        return toDTO(repository.save(a));
    }

    @Override
    public List<AffectationDTO> getAll() {
        return repository.findAll().stream()
                .filter(a -> !a.isArchived())
                .filter(this::isAffectationActiveNow)
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    @Override
    public AffectationDTO getById(Long id) {
        Affectation a = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Affectation introuvable"));
        if (a.isArchived()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Affectation introuvable");
        }
        return toDTO(a);
    }

    @Override
    public AffectationDTO update(Long id, AffectationDTO dto) {

        Affectation existing = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Affectation introuvable"));
        if (existing.isArchived()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Affectation introuvable");
        }
        validateSingleActiveAffectation(dto.getEquipementId(), id);
        validateDates(dto);
        validateUtilisateurActif(dto.getUtilisateurId());

        // Keep traceability: archive old affectation and create a new line.
        LocalDate today = LocalDate.now();
        if (existing.getDateFin() == null || existing.getDateFin().isAfter(today)) {
            existing.setDateFin(today);
        }
        existing.setStatut(StatutAffectation.TERMINEE);
        existing.setArchived(true);
        existing.setArchivedAt(OffsetDateTime.now());
        repository.save(existing);

        Affectation replacement = new Affectation();
        replacement.setUtilisateur(utilisateurRepository.findById(dto.getUtilisateurId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Utilisateur introuvable")));
        replacement.setEquipement(equipementRepository.findById(dto.getEquipementId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Equipement introuvable")));
        replacement.setDateDebut(dto.getDateDebut());
        replacement.setDateFin(dto.getDateFin());
        replacement.setArchived(false);
        replacement.setStatut(StatutAffectation.EN_COURS);

        return toDTO(repository.save(replacement));
    }

    @Override
    public void delete(Long id) {
        Affectation a = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Affectation introuvable"));
        LocalDate today = LocalDate.now();
        if (a.getDateFin() == null || a.getDateFin().isAfter(today)) {
            a.setDateFin(today);
        }
        a.setStatut(StatutAffectation.TERMINEE);
        a.setArchived(true);
        a.setArchivedAt(OffsetDateTime.now());
        repository.save(a);
    }

    @Override
    public List<AffectationDTO> getHistorique() {
        LocalDate today = LocalDate.now();
        return repository.findAll().stream()
                .filter(a -> a.getDateFin() != null && !a.getDateFin().isAfter(today))
                .sorted(Comparator.comparing(Affectation::getId, Comparator.nullsLast(Comparator.naturalOrder()))
                        .reversed())
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public void terminerAffectationsOuvertesPourUtilisateur(Long utilisateurId) {
        if (utilisateurId == null) {
            return;
        }
        LocalDate closureDate = LocalDate.now();
        for (Affectation a : repository.findByUtilisateurIdAndArchivedFalse(utilisateurId)) {
            if (a.isArchived()) {
                continue;
            }
            if (a.getDateFin() == null || a.getDateFin().isAfter(closureDate)) {
                a.setDateFin(closureDate);
            }
            a.setStatut(StatutAffectation.TERMINEE);
            a.setArchived(true);
            a.setArchivedAt(OffsetDateTime.now());
            repository.save(a);
        }
    }

    @Override
    public List<AffectationDTO> getByUtilisateur(Long utilisateurId) {
        return repository.findByUtilisateurIdAndArchivedFalse(utilisateurId).stream()
                .filter(this::isAffectationActiveNow)
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    @Override
    public List<AffectationDTO> getHistoriqueByUtilisateur(Long utilisateurId) {
        LocalDate today = LocalDate.now();
        return repository.findByUtilisateurId(utilisateurId).stream()
                .filter(a -> a.getDateFin() != null && !a.getDateFin().isAfter(today))
                .sorted(Comparator.comparing(Affectation::getId, Comparator.nullsLast(Comparator.naturalOrder()))
                        .reversed())
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    @Override
    public List<EquipementDTO> getEquipementsAffectes(Long utilisateurId) {
        return repository.findByUtilisateurIdAndArchivedFalse(utilisateurId).stream()
                .filter(this::isAffectationActiveNow)
                .map(Affectation::getEquipement)
                .map(this::toEquipementDTO)
                .collect(Collectors.toList());
    }

    private AffectationDTO toDTO(Affectation a) {
        AffectationDTO dto = new AffectationDTO();
        dto.setId(a.getId());
        dto.setUtilisateurId(a.getUtilisateur().getId());
        dto.setEquipementId(a.getEquipement().getId());
        dto.setDateDebut(a.getDateDebut());
        dto.setDateFin(a.getDateFin());
        dto.setArchived(a.isArchived());
        dto.setStatut(resolveDisplayStatut(a).name());
        return dto;
    }

    private StatutAffectation resolveDisplayStatut(Affectation a) {
        if (a.getStatut() != null) {
            return a.getStatut();
        }
        if (a.isArchived()) {
            return StatutAffectation.TERMINEE;
        }
        LocalDate today = LocalDate.now();
        if (a.getDateFin() != null && !a.getDateFin().isAfter(today)) {
            return StatutAffectation.TERMINEE;
        }
        return StatutAffectation.EN_COURS;
    }

    private boolean isAffectationActiveNow(Affectation a) {
        if (a.isArchived()) {
            return false;
        }
        LocalDate today = LocalDate.now();
        if (a.getDateDebut() != null && a.getDateDebut().isAfter(today)) {
            return false;
        }
        // En cours : pas de date de fin, ou date de fin strictement dans le futur (apres aujourd'hui).
        if (a.getDateFin() != null && !a.getDateFin().isAfter(today)) {
            return false;
        }
        return resolveDisplayStatut(a) == StatutAffectation.EN_COURS;
    }

    private void validateUtilisateurActif(Long utilisateurId) {
        if (utilisateurId == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Utilisateur requis");
        }
        Utilisateur u = utilisateurRepository.findById(utilisateurId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Utilisateur introuvable"));
        if (!u.isActif()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Utilisateur archive : seuls les comptes actifs peuvent recevoir une affectation.");
        }
    }

    private EquipementDTO toEquipementDTO(Equipement e) {
        EquipementDTO dto = new EquipementDTO();
        dto.setId(e.getId());
        dto.setNom(e.getNom());
        dto.setDescription(e.getDescription());
        dto.setStatut(e.getStatut() != null ? e.getStatut().name() : null);
        dto.setDateAjout(e.getDateAjout());
        if (e.getCategorie() != null) {
            dto.setCategorieId(e.getCategorie().getId());
        }
        if (e.getIdentifiant() != null) {
            dto.setIdentifiant(e.getIdentifiant());
        }
        return dto;
    }

    private void validateDates(AffectationDTO dto) {
        if (dto.getDateDebut() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Date debut requise");
        }
        if (dto.getDateFin() != null && dto.getDateFin().isBefore(dto.getDateDebut())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Date fin invalide");
        }
    }

    private void validateSingleActiveAffectation(Long equipementId) {
        validateStockForAffectation(equipementId, null);
    }

    private void validateSingleActiveAffectation(Long equipementId, Long ignoreAffectationId) {
        validateStockForAffectation(equipementId, ignoreAffectationId);
    }

    private void validateStockForAffectation(Long equipementId, Long ignoreAffectationId) {
        if (equipementId == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Equipement requis");
        }
        Equipement equipement = equipementRepository.findById(equipementId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Equipement introuvable"));

        if (equipement.getStatut() != null && equipement.getStatut() != StatutEquipement.ACTIF) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Equipement non disponible (statut : " + equipement.getStatut() + ")");
        }

        long activeCount = repository.countActiveAffectationByEquipement(equipementId, java.time.LocalDate.now());
        if (ignoreAffectationId != null) {
            Affectation existing = repository.findById(ignoreAffectationId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Affectation introuvable"));
            boolean sameEquipement = existing.getEquipement() != null
                    && equipementId.equals(existing.getEquipement().getId())
                    && !existing.isArchived()
                    && isAffectationActiveNow(existing);
            if (sameEquipement && activeCount > 0) {
                activeCount--;
            }
        }

        if (activeCount > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Cette unite est deja affectee a un utilisateur.");
        }
    }
}