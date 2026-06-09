package Delice.example.Delice.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@ToString
@Entity
@Table(name = "demande_equipement")
public class DemandeEquipement {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    private Utilisateur demandeur;

    @ManyToOne(optional = false)
    private Equipement equipement;

    @Column(length = 500)
    private String message;

    @Enumerated(EnumType.STRING)
    private StatutDemandeEquipement statut = StatutDemandeEquipement.EN_ATTENTE;

    private LocalDateTime dateDemande;

    private LocalDateTime dateTraitement;

    @ManyToOne
    private Utilisateur traitePar;

    @Column(length = 500)
    private String commentaireAdmin;
}
