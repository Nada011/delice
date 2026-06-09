package Delice.example.Delice.service;

import Delice.example.Delice.dto.RoleDTO;
import java.util.List;

public interface RoleService {

	RoleDTO create(RoleDTO dto);

	List<RoleDTO> getAll();

	RoleDTO getById(Long id);

	RoleDTO update(Long id, RoleDTO dto);

	void delete(Long id);
}
