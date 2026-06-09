package Delice.example.Delice.controller;

import Delice.example.Delice.dto.ChangePasswordRequest;
import Delice.example.Delice.dto.UtilisateurDTO;
import Delice.example.Delice.service.UtilisateurService;
import java.util.List;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
public class UtilisateurController {

    private final UtilisateurService service;

    public UtilisateurController(UtilisateurService service) {
        this.service = service;
    }

    @PostMapping
    public UtilisateurDTO create(@RequestBody UtilisateurDTO dto) {
        return service.create(dto);
    }

    @GetMapping
    public List<UtilisateurDTO> getAll() {
        return service.getAll();
    }

    @GetMapping("/matricule/{matricule}")
    public UtilisateurDTO getByMatricule(@PathVariable String matricule) {
        return service.getByMatricule(matricule);
    }

    @GetMapping("/{id}")
    public UtilisateurDTO getById(@PathVariable Long id) {
        return service.getById(id);
    }

    @PutMapping("/matricule/{matricule}")
    public UtilisateurDTO updateByMatricule(@PathVariable String matricule, @RequestBody UtilisateurDTO dto) {
        return service.updateByMatricule(matricule, dto);
    }

    @PutMapping("/{id}")
    public UtilisateurDTO update(@PathVariable Long id, @RequestBody UtilisateurDTO dto) {
        return service.update(id, dto);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }

    @PatchMapping("/{id}/archive")
    public UtilisateurDTO archive(@PathVariable Long id) {
        return service.archive(id);
    }

    @PatchMapping("/{id}/dearchive")
    public UtilisateurDTO dearchive(@PathVariable Long id) {
        return service.dearchive(id);
    }

    @PatchMapping("/me/password")
    public void changeMyPassword(Authentication authentication, @RequestBody ChangePasswordRequest req) {
        service.changeMyPassword(authentication.getName(), req.getNewPassword());
    }
}