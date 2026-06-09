package Delice.example.Delice.config;

import java.util.Map;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

@RestControllerAdvice
public class RestExceptionHandler {

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, Object>> handleResponseStatus(ResponseStatusException ex) {
        return ResponseEntity.status(ex.getStatusCode()).body(Map.of(
                "status", ex.getStatusCode().value(),
                "message", ex.getReason() != null ? ex.getReason() : ex.getStatusCode().toString()));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, Object>> handleDataIntegrity(DataIntegrityViolationException ex) {
        String detail = ex.getMostSpecificCause() != null
                ? ex.getMostSpecificCause().getMessage()
                : ex.getMessage();
        String message = "Suppression impossible : cet element est encore utilise par d'autres donnees.";
        if (detail != null) {
            String lower = detail.toLowerCase();
            if (lower.contains("affectation") || lower.contains("equipement_id")) {
                message = "Suppression impossible : des affectations sont liees a cet element.";
            } else if (lower.contains("maintenance")) {
                message = "Suppression impossible : des maintenances sont liees a cet element.";
            } else if (lower.contains("demande_equipement") || lower.contains("demande")) {
                message = "Suppression impossible : des demandes d'equipement sont liees a cet element.";
            } else if (lower.contains("categorie")) {
                message = "Suppression impossible : des equipements utilisent encore cette categorie.";
            }
        }
        return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of(
                "status", HttpStatus.CONFLICT.value(),
                "message", message));
    }
}
