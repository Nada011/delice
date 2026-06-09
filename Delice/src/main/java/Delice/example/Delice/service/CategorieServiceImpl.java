package Delice.example.Delice.service;

import Delice.example.Delice.dto.CategorieDTO;
import Delice.example.Delice.entity.Categorie;
import Delice.example.Delice.repository.CategorieRepository;
import Delice.example.Delice.repository.EquipementRepository;
import java.util.List;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class CategorieServiceImpl implements CategorieService {

    private final CategorieRepository repository;
    private final EquipementRepository equipementRepository;

    public CategorieServiceImpl(CategorieRepository repository, EquipementRepository equipementRepository) {
        this.repository = repository;
        this.equipementRepository = equipementRepository;
    }

    @Override
    public CategorieDTO create(CategorieDTO dto) {
        Categorie c = new Categorie();
        c.setNom(dto.getNom());
        c.setDescription(dto.getDescription());

        return toDTO(repository.save(c));
    }

    @Override
    public List<CategorieDTO> getAll() {
        return repository.findAll().stream().map(this::toDTO).collect(Collectors.toList());
    }

    @Override
    public CategorieDTO getById(Long id) {
        return toDTO(repository.findById(id).orElseThrow());
    }

    @Override
    public CategorieDTO update(Long id, CategorieDTO dto) {
        Categorie c = repository.findById(id).orElseThrow();

        c.setNom(dto.getNom());
        c.setDescription(dto.getDescription());

        return toDTO(repository.save(c));
    }

    @Override
    public void delete(Long id) {
        if (!repository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Categorie introuvable");
        }
        long linked = equipementRepository.countByCategorie_Id(id);
        if (linked > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Impossible de supprimer : " + linked + " equipement(s) utilisent encore cette categorie.");
        }
        repository.deleteById(id);
    }

    private CategorieDTO toDTO(Categorie c) {
        CategorieDTO dto = new CategorieDTO();
        dto.setId(c.getId());
        dto.setNom(c.getNom());
        dto.setDescription(c.getDescription());
        return dto;
    }
}