import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../auth.service';
import { Page } from '../../components/page/page';
import { MaintenanceStepper } from '../../components/maintenance-stepper/maintenance-stepper';
import { equipementStatusClass, maintenanceStatusClass } from '../../utils/status-badge';
import { maintenanceStatutLabel } from '../../utils/maintenance-workflow';
import { DeliceRestService } from '../../services/delice-rest.service';
import { EquipementDto, MaintenanceDto } from '../../services/delice-rest.types';
import { equipementLabel } from '../../utils/equipement-display';

@Component({
  selector: 'app-maintenances',
  standalone: true,
  imports: [CommonModule, Page, MaintenanceStepper],
  templateUrl: './maintenances.html',
  styleUrl: './maintenances.css'
})
export class Maintenances implements OnInit {
  role = '';

  fileAttente: MaintenanceDto[] = [];
  listePrincipale: MaintenanceDto[] = [];
  loadingFile = false;
  loadingListe = false;

  showDetailModal = false;
  detailEquipement: EquipementDto | null = null;
  detailTimeline: MaintenanceDto[] = [];
  detailFocus: MaintenanceDto | null = null;
  loadingDetail = false;

  actionLoading = false;
  modalTitle = '';
  modalMessage = '';

  constructor(
    private readonly auth: AuthService,
    private readonly api: DeliceRestService,
    private readonly router: Router,
    private readonly route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.role = this.auth.getRole();
    if (this.role === 'TECHNICIEN') {
      const fragment = this.route.snapshot.fragment ?? undefined;
      void this.router.navigate(['/dashboard/tech'], { replaceUrl: true, fragment });
      return;
    }
    this.reload();
    this.route.fragment.subscribe((f) => this.scrollToSection(f));
  }

  get pageTitle(): string {
    return this.role === 'UTILISATEUR' ? 'Suivi de mes maintenances' : 'Maintenances';
  }

  get listeHeading(): string {
    return this.role === 'UTILISATEUR' ? 'Mes signalements de panne' : 'Liste des maintenances';
  }

  private scrollToSection(fragment: string | null): void {
    if (!fragment) return;
    queueMicrotask(() => {
      document.getElementById(fragment)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  reload(): void {
    if (this.role === 'TECHNICIEN') {
      this.loadFileAttente();
    } else {
      this.fileAttente = [];
    }
    this.loadListe();
  }

  loadFileAttente(): void {
    this.loadingFile = true;
    this.api.getMaintenancesEnAttente().subscribe({
      next: (d) => {
        this.fileAttente = d ?? [];
        this.loadingFile = false;
      },
      error: () => {
        this.fileAttente = [];
        this.loadingFile = false;
      }
    });
  }

  loadListe(): void {
    this.loadingListe = true;
    const obs =
      this.role === 'TECHNICIEN'
        ? this.api.getAllMaintenances()
        : this.api.getMesSignalements();
    obs.subscribe({
      next: (d) => {
        this.listePrincipale = d ?? [];
        this.loadingListe = false;
      },
      error: () => {
        this.listePrincipale = [];
        this.loadingListe = false;
      }
    });
  }

  prendre(m: MaintenanceDto): void {
    if (!m.id) return;
    this.actionLoading = true;
    this.api.prendreEnCharge(m.id).subscribe({
      next: (updated) => {
        this.actionLoading = false;
        this.applyUpdatedMaintenance(updated);
        this.reload();
      },
      error: (e) => {
        this.actionLoading = false;
        this.toast('Erreur', e?.error?.message ?? 'Action impossible');
      }
    });
  }

  cloturer(m: MaintenanceDto): void {
    if (!m.id) return;
    this.actionLoading = true;
    this.api.cloturerMaintenance(m.id).subscribe({
      next: (updated) => {
        this.actionLoading = false;
        this.applyUpdatedMaintenance(updated);
        this.reload();
      },
      error: (e) => {
        this.actionLoading = false;
        this.toast('Erreur', e?.error?.message ?? 'Cloture impossible');
      }
    });
  }

  private applyUpdatedMaintenance(updated: MaintenanceDto): void {
    if (!updated?.id || !this.detailFocus || this.detailFocus.id !== updated.id) return;
    this.detailFocus = { ...this.detailFocus, ...updated };
  }

  openDetail(m: MaintenanceDto): void {
    const eid = m.equipementId;
    if (eid == null) return;
    this.detailFocus = m;
    this.loadingDetail = true;
    this.showDetailModal = true;
    forkJoin({
      eq: this.api.getEquipement(eid),
      tl: this.api.getTimeline(eid)
    }).subscribe({
      next: ({ eq, tl }) => {
        this.detailEquipement = eq;
        this.detailTimeline = tl ?? [];
        const fresh = this.detailTimeline.find((x) => x.id === m.id);
        if (fresh) this.detailFocus = fresh;
        this.loadingDetail = false;
      },
      error: () => {
        this.detailEquipement = null;
        this.detailTimeline = [];
        this.loadingDetail = false;
        this.toast('Erreur', 'Impossible de charger le detail.');
      }
    });
  }

  closeDetail(): void {
    this.showDetailModal = false;
    this.detailEquipement = null;
    this.detailTimeline = [];
    this.detailFocus = null;
  }

  maintenancePillClass(s?: string): string {
    return maintenanceStatusClass(s, true);
  }

  maintenanceDotClass(s?: string): string {
    return maintenanceStatusClass(s, false);
  }

  equipementStatutClass = equipementStatusClass;
  maintenanceStatutLabel = maintenanceStatutLabel;

  canPrendre(m: MaintenanceDto): boolean {
    return this.role === 'TECHNICIEN' && m.statutMaintenance === 'SIGNALEE' && !m.archived;
  }

  canCloturer(m: MaintenanceDto): boolean {
    return this.role === 'TECHNICIEN' && m.statutMaintenance === 'EN_COURS' && !m.archived;
  }

  maintenanceEquipementLabel(m: MaintenanceDto): string {
    if (m.equipementIdentifiant && m.equipementNom) {
      return `${m.equipementIdentifiant} — ${m.equipementNom}`;
    }
    if (m.equipementIdentifiant) {
      return m.equipementIdentifiant;
    }
    return m.equipementId != null ? `#${m.equipementId}` : '—';
  }

  trackM(_i: number, m: MaintenanceDto): number {
    return m.id ?? _i;
  }

  closeToast(): void {
    this.modalTitle = '';
    this.modalMessage = '';
  }

  private toast(title: string, message: string): void {
    this.modalTitle = title;
    this.modalMessage = message;
  }
}
