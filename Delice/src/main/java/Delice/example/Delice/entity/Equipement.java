package Delice.example.Delice.entity;

import jakarta.persistence.*;
import java.time.LocalDate;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@ToString
@Entity
public class Equipement {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	private String nom;
	private String description;

	@Enumerated(EnumType.STRING)
	private StatutEquipement statut;

	private LocalDate dateAjout;

	@ManyToOne
	private Categorie categorie;

	/** Identifiant unique de l'unite physique (ex. PC-DELL-0001). */
	@Column(unique = true)
	private String identifiant;
}
