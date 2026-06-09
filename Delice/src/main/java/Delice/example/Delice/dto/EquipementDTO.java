package Delice.example.Delice.dto;

import java.time.LocalDate;
import lombok.Data;

@Data
public class EquipementDTO {

    private Long id;
    /** Identifiant unique de l'unite (ex. PC-DELL-0001). */
    private String identifiant;
    private String nom;
    private String description;
    private String statut;
    private LocalDate dateAjout;
    private Long categorieId;

    /** Lors de la creation : nombre d'unites identiques a generer (chacune avec son identifiant). */
    private Integer quantite;

    /** Utilisateur actuellement affecte (lecture seule). */
    private Long utilisateurAffecteId;
    private String utilisateurAffecteMatricule;
    private String utilisateurAffecteNom;
}
