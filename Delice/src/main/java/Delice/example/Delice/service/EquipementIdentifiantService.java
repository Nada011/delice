package Delice.example.Delice.service;

import Delice.example.Delice.repository.EquipementRepository;
import java.text.Normalizer;
import java.util.Locale;
import org.springframework.stereotype.Service;

@Service
public class EquipementIdentifiantService {

    private final EquipementRepository repository;

    public EquipementIdentifiantService(EquipementRepository repository) {
        this.repository = repository;
    }

    public String buildPrefix(String nom) {
        if (nom == null || nom.isBlank()) {
            return "EQ";
        }
        String normalized = Normalizer.normalize(nom, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toUpperCase(Locale.ROOT)
                .replaceAll("[^A-Z0-9]+", "-")
                .replaceAll("^-|-$", "");
        if (normalized.isBlank()) {
            return "EQ";
        }
        return normalized.length() > 12 ? normalized.substring(0, 12) : normalized;
    }

    public String nextIdentifiant(String nom) {
        String prefix = buildPrefix(nom);
        long existing = repository.countByIdentifiantStartingWith(prefix + "-");
        return prefix + "-" + String.format("%04d", existing + 1);
    }

    public String identifiantForIndex(String nom, int index) {
        String prefix = buildPrefix(nom);
        return prefix + "-" + String.format("%04d", index);
    }

    public String fallbackFromId(Long id) {
        return "EQ-" + String.format("%06d", id != null ? id : 0);
    }
}
