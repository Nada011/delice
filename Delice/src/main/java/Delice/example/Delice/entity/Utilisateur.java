package Delice.example.Delice.entity;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@ToString
@Entity
public class Utilisateur {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true)
    private String nomUtilisateur;

    private String motDePasse;

    @Column(unique = true)
    private String email;

    @ManyToOne
    private Role role;

    private boolean actif;

    @Column(unique = true)
    private String matricule;

    private String prenom;

    private String nom;

    private LocalDate dateNaissance;

    private String departement;

    private String poste;

    private String resetPasswordToken;

    private OffsetDateTime resetPasswordTokenExpiry;
}
