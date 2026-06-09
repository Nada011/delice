package Delice.example.Delice.config;

import Delice.example.Delice.entity.Categorie;
import Delice.example.Delice.entity.Equipement;
import Delice.example.Delice.entity.Role;
import Delice.example.Delice.entity.RoleName;
import Delice.example.Delice.entity.StatutEquipement;
import Delice.example.Delice.entity.Utilisateur;
import Delice.example.Delice.repository.CategorieRepository;
import Delice.example.Delice.repository.EquipementRepository;
import Delice.example.Delice.repository.RoleRepository;
import Delice.example.Delice.repository.UtilisateurRepository;
import Delice.example.Delice.service.EquipementIdentifiantService;
import java.time.LocalDate;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@Order(2)
public class DemoDataSeeder implements CommandLineRunner {

	private static final Logger log = LoggerFactory.getLogger(DemoDataSeeder.class);

	private final RoleRepository roleRepository;
	private final UtilisateurRepository utilisateurRepository;
	private final CategorieRepository categorieRepository;
	private final EquipementRepository equipementRepository;
	private final EquipementIdentifiantService identifiantService;
	private final PasswordEncoder passwordEncoder;
	private final boolean seedEnabled;
	private final String demoPassword;

	public DemoDataSeeder(RoleRepository roleRepository,
			UtilisateurRepository utilisateurRepository,
			CategorieRepository categorieRepository,
			EquipementRepository equipementRepository,
			EquipementIdentifiantService identifiantService,
			PasswordEncoder passwordEncoder,
			@Value("${app.seed.demo:true}") boolean seedEnabled,
			@Value("${app.seed.password:demo123}") String demoPassword) {
		this.roleRepository = roleRepository;
		this.utilisateurRepository = utilisateurRepository;
		this.categorieRepository = categorieRepository;
		this.equipementRepository = equipementRepository;
		this.identifiantService = identifiantService;
		this.passwordEncoder = passwordEncoder;
		this.seedEnabled = seedEnabled;
		this.demoPassword = demoPassword;
	}

	@Override
	public void run(String... args) {
		if (!seedEnabled) {
			return;
		}

		Role adminRole = roleRepository.findByNom(RoleName.ADMIN.name()).orElseThrow();
		Role techRole = roleRepository.findByNom(RoleName.TECHNICIEN.name()).orElseThrow();
		Role userRole = roleRepository.findByNom(RoleName.UTILISATEUR.name()).orElseThrow();

		seedUsers(adminRole, techRole, userRole);
		var categories = seedCategories();
		ensureIdentifiantsOnExisting();
		seedEquipements(categories);

		log.info("Donnees demo chargees (utilisateurs, categories, unites equipement avec identifiant).");
	}

	private void ensureIdentifiantsOnExisting() {
		for (Equipement e : equipementRepository.findAll()) {
			if (e.getIdentifiant() == null || e.getIdentifiant().isBlank()) {
				e.setIdentifiant(identifiantService.fallbackFromId(e.getId()));
				equipementRepository.save(e);
			}
		}
	}

	private void seedUsers(Role adminRole, Role techRole, Role userRole) {
		seedUser("00000001", "Amine", "Ben Salah", "amine.bensalah@delice.tn",
				"Direction generale", "Directeur IT", adminRole, LocalDate.of(1985, 3, 12));
		seedUser("10000001", "Youssef", "Trabelsi", "youssef.trabelsi@delice.tn",
				"Maintenance", "Technicien reseau", techRole, LocalDate.of(1990, 7, 25));
		seedUser("20000001", "Fatma", "Bouazizi", "fatma.bouazizi@delice.tn",
				"Comptabilite", "Comptable", userRole, LocalDate.of(1992, 1, 8));
		seedUser("20000002", "Karim", "Hammami", "karim.hammami@delice.tn",
				"Commercial", "Charge de clientele", userRole, LocalDate.of(1988, 11, 3));
		seedUser("20000003", "Salma", "Gharbi", "salma.gharbi@delice.tn",
				"Ressources humaines", "Responsable RH", userRole, LocalDate.of(1994, 5, 19));
	}

	private void seedUser(String matricule, String prenom, String nom, String email,
			String departement, String poste, Role role, LocalDate dateNaissance) {
		Utilisateur u = utilisateurRepository.findByMatricule(matricule).orElseGet(Utilisateur::new);
		u.setMatricule(matricule);
		u.setNomUtilisateur(matricule);
		u.setPrenom(prenom);
		u.setNom(nom);
		u.setEmail(email);
		u.setDepartement(departement);
		u.setPoste(poste);
		u.setDateNaissance(dateNaissance);
		u.setRole(role);
		u.setActif(true);
		if (u.getMotDePasse() == null || u.getMotDePasse().isBlank()) {
			u.setMotDePasse(passwordEncoder.encode(demoPassword));
		}
		utilisateurRepository.save(u);
	}

	private Categorie[] seedCategories() {
		renameCategorieIfExists("Reseau", "Réseau & télécommunications");
		renameCategorieIfExists("Reseau & telecommunications", "Réseau & télécommunications");
		return new Categorie[] {
				seedCategorie("Informatique", "Ordinateurs, portables et peripheriques"),
				seedCategorie("Réseau & télécommunications", "Routeurs, switches, Wi-Fi et cablage"),
				seedCategorie("Bureautique", "Imprimantes, scanners et multifonctions")
		};
	}

	private void renameCategorieIfExists(String oldNom, String newNom) {
		categorieRepository.findByNom(oldNom).ifPresent(c -> {
			c.setNom(newNom);
			categorieRepository.save(c);
		});
	}

	private Categorie seedCategorie(String nom, String description) {
		Categorie c = categorieRepository.findByNom(nom).orElseGet(Categorie::new);
		c.setNom(nom);
		c.setDescription(description);
		return categorieRepository.save(c);
	}

	private void seedEquipements(Categorie[] categories) {
		seedUnites("PC Dell Latitude", "Portable 15 pouces — lot standard bureau",
				StatutEquipement.ACTIF, categories[0], "PC-DELL", 50);
		seedUnite("IMP-HP-0001", "Imprimante HP LaserJet", "Imprimante laser monochrome bureau Sfax",
				StatutEquipement.ACTIF, categories[2]);
		seedUnite("RTE-CISCO-0001", "Routeur Cisco", "Routeur entreprise siege La Marsa / Carthage",
				StatutEquipement.ACTIF, categories[1]);
		seedUnite("SW-NET-0001", "Switch Netgear 24 ports", "Switch manageable etage technique",
				StatutEquipement.ACTIF, categories[1]);
		seedUnite("SCN-EPSON-0001", "Scanner Epson", "Scanner recto-verso service comptabilite",
				StatutEquipement.ACTIF, categories[2]);
	}

	private void seedUnites(String nom, String description, StatutEquipement statut, Categorie categorie,
			String prefix, int count) {
		for (int i = 1; i <= count; i++) {
			String idf = prefix + "-" + String.format("%04d", i);
			seedUnite(idf, nom, description, statut, categorie);
		}
	}

	private void seedUnite(String identifiant, String nom, String description, StatutEquipement statut,
			Categorie categorie) {
		if (equipementRepository.findByIdentifiant(identifiant).isPresent()) {
			return;
		}
		Equipement e = new Equipement();
		e.setIdentifiant(identifiant);
		e.setNom(nom);
		e.setDescription(description);
		e.setStatut(statut);
		e.setCategorie(categorie);
		e.setDateAjout(LocalDate.now());
		equipementRepository.save(e);
	}
}
