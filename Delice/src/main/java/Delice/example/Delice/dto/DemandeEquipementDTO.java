package Delice.example.Delice.dto;

import lombok.Data;

@Data
public class DemandeEquipementDTO {
    private Long id;
    private Long demandeurId;
    private String demandeurMatricule;
    private String demandeurNom;
    private Long equipementId;
    private String equipementNom;
    private String message;
    private String statut;
    private String dateDemande;
    private String dateTraitement;
    private Long traiteParId;
    private String traiteParMatricule;
    private String commentaireAdmin;
}
