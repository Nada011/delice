package Delice.example.Delice.controller;

import Delice.example.Delice.dto.AffectationDTO;
import Delice.example.Delice.dto.EquipementDTO;
import Delice.example.Delice.service.AffectationService;
import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/affectations")
public class AffectationController {

    private final AffectationService service;

    public AffectationController(AffectationService service) {
        this.service = service;
    }

    @PostMapping
    public AffectationDTO create(@RequestBody AffectationDTO dto) {
        return service.create(dto);
    }

    @GetMapping
    public List<AffectationDTO> getAll() {
        return service.getAll();
    }

    @GetMapping("/{id}")
    public AffectationDTO getById(@PathVariable Long id) {
        return service.getById(id);
    }

    @PutMapping("/{id}")
    public AffectationDTO update(@PathVariable Long id, @RequestBody AffectationDTO dto) {
        return service.update(id, dto);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }

    @GetMapping("/historique")
    public List<AffectationDTO> historique() {
        return service.getHistorique();
    }

    @GetMapping("/historique/utilisateur/{utilisateurId}")
    public List<AffectationDTO> historiqueParUtilisateur(@PathVariable Long utilisateurId) {
        return service.getHistoriqueByUtilisateur(utilisateurId);
    }

    @GetMapping("/utilisateur/{utilisateurId}")
    public List<AffectationDTO> affectationsActivesParUtilisateur(@PathVariable Long utilisateurId) {
        return service.getByUtilisateur(utilisateurId);
    }

    @GetMapping("/utilisateur/{utilisateurId}/equipements")
    public List<EquipementDTO> equipementsAffectes(@PathVariable Long utilisateurId) {
        return service.getEquipementsAffectes(utilisateurId);
    }
}