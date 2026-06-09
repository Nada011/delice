package Delice.example.Delice.dto;

import java.time.LocalDate;
import lombok.Data;

@Data
public class AffectationDTO {

    private Long id;

    private Long utilisateurId;

    private Long equipementId;

    private LocalDate dateDebut;

    private LocalDate dateFin;

    private String statut;

    private Boolean archived;
}
