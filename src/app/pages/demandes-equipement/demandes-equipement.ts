import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { finalize } from 'rxjs/operators';
import { Page } from '../../components/page/page';
import { DeliceRestService } from '../../services/delice-rest.service';
import { DemandeEquipementDto } from '../../services/delice-rest.types';

@Component({
  selector: 'app-demandes-equipement',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, Page],
  templateUrl: './demandes-equipement.html',
  styleUrl: './demandes-equipement.css'
})
export class DemandesEquipement implements OnInit {
  demandes: DemandeEquipementDto[] = [];
  isLoading = false;
  isSaving = false;
  showTraiterModal = false;
  traiterAction: 'approuver' | 'refuser' = 'approuver';
  selectedDemande: DemandeEquipementDto | null = null;
  modalTitle = '';
  modalMessage = '';
  readonly searchControl;
  readonly commentaireControl;

  constructor(
    private readonly fb: FormBuilder,
    private readonly rest: DeliceRestService,
    private readonly cdr: ChangeDetectorRef
  ) {
    this.searchControl = this.fb.nonNullable.control('');
    this.commentaireControl = this.fb.nonNullable.control('');
  }

  ngOnInit(): void {
    this.loadDemandes();
  }

  loadDemandes(): void {
    this.isLoading = true;
    this.rest
      .getDemandesEquipementEnAttente()
      .pipe(
        finalize(() => {
          this.isLoading = false;
          this.cdr.markForCheck();
        })
      )
      .subscribe({
        next: (data) => {
          this.demandes = data ?? [];
          this.cdr.markForCheck();
        },
        error: (e) => this.openInfoModal('Erreur', e?.error?.message ?? 'Impossible de charger les demandes.')
      });
  }

  get filteredDemandes(): DemandeEquipementDto[] {
    const q = this.searchControl.value.trim().toLowerCase();
    if (!q) return this.demandes;
    return this.demandes.filter((d) => {
      return (
        String(d.id ?? '').includes(q) ||
        (d.demandeurMatricule ?? '').toLowerCase().includes(q) ||
        (d.demandeurNom ?? '').toLowerCase().includes(q) ||
        (d.equipementNom ?? '').toLowerCase().includes(q) ||
        (d.message ?? '').toLowerCase().includes(q)
      );
    });
  }

  openApprouver(d: DemandeEquipementDto): void {
    this.selectedDemande = d;
    this.traiterAction = 'approuver';
    this.commentaireControl.reset('');
    this.showTraiterModal = true;
  }

  openRefuser(d: DemandeEquipementDto): void {
    this.selectedDemande = d;
    this.traiterAction = 'refuser';
    this.commentaireControl.reset('');
    this.showTraiterModal = true;
  }

  closeTraiterModal(): void {
    this.showTraiterModal = false;
    this.selectedDemande = null;
    this.isSaving = false;
  }

  confirmTraiter(): void {
    const d = this.selectedDemande;
    if (!d?.id) return;
    const commentaire = this.commentaireControl.value.trim() || undefined;
    this.isSaving = true;
    const req =
      this.traiterAction === 'approuver'
        ? this.rest.approuverDemandeEquipement(d.id, commentaire)
        : this.rest.refuserDemandeEquipement(d.id, commentaire);
    req
      .pipe(
        finalize(() => {
          this.isSaving = false;
          this.cdr.markForCheck();
        })
      )
      .subscribe({
        next: () => {
          this.closeTraiterModal();
          this.openInfoModal(
            'Succes',
            this.traiterAction === 'approuver'
              ? 'Demande approuvee. L\'equipement a ete affecte au demandeur.'
              : 'Demande refusee.'
          );
          this.loadDemandes();
        },
        error: (e) =>
          this.openInfoModal('Erreur', e?.error?.message ?? 'Impossible de traiter la demande.')
      });
  }

  statutClass(statut?: string): string {
    switch ((statut ?? '').toUpperCase()) {
      case 'APPROUVEE':
        return 'badge badge-success';
      case 'REFUSEE':
        return 'badge badge-danger';
      case 'EN_ATTENTE':
      default:
        return 'badge badge-warning';
    }
  }

  trackById(_index: number, d: DemandeEquipementDto): number {
    return d.id ?? _index;
  }

  closeInfoModal(): void {
    this.modalTitle = '';
    this.modalMessage = '';
  }

  private openInfoModal(title: string, message: string): void {
    this.modalTitle = title;
    this.modalMessage = message;
  }
}
