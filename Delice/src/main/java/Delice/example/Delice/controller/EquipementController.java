package Delice.example.Delice.controller;

import Delice.example.Delice.dto.EquipementDTO;
import Delice.example.Delice.service.EquipementService;
import java.util.List;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/equipements")
public class EquipementController {

    private final EquipementService service;

    public EquipementController(EquipementService service) {
        this.service = service;
    }

    @PostMapping
    public List<EquipementDTO> create(@RequestBody EquipementDTO dto) {
        return service.create(dto);
    }

    @GetMapping
    public List<EquipementDTO> getAll() {
        return service.getAll();
    }

    @GetMapping("/disponibles")
    public List<EquipementDTO> getDisponibles() {
        return service.getDisponibles();
    }

    @GetMapping("/mes-equipements")
    public List<EquipementDTO> getMesEquipements(Authentication authentication) {
        return service.getMesEquipements(authentication.getName());
    }

    @GetMapping("/{id}")
    public EquipementDTO getById(@PathVariable Long id) {
        return service.getById(id);
    }

    @PutMapping("/{id}")
    public EquipementDTO update(@PathVariable Long id, @RequestBody EquipementDTO dto) {
        return service.update(id, dto);
    }

    @PatchMapping("/{id}/statut")
    public EquipementDTO updateStatut(@PathVariable Long id, @RequestParam String statut) {
        return service.updateStatut(id, statut);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}