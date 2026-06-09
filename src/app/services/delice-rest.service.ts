import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiConfiguration } from '../api/api-configuration';
import { DemandeEquipementDto, EquipementDto, MaintenanceDto } from './delice-rest.types';

@Injectable({ providedIn: 'root' })
export class DeliceRestService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(ApiConfiguration);

  private url(path: string): string {
    return `${this.config.rootUrl}${path}`;
  }

  getDisponibles(): Observable<EquipementDto[]> {
    return this.http.get<EquipementDto[]>(this.url('/api/equipements/disponibles'));
  }

  getMesEquipements(): Observable<EquipementDto[]> {
    return this.http.get<EquipementDto[]>(this.url('/api/equipements/mes-equipements'));
  }

  getEquipement(id: number): Observable<EquipementDto> {
    return this.http.get<EquipementDto>(this.url(`/api/equipements/${id}`));
  }

  declarePanne(body: { equipementId: number; type: string; description: string }): Observable<MaintenanceDto> {
    return this.http.post<MaintenanceDto>(this.url('/api/maintenances/declare'), body);
  }

  getMaintenancesEnAttente(): Observable<MaintenanceDto[]> {
    return this.http.get<MaintenanceDto[]>(this.url('/api/maintenances/en-attente'));
  }

  getAllEquipements(): Observable<EquipementDto[]> {
    return this.http.get<EquipementDto[]>(this.url('/api/equipements'));
  }

  getHistoriqueMaintenances(): Observable<MaintenanceDto[]> {
    return this.http.get<MaintenanceDto[]>(this.url('/api/maintenances/historique'));
  }

  getMesInterventions(): Observable<MaintenanceDto[]> {
    return this.http.get<MaintenanceDto[]>(this.url('/api/maintenances/mes-interventions'));
  }

  getMesSignalements(): Observable<MaintenanceDto[]> {
    return this.http.get<MaintenanceDto[]>(this.url('/api/maintenances/mes-signalements'));
  }

  getAllMaintenances(): Observable<MaintenanceDto[]> {
    return this.http.get<MaintenanceDto[]>(this.url('/api/maintenances'));
  }

  getTimeline(equipementId: number): Observable<MaintenanceDto[]> {
    return this.http.get<MaintenanceDto[]>(
      this.url(`/api/maintenances/equipement/${equipementId}/timeline`)
    );
  }

  prendreEnCharge(id: number): Observable<MaintenanceDto> {
    return this.http.patch<MaintenanceDto>(this.url(`/api/maintenances/${id}/prendre-en-charge`), {});
  }

  cloturerMaintenance(id: number): Observable<MaintenanceDto> {
    return this.http.patch<MaintenanceDto>(this.url(`/api/maintenances/${id}/cloturer`), {});
  }

  creerDemandeEquipement(body: { equipementId: number; message?: string }): Observable<DemandeEquipementDto> {
    return this.http.post<DemandeEquipementDto>(this.url('/api/demandes-equipement'), body);
  }

  getMesDemandesEquipement(): Observable<DemandeEquipementDto[]> {
    return this.http.get<DemandeEquipementDto[]>(this.url('/api/demandes-equipement/mes-demandes'));
  }

  getDemandesEquipementEnAttente(): Observable<DemandeEquipementDto[]> {
    return this.http.get<DemandeEquipementDto[]>(this.url('/api/demandes-equipement/en-attente'));
  }

  approuverDemandeEquipement(id: number, commentaireAdmin?: string): Observable<DemandeEquipementDto> {
    return this.http.patch<DemandeEquipementDto>(this.url(`/api/demandes-equipement/${id}/approuver`), {
      commentaireAdmin: commentaireAdmin ?? null
    });
  }

  refuserDemandeEquipement(id: number, commentaireAdmin?: string): Observable<DemandeEquipementDto> {
    return this.http.patch<DemandeEquipementDto>(this.url(`/api/demandes-equipement/${id}/refuser`), {
      commentaireAdmin: commentaireAdmin ?? null
    });
  }
}
