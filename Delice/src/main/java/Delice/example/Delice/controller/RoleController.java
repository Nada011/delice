package Delice.example.Delice.controller;

import Delice.example.Delice.dto.RoleDTO;
import Delice.example.Delice.service.RoleService;
import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/roles")
public class RoleController {

	private final RoleService service;

	public RoleController(RoleService service) {
		this.service = service;
	}

	@PostMapping
	public RoleDTO create(@RequestBody RoleDTO dto) {
		return service.create(dto);
	}

	@GetMapping
	public List<RoleDTO> getAll() {
		return service.getAll();
	}

	@GetMapping("/{id}")
	public RoleDTO getById(@PathVariable Long id) {
		return service.getById(id);
	}

	@PutMapping("/{id}")
	public RoleDTO update(@PathVariable Long id, @RequestBody RoleDTO dto) {
		return service.update(id, dto);
	}

	@DeleteMapping("/{id}")
	public void delete(@PathVariable Long id) {
		service.delete(id);
	}
}
