package Delice.example.Delice.controller;

import Delice.example.Delice.dto.CreateDemandeEquipementRequest;
import Delice.example.Delice.dto.DemandeEquipementDTO;
import Delice.example.Delice.dto.TraiterDemandeRequest;
import Delice.example.Delice.service.DemandeEquipementService;
import java.util.List;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/demandes-equipement")
public class DemandeEquipementController {

    private final DemandeEquipementService service;

    public DemandeEquipementController(DemandeEquipementService service) {
        this.service = service;
    }

    @PostMapping
    public DemandeEquipementDTO creer(@RequestBody CreateDemandeEquipementRequest req, Authentication auth) {
        return service.creer(req, auth);
    }

    @GetMapping("/mes-demandes")
    public List<DemandeEquipementDTO> mesDemandes(Authentication auth) {
        return service.mesDemandes(auth);
    }

    @GetMapping("/en-attente")
    public List<DemandeEquipementDTO> enAttente() {
        return service.enAttente();
    }

    @GetMapping
    public List<DemandeEquipementDTO> toutes() {
        return service.toutes();
    }

    @PatchMapping("/{id}/approuver")
    public DemandeEquipementDTO approuver(@PathVariable Long id, @RequestBody(required = false) TraiterDemandeRequest req,
            Authentication auth) {
        return service.approuver(id, req, auth);
    }

    @PatchMapping("/{id}/refuser")
    public DemandeEquipementDTO refuser(@PathVariable Long id, @RequestBody(required = false) TraiterDemandeRequest req,
            Authentication auth) {
        return service.refuser(id, req, auth);
    }
}
