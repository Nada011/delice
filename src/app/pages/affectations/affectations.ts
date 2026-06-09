import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, ParamMap, Router } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { Page } from '../../components/page/page';
import { affectationStatusClass, archivedBadgeClass } from '../../utils/status-badge';
import { Api } from '../../api/api';
import { create5 } from '../../api/fn/affectation-controller/create-5';
import { delete5 } from '../../api/fn/affectation-controller/delete-5';
import { getAll5 } from '../../api/fn/affectation-controller/get-all-5';
import { historique1 } from '../../api/fn/affectation-controller/historique-1';
import { update5 } from '../../api/fn/affectation-controller/update-5';
import { getAll3 } from '../../api/fn/equipement-controller/get-all-3';
import { getAll as getAllUsers } from '../../api/fn/utilisateur-controller/get-all';
import { AffectationDto, EquipementDto, UtilisateurDto } from '../../api/models';
import { DeliceRestService } from '../../services/delice-rest.service';
import { apiErrorMessage } from '../../utils/api-error';
import { normalizeListResponse } from '../../utils/list-response';
import { utilisateurDisplayName, utilisateurMatricule } from '../../utils/utilisateur-display';
import { equipementLabel } from '../../utils/equipement-display';

type AffectationSection = 'gestion' | 'historique';

@Component({
  selector: 'app-affectations',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, Page],
  templateUrl: './affectations.html',
  styleUrl: './affectations.css'
})
export class Affectations implements OnInit {
  section: AffectationSection = 'gestion';

  affectations: AffectationDto[] = [];
  historiqueAffectations: AffectationDto[] = [];
  utilisateurs: UtilisateurDto[] = [];
  /** Catalogue complet pour afficher les noms dans les tableaux. */
  equipementsCatalog: EquipementDto[] = [];
  /** Equipements libres (actifs, non affectes, hors maintenance). */
  equipementsDisponibles: EquipementDto[] = [];
  editingId: number | null = null;
  isSaving = false;
  isLoadingList = false;
  isLoadingHistory = false;
  showModal = false;
  showDeleteConfirm = false;
  itemToDelete: AffectationDto | null = null;
  modalTitle = '';
  modalMessage = '';
  readonly searchControl;
  readonly affectationForm;

  constructor(
    private readonly fb: FormBuilder,
    private readonly api: Api,
    private readonly rest: DeliceRestService,
    private readonly router: Router,
    private readonly route: ActivatedRoute,
    private readonly cdr: ChangeDetectorRef
  ) {
    const today = new Date().toISOString().slice(0, 10);
    this.searchControl = this.fb.nonNullable.control('');
    this.affectationForm = this.fb.nonNullable.group({
      utilisateurId: [null as number | null, [Validators.required]],
      equipementId: [null as number | null, [Validators.required]],
      dateDebut: [today, [Validators.required]],
      dateFin: [null as string | null]
    });
  }

  ngOnInit(): void {
    this.loadUsers();
    this.loadEquipements();

    this.route.paramMap.subscribe((params) => this.applySection(params));
  }

  get isGestion(): boolean {
    return this.section === 'gestion';
  }

  get isHistorique(): boolean {
    return this.section === 'historique';
  }

  get pageTitle(): string {
    return this.isHistorique ? 'Historique des affectations' : 'Gestion des affectations';
  }

  private applySection(params: ParamMap): void {
    const raw = params.get('section');
    if (raw !== 'gestion' && raw !== 'historique') {
      void this.router.navigate(['/admin/affectations/gestion']);
      return;
    }
    this.section = raw;
    this.searchControl.setValue('');
    if (this.isGestion) {
      this.loadAffectations();
    } else {
      this.loadHistorique();
    }
  }

  loadUsers(): void {
    this.api.invoke(getAllUsers).subscribe({
      next: (data) => {
        this.utilisateurs = normalizeListResponse<UtilisateurDto>(data);
        this.cdr.markForCheck();
      },
      error: () => (this.utilisateurs = [])
    });
  }

  loadEquipements(): void {
    this.api.invoke(getAll3).subscribe({
      next: (data) => {
        this.equipementsCatalog = normalizeListResponse<EquipementDto>(data);
        this.cdr.markForCheck();
      },
      error: () => (this.equipementsCatalog = [])
    });
    this.rest.getDisponibles().subscribe({
      next: (data) => {
        this.equipementsDisponibles = data ?? [];
        this.cdr.markForCheck();
      },
      error: () => (this.equipementsDisponibles = [])
    });
  }

  loadAffectations(): void {
    this.isLoadingList = true;
    this.api
      .invoke(getAll5)
      .pipe(
        finalize(() => {
          this.isLoadingList = false;
          this.cdr.markForCheck();
        })
      )
      .subscribe({
        next: (data) => {
          this.affectations = normalizeListResponse<AffectationDto>(data);
          this.cdr.markForCheck();
        },
        error: (e) => this.openInfoModal('Erreur', e?.error?.message ?? 'Erreur chargement affectations.')
      });
  }

  loadHistorique(): void {
    this.isLoadingHistory = true;
    this.api
      .invoke(historique1)
      .pipe(
        finalize(() => {
          this.isLoadingHistory = false;
          this.cdr.markForCheck();
        })
      )
      .subscribe({
        next: (data) => {
          this.historiqueAffectations = normalizeListResponse<AffectationDto>(data);
          this.cdr.markForCheck();
        },
        error: (e) => this.openInfoModal('Erreur', e?.error?.message ?? 'Erreur chargement historique affectations.')
      });
  }

  refreshCurrentSection(): void {
    if (this.isGestion) {
      this.loadAffectations();
    } else {
      this.loadHistorique();
    }
  }

  get filteredHistorique(): AffectationDto[] {
    const q = this.searchControl.value.trim().toLowerCase();
    const base = this.historiqueAffectations;
    if (!q) return base;
    return base.filter((a) => {
      return (
        this.userName(a.utilisateurId).toLowerCase().includes(q) ||
        this.equipementName(a.equipementId).toLowerCase().includes(q) ||
        (a.dateDebut ?? '').toLowerCase().includes(q) ||
        (a.dateFin ?? '').toLowerCase().includes(q) ||
        (a.statut ?? '').toLowerCase().includes(q) ||
        String(!!a.archived).includes(q)
      );
    });
  }

  get equipementsPourSelect(): EquipementDto[] {
    const base = this.equipementsDisponibles;
    const eid = this.affectationForm.get('equipementId')?.value as number | null;
    if (eid == null) return base;
    const current = this.equipementsCatalog.find((e) => e.id === eid);
    if (current && !base.some((e) => e.id === current.id)) {
      return [...base, current];
    }
    return base;
  }

  get utilisateursPourSelect(): UtilisateurDto[] {
    const actifs = this.utilisateurs.filter((u) => u.actif !== false);
    const uid = this.affectationForm.get('utilisateurId')?.value as number | null;
    if (uid == null) return actifs;
    const current = this.utilisateurs.find((u) => u.id === uid);
    if (current && current.actif === false && !actifs.some((u) => u.id === current.id)) {
      return [...actifs, current];
    }
    return actifs;
  }

  get dateDebutAffichage(): string {
    const ctrl = this.affectationForm.get('dateDebut')?.value as string | null;
    return ctrl || this.todayIso();
  }

  openCreate(): void {
    this.editingId = null;
    const today = this.todayIso();
    this.affectationForm.reset({ utilisateurId: null, equipementId: null, dateDebut: today, dateFin: null });
    this.lockDateDebut();
    this.showModal = true;
  }

  editAffectation(a: AffectationDto): void {
    this.editingId = a.id ?? null;
    this.affectationForm.patchValue({
      utilisateurId: a.utilisateurId,
      equipementId: a.equipementId,
      dateDebut: a.dateDebut ?? this.todayIso(),
      dateFin: a.dateFin ?? null
    });
    this.lockDateDebut();
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
    this.isSaving = false;
    this.affectationForm.get('dateDebut')?.enable();
  }

  saveAffectation(): void {
    if (this.dateFinBeforeDebut()) {
      this.affectationForm.get('dateFin')?.markAsTouched();
      return;
    }
    if (this.affectationForm.invalid) {
      this.affectationForm.markAllAsTouched();
      return;
    }
    this.isSaving = true;
    const formValue = this.affectationForm.getRawValue();
    const payload: AffectationDto = {
      utilisateurId: formValue.utilisateurId ?? undefined,
      equipementId: formValue.equipementId ?? undefined,
      dateDebut: this.editingId ? formValue.dateDebut : this.todayIso(),
      ...(formValue.dateFin ? { dateFin: formValue.dateFin } : {})
    };
    const req = this.editingId
      ? this.api.invoke(update5, { id: this.editingId, body: payload })
      : this.api.invoke(create5, { body: payload });
    req.subscribe({
      next: () => {
        this.isSaving = false;
        this.showModal = false;
        this.loadEquipements();
        this.loadAffectations();
        if (this.isHistorique) {
          this.loadHistorique();
        }
      },
      error: (e) => {
        this.isSaving = false;
        this.openInfoModal('Erreur', e?.error?.message ?? 'Erreur enregistrement affectation.');
      }
    });
  }

  requestDelete(a: AffectationDto): void {
    if (!a.id) return;
    this.itemToDelete = a;
    this.showDeleteConfirm = true;
  }

  cancelDelete(): void {
    this.showDeleteConfirm = false;
    this.itemToDelete = null;
  }

  confirmDelete(): void {
    const a = this.itemToDelete;
    if (!a?.id) {
      this.cancelDelete();
      return;
    }
    this.isSaving = true;
    this.api.invoke(delete5, { id: a.id }).subscribe({
      next: () => {
        this.isSaving = false;
        this.cancelDelete();
        this.loadEquipements();
        this.loadAffectations();
      },
      error: (e) => {
        this.isSaving = false;
        this.openInfoModal('Erreur', apiErrorMessage(e, 'Erreur suppression affectation.'));
      }
    });
  }

  deleteConfirmMessage(): string {
    const del = this.itemToDelete;
    if (!del) return '';
    return `Etes-vous sur de vouloir supprimer cette affectation (${this.userName(del.utilisateurId)} / ${this.equipementName(del.equipementId)}) ? Cette action est definitive.`;
  }

  userMatricule(id?: number): string {
    if (!id) return '-';
    const u = this.utilisateurs.find((x) => x.id === id);
    return u ? utilisateurMatricule(u) : `#${id}`;
  }

  userName(id?: number): string {
    if (!id) return '-';
    const u = this.utilisateurs.find((x) => x.id === id);
    return u ? utilisateurDisplayName(u) : `#${id}`;
  }

  equipementName(id?: number): string {
    if (!id) return '-';
    return this.equipementsCatalog.find((e) => e.id === id)?.nom ?? `#${id}`;
  }

  equipementOptionLabel(e: EquipementDto): string {
    return equipementLabel(e);
  }

  statutClass = affectationStatusClass;
  archivedClass = archivedBadgeClass;

  private todayIso(): string {
    return new Date().toISOString().slice(0, 10);
  }

  private lockDateDebut(): void {
    this.affectationForm.get('dateDebut')?.disable();
  }

  isInvalid(field: 'utilisateurId' | 'equipementId' | 'dateDebut' | 'dateFin'): boolean {
    const ctrl = this.affectationForm.get(field);
    return !!ctrl && ctrl.invalid && (ctrl.touched || ctrl.dirty);
  }

  dateFinBeforeDebut(): boolean {
    const dd = this.affectationForm.get('dateDebut')?.value as string | null;
    const df = this.affectationForm.get('dateFin')?.value as string | null;
    if (!dd || !df) return false;
    return df < dd;
  }

  closeInfoModal(): void {
    this.modalTitle = '';
    this.modalMessage = '';
  }

  get filteredAffectations(): AffectationDto[] {
    const q = this.searchControl.value.trim().toLowerCase();
    const base = this.affectations;
    if (!q) return base;
    return base.filter((a) => {
      return (
        this.userName(a.utilisateurId).toLowerCase().includes(q) ||
        this.equipementName(a.equipementId).toLowerCase().includes(q) ||
        (a.dateDebut ?? '').toLowerCase().includes(q) ||
        (a.dateFin ?? '').toLowerCase().includes(q) ||
        (a.statut ?? '').toLowerCase().includes(q)
      );
    });
  }

  trackByAffectationId(index: number, a: AffectationDto): number {
    return a.id ?? index;
  }

  private openInfoModal(title: string, message: string): void {
    this.modalTitle = title;
    this.modalMessage = message;
  }
}
