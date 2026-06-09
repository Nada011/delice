package Delice.example.Delice.dto;

import java.time.LocalDate;
import lombok.Data;

@Data
public class MaintenanceDTO {

    private Long id;

    private Long equipementId;
    private String equipementIdentifiant;
    private String equipementNom;

    private Long technicienId;

    private String description;

    private String type;

    private LocalDate dateMaintenance;

    private String statutEquipement;

    private Long declarantId;

    private String statutMaintenance;

    private boolean archived;
}