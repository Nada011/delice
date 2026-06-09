package Delice.example.Delice.service;

import Delice.example.Delice.dto.CategorieDTO;
import java.util.List;

public interface CategorieService {

    CategorieDTO create(CategorieDTO dto);

    List<CategorieDTO> getAll();

    CategorieDTO getById(Long id);

    CategorieDTO update(Long id, CategorieDTO dto);

    void delete(Long id);
}