package Delice.example.Delice.controller;

import Delice.example.Delice.dto.DeclarePanneRequest;
import Delice.example.Delice.dto.MaintenanceDTO;
import Delice.example.Delice.service.MaintenanceService;
import java.util.List;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/maintenances")
public class MaintenanceController {

	private final MaintenanceService service;

	public MaintenanceController(MaintenanceService service) {
		this.service = service;
	}

	@PostMapping
	public MaintenanceDTO create(@RequestBody MaintenanceDTO dto) {
		return service.create(dto);
	}

	@PostMapping("/declare")
	public MaintenanceDTO declare(@RequestBody DeclarePanneRequest req, Authentication authentication) {
		return service.declarePanne(req, authentication);
	}

	@PatchMapping("/{id}/prendre-en-charge")
	public MaintenanceDTO prendreEnCharge(@PathVariable Long id, Authentication authentication) {
		return service.prendreEnCharge(id, authentication);
	}

	@PatchMapping("/{id}/cloturer")
	public MaintenanceDTO cloturer(@PathVariable Long id, Authentication authentication) {
		return service.cloturer(id, authentication);
	}

	@GetMapping
	public List<MaintenanceDTO> getAll() {
		return service.getAll();
	}

	@GetMapping("/mes-interventions")
	public List<MaintenanceDTO> mesInterventions(Authentication authentication) {
		return service.getMesInterventions(authentication.getName());
	}

	@GetMapping("/mes-signalements")
	public List<MaintenanceDTO> mesSignalements(Authentication authentication) {
		return service.getMesSignalements(authentication.getName());
	}

	@GetMapping("/en-attente")
	public List<MaintenanceDTO> enAttente() {
		return service.getSignalementsEnAttente();
	}

	@GetMapping("/equipement/{equipementId}/timeline")
	public List<MaintenanceDTO> timeline(@PathVariable Long equipementId) {
		return service.getTimelineEquipement(equipementId);
	}

	@GetMapping("/{id}")
	public MaintenanceDTO getById(@PathVariable Long id) {
		return service.getById(id);
	}

	@PutMapping("/{id}")
	public MaintenanceDTO update(@PathVariable Long id, @RequestBody MaintenanceDTO dto) {
		return service.update(id, dto);
	}

	@DeleteMapping("/{id}")
	public void delete(@PathVariable Long id) {
		service.delete(id);
	}

	@GetMapping("/historique")
	public List<MaintenanceDTO> historique() {
		return service.getHistorique();
	}

	@GetMapping("/historique/equipement/{equipementId}")
	public List<MaintenanceDTO> historiqueParEquipement(@PathVariable Long equipementId) {
		return service.getHistoriqueByEquipement(equipementId);
	}
}
