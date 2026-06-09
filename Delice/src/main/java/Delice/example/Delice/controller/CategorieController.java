package Delice.example.Delice.controller;

import Delice.example.Delice.dto.CategorieDTO;
import Delice.example.Delice.service.CategorieService;
import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/categories")
public class CategorieController {

    private final CategorieService service;

    public CategorieController(CategorieService service) {
        this.service = service;
    }

    @PostMapping
    public CategorieDTO create(@RequestBody CategorieDTO dto) {
        return service.create(dto);
    }

    @GetMapping
    public List<CategorieDTO> getAll() {
        return service.getAll();
    }

    @GetMapping("/{id}")
    public CategorieDTO getById(@PathVariable Long id) {
        return service.getById(id);
    }

    @PutMapping("/{id}")
    public CategorieDTO update(@PathVariable Long id, @RequestBody CategorieDTO dto) {
        return service.update(id, dto);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}