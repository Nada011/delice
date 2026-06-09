package Delice.example.Delice.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.time.LocalDate;
import lombok.Data;

@Data
public class UtilisateurDTO {
    private Long id;
    private String nomUtilisateur;
    private String email;
    private String role;
    private boolean actif;
    private String matricule;
    private String prenom;
    private String nom;
    private LocalDate dateNaissance;
    private String departement;
    private String poste;
    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    private String motDePasse;

    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    private String confirmationMotDePasse;

}
