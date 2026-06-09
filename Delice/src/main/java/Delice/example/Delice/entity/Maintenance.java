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
public class Maintenance {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    private Equipement equipement;

    private String description;
    private LocalDate dateMaintenance;
    private String type;

    @Enumerated(EnumType.STRING)
    private StatutEquipement statutEquipement;

    /** Utilisateur qui a signale la panne (optionnel pour anciennes lignes). */
    @ManyToOne
    private Utilisateur declarant;

    @ManyToOne
    private Utilisateur technicien;

    @Enumerated(EnumType.STRING)
    private StatutMaintenance statutMaintenance = StatutMaintenance.SIGNALEE;

    private boolean archived = false;

    private OffsetDateTime archivedAt;

}