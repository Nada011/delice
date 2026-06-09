package Delice.example.Delice.service;

import Delice.example.Delice.dto.DeclarePanneRequest;
import Delice.example.Delice.dto.MaintenanceDTO;
import Delice.example.Delice.entity.Equipement;
import Delice.example.Delice.entity.Maintenance;
import Delice.example.Delice.entity.StatutEquipement;
import Delice.example.Delice.entity.StatutMaintenance;
import Delice.example.Delice.entity.Utilisateur;
import Delice.example.Delice.repository.AffectationRepository;
import Delice.example.Delice.repository.EquipementRepository;
import Delice.example.Delice.repository.MaintenanceRepository;
import Delice.example.Delice.repository.UtilisateurRepository;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class MaintenanceServiceImpl implements MaintenanceService {

    private final MaintenanceRepository repository;
    private final EquipementRepository equipementRepository;
    private final UtilisateurRepository utilisateurRepository;
    private final UtilisateurLookupService utilisateurLookup;
    private final AffectationRepository affectationRepository;

    public MaintenanceServiceImpl(MaintenanceRepository repository,
                                  EquipementRepository equipementRepository,
                                  UtilisateurRepository utilisateurRepository,
                                  UtilisateurLookupService utilisateurLookup,
                                  AffectationRepository affectationRepository) {
        this.repository = repository;
        this.equipementRepository = equipementRepository;
        this.utilisateurRepository = utilisateurRepository;
        this.utilisateurLookup = utilisateurLookup;
        this.affectationRepository = affectationRepository;
    }

    @Override
    public MaintenanceDTO create(MaintenanceDTO dto) {
        Maintenance m = new Maintenance();
        Equipement e = equipementRepository.findById(dto.getEquipementId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Equipement introuvable"));
        m.setEquipement(e);

        if (dto.getTechnicienId() != null) {
            m.setTechnicien(utilisateurRepository.findById(dto.getTechnicienId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Technicien introuvable")));
        } else {
            m.setTechnicien(null);
        }
        if (dto.getDeclarantId() != null) {
            m.setDeclarant(utilisateurRepository.findById(dto.getDeclarantId()).orElse(null));
        }

        m.setDescription(dto.getDescription());
        m.setType(dto.getType());
        m.setDateMaintenance(dto.getDateMaintenance());

        if (dto.getStatutMaintenance() != null) {
            try {
                m.setStatutMaintenance(StatutMaintenance.valueOf(dto.getStatutMaintenance()));
            } catch (IllegalArgumentException ex) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "statutMaintenance invalide");
            }
        } else {
            m.setStatutMaintenance(m.getTechnicien() != null ? StatutMaintenance.EN_COURS : StatutMaintenance.SIGNALEE);
        }

        if (dto.getStatutEquipement() != null) {
            try {
                StatutEquipement statut = StatutEquipement.valueOf(dto.getStatutEquipement());
                m.setStatutEquipement(statut);
                e.setStatut(statut);
                equipementRepository.save(e);
            } catch (IllegalArgumentException ex) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "statutEquipement invalide : utiliser ACTIF, EN_MAINTENANCE ou HORS_SERVICE");
            }
        }

        return toDTO(repository.save(m));
    }

    @Override
    public List<MaintenanceDTO> getAll() {
        return repository.findByArchivedFalse().stream().map(this::toDTO).collect(Collectors.toList());
    }

    @Override
    public MaintenanceDTO getById(Long id) {
        Maintenance m = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Maintenance introuvable"));
        if (m.isArchived()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Maintenance introuvable");
        }
        return toDTO(m);
    }

    @Override
    public MaintenanceDTO update(Long id, MaintenanceDTO dto) {
        Maintenance m = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Maintenance introuvable"));
        if (m.isArchived()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Maintenance introuvable");
        }

        m.setDescription(dto.getDescription());
        m.setType(dto.getType());
        m.setDateMaintenance(dto.getDateMaintenance());

        if (dto.getTechnicienId() != null) {
            m.setTechnicien(utilisateurRepository.findById(dto.getTechnicienId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Technicien introuvable")));
        }

        if (dto.getStatutMaintenance() != null) {
            try {
                m.setStatutMaintenance(StatutMaintenance.valueOf(dto.getStatutMaintenance()));
            } catch (IllegalArgumentException ex) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "statutMaintenance invalide");
            }
        }

        if (dto.getStatutEquipement() != null) {
            try {
                StatutEquipement statut = StatutEquipement.valueOf(dto.getStatutEquipement());
                m.setStatutEquipement(statut);
                Equipement e = m.getEquipement();
                e.setStatut(statut);
                equipementRepository.save(e);
            } catch (IllegalArgumentException ex) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "statutEquipement invalide : utiliser ACTIF, EN_MAINTENANCE ou HORS_SERVICE");
            }
        }

        return toDTO(repository.save(m));
    }

    @Override
    public void delete(Long id) {
        Maintenance m = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Maintenance introuvable"));
        m.setArchived(true);
        m.setArchivedAt(OffsetDateTime.now());
        repository.save(m);
    }

    @Override
    public List<MaintenanceDTO> getHistorique() {
        return repository.findAll().stream().map(this::toDTO).collect(Collectors.toList());
    }

    @Override
    public List<MaintenanceDTO> getHistoriqueByEquipement(Long equipementId) {
        return repository.findByEquipementIdOrderByIdAsc(equipementId).stream().map(this::toDTO).collect(Collectors.toList());
    }

    @Override
    public MaintenanceDTO declarePanne(DeclarePanneRequest req, Authentication auth) {
        if (req.getEquipementId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "equipementId requis");
        }
        String type = normalizeOptional(req.getType());
        if (type == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "type de panne requis");
        }
        Utilisateur declarant = utilisateurLookup.resolveByLogin(auth.getName());
        Equipement e = equipementRepository.findById(req.getEquipementId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Equipement introuvable"));

        verifierPeutDeclarer(declarant, e, auth);

        Maintenance m = new Maintenance();
        m.setEquipement(e);
        m.setDeclarant(declarant);
        m.setTechnicien(null);
        m.setDescription(req.getDescription() != null ? req.getDescription() : "Panne signalee");
        m.setType(type);
        m.setDateMaintenance(LocalDate.now());
        m.setStatutMaintenance(StatutMaintenance.SIGNALEE);
        m.setStatutEquipement(StatutEquipement.EN_MAINTENANCE);
        e.setStatut(StatutEquipement.EN_MAINTENANCE);
        equipementRepository.save(e);

        return toDTO(repository.save(m));
    }

    @Override
    public MaintenanceDTO prendreEnCharge(Long id, Authentication auth) {
        if (!aRole(auth, "ROLE_TECHNICIEN") && !aRole(auth, "ROLE_ADMIN")) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Reserve aux techniciens");
        }
        Maintenance m = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Maintenance introuvable"));
        if (m.isArchived() || m.getStatutMaintenance() != StatutMaintenance.SIGNALEE) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Maintenance non disponible pour prise en charge");
        }
        Utilisateur tech = utilisateurLookup.resolveByLogin(auth.getName());
        m.setTechnicien(tech);
        m.setStatutMaintenance(StatutMaintenance.EN_COURS);
        return toDTO(repository.save(m));
    }

    @Override
    public MaintenanceDTO cloturer(Long id, Authentication auth) {
        Maintenance m = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Maintenance introuvable"));
        if (m.isArchived()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Maintenance archivee");
        }
        if (m.getStatutMaintenance() != StatutMaintenance.EN_COURS) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Seules les maintenances en cours peuvent etre cloturees");
        }
        Utilisateur user = utilisateurLookup.resolveByLogin(auth.getName());
        if (!aRole(auth, "ROLE_ADMIN")) {
            if (m.getTechnicien() == null || !m.getTechnicien().getId().equals(user.getId())) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Seul le technicien assigne peut cloturer");
            }
        }
        m.setStatutMaintenance(StatutMaintenance.TERMINEE);
        Equipement e = m.getEquipement();
        e.setStatut(StatutEquipement.ACTIF);
        equipementRepository.save(e);
        return toDTO(repository.save(m));
    }

    @Override
    public List<MaintenanceDTO> getMesInterventions(String loginKey) {
        Utilisateur u = utilisateurLookup.resolveByLogin(loginKey);
        return repository.findByTechnicienIdAndArchivedFalseOrderByIdDesc(u.getId()).stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    @Override
    public List<MaintenanceDTO> getMesSignalements(String loginKey) {
        Utilisateur u = utilisateurLookup.resolveByLogin(loginKey);
        return repository.findByDeclarantIdAndArchivedFalseOrderByIdDesc(u.getId()).stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    @Override
    public List<MaintenanceDTO> getSignalementsEnAttente() {
        return repository.findByArchivedFalseAndStatutMaintenanceOrderByIdAsc(StatutMaintenance.SIGNALEE).stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    @Override
    public List<MaintenanceDTO> getTimelineEquipement(Long equipementId) {
        return repository.findByEquipementIdOrderByIdAsc(equipementId).stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    private void verifierPeutDeclarer(Utilisateur declarant, Equipement e, Authentication auth) {
        if (aRole(auth, "ROLE_ADMIN") || aRole(auth, "ROLE_TECHNICIEN")) {
            return;
        }
        long n = affectationRepository.countActiveAffectation(declarant.getId(), e.getId(), LocalDate.now());
        if (n == 0) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Vous devez avoir une affectation active sur cet equipement pour signaler une panne");
        }
    }

    private boolean aRole(Authentication auth, String role) {
        for (GrantedAuthority ga : auth.getAuthorities()) {
            if (ga.getAuthority().equals(role)) {
                return true;
            }
        }
        return false;
    }

    private String normalizeOptional(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private MaintenanceDTO toDTO(Maintenance m) {
        MaintenanceDTO dto = new MaintenanceDTO();
        dto.setId(m.getId());
        Equipement eq = m.getEquipement();
        dto.setEquipementId(eq.getId());
        dto.setEquipementNom(eq.getNom());
        dto.setEquipementIdentifiant(
                eq.getIdentifiant() != null && !eq.getIdentifiant().isBlank()
                        ? eq.getIdentifiant()
                        : "EQ-" + String.format("%06d", eq.getId()));
        dto.setTechnicienId(m.getTechnicien() != null ? m.getTechnicien().getId() : null);
        dto.setDeclarantId(m.getDeclarant() != null ? m.getDeclarant().getId() : null);
        dto.setDescription(m.getDescription());
        dto.setType(m.getType());
        dto.setDateMaintenance(m.getDateMaintenance());
        dto.setStatutEquipement(m.getStatutEquipement() != null ? m.getStatutEquipement().name() : null);
        dto.setStatutMaintenance(m.getStatutMaintenance() != null ? m.getStatutMaintenance().name() : null);
        dto.setArchived(m.isArchived());
        return dto;
    }
}
