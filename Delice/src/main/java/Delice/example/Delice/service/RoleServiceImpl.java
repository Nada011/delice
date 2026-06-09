package Delice.example.Delice.service;

import Delice.example.Delice.dto.RoleDTO;
import Delice.example.Delice.entity.Role;
import Delice.example.Delice.entity.RoleName;
import Delice.example.Delice.repository.RoleRepository;
import java.util.List;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

@Service
public class RoleServiceImpl implements RoleService {

	private final RoleRepository repository;

	public RoleServiceImpl(RoleRepository repository) {
		this.repository = repository;
	}

	@Override
	public RoleDTO create(RoleDTO dto) {
		Role r = new Role();
		r.setNom(parseAndNormalizeRole(dto.getNom()));
		return toDTO(repository.save(r));
	}

	@Override
	public List<RoleDTO> getAll() {
		return repository.findAll().stream().map(this::toDTO).collect(Collectors.toList());
	}

	@Override
	public RoleDTO getById(Long id) {
		return toDTO(repository.findById(id).orElseThrow());
	}

	@Override
	public RoleDTO update(Long id, RoleDTO dto) {
		Role r = repository.findById(id).orElseThrow();
		r.setNom(parseAndNormalizeRole(dto.getNom()));
		return toDTO(repository.save(r));
	}

	@Override
	public void delete(Long id) {
		repository.deleteById(id);
	}

	private RoleDTO toDTO(Role r) {
		RoleDTO dto = new RoleDTO();
		dto.setId(r.getId());
		dto.setNom(r.getNom());
		return dto;
	}

	private String parseAndNormalizeRole(String value) {
		try {
			return RoleName.fromValue(value).name();
		} catch (IllegalArgumentException ex) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
					"Role invalide. Valeurs autorisees: ADMIN, TECHNICIEN, UTILISATEUR");
		}
	}
}
