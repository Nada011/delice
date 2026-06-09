export interface EquipementDto {
  id?: number;
  identifiant?: string;
  nom?: string;
  description?: string;
  statut?: string;
  dateAjout?: string;
  categorieId?: number;
  /** Creation en lot uniquement */
  quantite?: number;
  utilisateurAffecteId?: number;
  utilisateurAffecteMatricule?: string;
  utilisateurAffecteNom?: string;
}

export interface DemandeEquipementDto {
  id?: number;
  demandeurId?: number;
  demandeurMatricule?: string;
  demandeurNom?: string;
  equipementId?: number;
  equipementNom?: string;
  message?: string;
  statut?: 'EN_ATTENTE' | 'APPROUVEE' | 'REFUSEE' | string;
  dateDemande?: string;
  dateTraitement?: string;
  traiteParId?: number;
  traiteParMatricule?: string;
  commentaireAdmin?: string;
}

export interface MaintenanceDto {
  id?: number;
  equipementId?: number;
  equipementIdentifiant?: string;
  equipementNom?: string;
  technicienId?: number | null;
  declarantId?: number | null;
  description?: string;
  type?: string;
  dateMaintenance?: string;
  statutEquipement?: string;
  statutMaintenance?: string;
  archived?: boolean;
}
