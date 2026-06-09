import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, ActivatedRoute, ParamMap } from '@angular/router';
import { forkJoin } from 'rxjs';
import { filter, finalize, map } from 'rxjs/operators';
import { AuthService } from '../../auth.service';
import { Page } from '../../components/page/page';
import { equipementStatusClass, maintenanceStatusClass } from '../../utils/status-badge';
import { Api } from '../../api/api';
import { getAll4 } from '../../api/fn/categorie-controller/get-all-4';
import { create3 } from '../../api/fn/equipement-controller/create-3';
import { delete3 } from '../../api/fn/equipement-controller/delete-3';
import { getAll3 } from '../../api/fn/equipement-controller/get-all-3';
import { update3 } from '../../api/fn/equipement-controller/update-3';
import { CategorieDto, EquipementDto } from '../../api/models';
import { apiErrorMessage } from '../../utils/api-error';
import { normalizeListResponse } from '../../utils/list-response';
import { TYPES_DE_PANNE } from '../../utils/panne-types';
import { equipementAffectationLabel, equipementLabel } from '../../utils/equipement-display';
import { DeliceRestService } from '../../services/delice-rest.service';
import { DemandeEquipementDto, MaintenanceDto } from '../../services/delice-rest.types';

@Component({
  selector: 'app-equipements',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, Page],
  templateUrl: './equipements.html',
  styleUrl: './equipements.css'
})
export class Equipements implements OnInit {
  role = '';
  /** Vue courante: gestion (admin), mes, disponibles, demandes */
  section: 'gestion' | 'mes' | 'disponibles' | 'demandes' = 'mes';
  equipements: EquipementDto[] = [];
  categories: CategorieDto[] = [];
  mesEquipements: EquipementDto[] = [];
  disponibles: EquipementDto[] = [];
  mesDemandes: DemandeEquipementDto[] = [];
  editingId: number | null = null;
  isSaving = false;
  isLoadingList = false;
  isLoadingMes = false;
  isLoadingDispo = false;
  isLoadingDemandes = false;
  showModal = false;
  showDemandeModal = false;
  showDeclareModal = false;
  showDetailModal = false;
  showDeleteConfirm = false;
  itemToDelete: EquipementDto | null = null;
  modalTitle = '';
  modalMessage = '';
  loadingDetail = false;
  detailEquipement: EquipementDto | null = null;
  detailTimeline: MaintenanceDto[] = [];
  readonly searchControl;
  readonly searchMesControl;
  readonly searchDispoControl;
  readonly statutGestionFilter;
  readonly categorieGestionFilter;
  readonly statutMesFilter;
  readonly categorieMesFilter;
  readonly statutDispoFilter;
  readonly categorieDispoFilter;
  readonly equipementForm;
  readonly declareForm;
  readonly demandeForm;
  readonly equipementStatuts = ['ACTIF', 'EN_MAINTENANCE', 'HORS_SERVICE'] as const;
  readonly typesPanne = TYPES_DE_PANNE;

  constructor(
    private readonly fb: FormBuilder,
    private readonly api: Api,
    private readonly rest: DeliceRestService,
    private readonly router: Router,
    private readonly route: ActivatedRoute,
    private readonly authService: AuthService,
    private readonly cdr: ChangeDetectorRef
  ) {
    const today = new Date().toISOString().slice(0, 10);
    this.searchControl = this.fb.nonNullable.control('');
    this.searchMesControl = this.fb.nonNullable.control('');
    this.searchDispoControl = this.fb.nonNullable.control('');
    this.statutGestionFilter = this.fb.nonNullable.control('ALL');
    this.categorieGestionFilter = this.fb.nonNullable.control('ALL');
    this.statutMesFilter = this.fb.nonNullable.control('ALL');
    this.categorieMesFilter = this.fb.nonNullable.control('ALL');
    this.statutDispoFilter = this.fb.nonNullable.control('ACTIF');
    this.categorieDispoFilter = this.fb.nonNullable.control('ALL');
    this.equipementForm = this.fb.nonNullable.group({
      nom: ['', [Validators.required]],
      description: [''],
      statut: ['ACTIF', [Validators.required]],
      dateAjout: [today, [Validators.required]],
      categorieId: [null as number | null],
      quantite: [1, [Validators.required, Validators.min(1)]],
      identifiant: ['']
    });
    this.declareForm = this.fb.nonNullable.group({
      equipementId: [null as number | null, Validators.required],
      type: ['', Validators.required],
      description: ['', Validators.required]
    });
    this.demandeForm = this.fb.nonNullable.group({
      equipementId: [null as number | null, Validators.required],
      message: ['']
    });
  }

  ngOnInit(): void {
    this.role = this.authService.getRole();

    this.route.paramMap
      .pipe(
        map((pm: ParamMap) => pm.get('section')),
        filter((s): s is string => !!s)
      )
      .subscribe((raw) => {
        this.applySectionFromRoute(raw);
        this.cdr.markForCheck();
      });

    this.loadCategories();
    if (this.isAdmin()) {
      this.loadEquipements();
    }
    this.loadMesEquipements();
    this.loadDisponibles();
    this.loadMesDemandes();
  }

  private applySectionFromRoute(raw: string): void {
    const allowed: Array<'gestion' | 'mes' | 'disponibles' | 'demandes'> = [
      'gestion',
      'mes',
      'disponibles',
      'demandes'
    ];
    const key = raw.toLowerCase();
    if (!allowed.includes(key as 'gestion' | 'mes' | 'disponibles' | 'demandes')) {
      void this.router.navigate(['/equipements', 'mes'], { replaceUrl: true });
      return;
    }
    let next = key as 'gestion' | 'mes' | 'disponibles' | 'demandes';
    if (next === 'gestion' && !this.isAdmin()) {
      void this.router.navigate(['/equipements', 'mes'], { replaceUrl: true });
      return;
    }
    this.section = next;
  }

  pageTitle(): string {
    switch (this.section) {
      case 'gestion':
        return 'Gestion du parc';
      case 'mes':
        return 'Mes equipements';
      case 'disponibles':
        return 'Equipements disponibles';
      case 'demandes':
        return 'Mes demandes d\'equipement';
      default:
        return 'Equipements';
    }
  }

  onDetailBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closeDetailModal();
    }
  }

  onEquipementModalBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closeModal();
    }
  }

  loadCategories(): void {
    this.api.invoke(getAll4).subscribe({
      next: (data) => {
        this.categories = normalizeListResponse<CategorieDto>(data);
        this.cdr.markForCheck();
      },
      error: () => (this.categories = [])
    });
  }

  loadEquipements(): void {
    this.isLoadingList = true;
    this.api
      .invoke(getAll3)
      .pipe(
        finalize(() => {
          this.isLoadingList = false;
          this.cdr.markForCheck();
        })
      )
      .subscribe({
        next: (data) => {
          this.equipements = normalizeListResponse<EquipementDto>(data);
          this.cdr.markForCheck();
        },
        error: (e) => this.openInfoModal('Erreur', e?.error?.message ?? 'Erreur chargement equipements.')
      });
  }

  loadMesEquipements(): void {
    this.isLoadingMes = true;
    this.rest
      .getMesEquipements()
      .pipe(
        finalize(() => {
          this.isLoadingMes = false;
          this.cdr.markForCheck();
        })
      )
      .subscribe({
        next: (data) => {
          this.mesEquipements = data ?? [];
          this.cdr.markForCheck();
        },
        error: (e) => this.openInfoModal('Erreur', e?.error?.message ?? 'Erreur chargement mes equipements.')
      });
  }

  loadMesDemandes(): void {
    this.isLoadingDemandes = true;
    this.rest
      .getMesDemandesEquipement()
      .pipe(
        finalize(() => {
          this.isLoadingDemandes = false;
          this.cdr.markForCheck();
        })
      )
      .subscribe({
        next: (data) => {
          this.mesDemandes = data ?? [];
          this.cdr.markForCheck();
        },
        error: (e) => this.openInfoModal('Erreur', e?.error?.message ?? 'Erreur chargement des demandes.')
      });
  }

  loadDisponibles(): void {
    this.isLoadingDispo = true;
    this.rest
      .getDisponibles()
      .pipe(
        finalize(() => {
          this.isLoadingDispo = false;
          this.cdr.markForCheck();
        })
      )
      .subscribe({
        next: (data) => {
          this.disponibles = data ?? [];
          this.cdr.markForCheck();
        },
        error: (e) => this.openInfoModal('Erreur', e?.error?.message ?? 'Erreur chargement equipements disponibles.')
      });
  }

  openCreate(): void {
    if (this.section !== 'gestion') {
      void this.router.navigate(['/equipements', 'gestion']);
    }
    const today = new Date().toISOString().slice(0, 10);
    this.editingId = null;
    this.equipementForm.reset({
      nom: '',
      description: '',
      statut: 'ACTIF',
      dateAjout: today,
      categorieId: null,
      quantite: 1,
      identifiant: ''
    });
    this.showModal = true;
  }

  editEquipement(e: EquipementDto): void {
    if (this.section !== 'gestion') {
      void this.router.navigate(['/equipements', 'gestion']);
    }
    this.editingId = e.id ?? null;
    this.equipementForm.patchValue({
      nom: e.nom ?? '',
      description: e.description ?? '',
      statut: e.statut ?? 'ACTIF',
      dateAjout: e.dateAjout ?? new Date().toISOString().slice(0, 10),
      categorieId: e.categorieId ?? null,
      quantite: 1,
      identifiant: e.identifiant ?? ''
    });
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
    this.isSaving = false;
  }

  openDeclare(): void {
    this.declareForm.reset({ equipementId: null, type: '', description: '' });
    this.showDeclareModal = true;
  }

  openDeclareFor(equipementId?: number): void {
    this.declareForm.reset({ equipementId: equipementId ?? null, type: '', description: '' });
    this.showDeclareModal = true;
  }

  closeDeclareModal(): void {
    this.showDeclareModal = false;
    this.isSaving = false;
  }

  openDemandeFor(equipementId?: number): void {
    this.demandeForm.reset({ equipementId: equipementId ?? null, message: '' });
    this.showDemandeModal = true;
  }

  closeDemandeModal(): void {
    this.showDemandeModal = false;
    this.isSaving = false;
  }

  submitDemande(): void {
    if (this.demandeForm.invalid) {
      this.demandeForm.markAllAsTouched();
      return;
    }
    const payload = this.demandeForm.getRawValue();
    if (payload.equipementId == null) return;
    this.isSaving = true;
    this.rest
      .creerDemandeEquipement({
        equipementId: payload.equipementId,
        message: payload.message?.trim() || undefined
      })
      .pipe(
        finalize(() => {
          this.isSaving = false;
          this.cdr.markForCheck();
        })
      )
      .subscribe({
        next: () => {
          this.closeDemandeModal();
          this.openInfoModal('Succes', 'Votre demande a ete envoyee. Un administrateur va la traiter.');
          this.loadMesDemandes();
          this.loadDisponibles();
        },
        error: (e) => this.openInfoModal('Erreur', e?.error?.message ?? 'Impossible d\'envoyer la demande.')
      });
  }

  canDemanderEquipement(): boolean {
    return this.role === 'UTILISATEUR' || this.role === 'TECHNICIEN';
  }

  canDemanderItem(e: EquipementDto): boolean {
    return this.canDemanderEquipement() && e.statut === 'ACTIF' && !e.utilisateurAffecteId;
  }

  equipementLabel = equipementLabel;
  equipementAffectationLabel = equipementAffectationLabel;

  demandeStatutClass(statut?: string): string {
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

  trackByDemandeId(index: number, d: DemandeEquipementDto): number {
    return d.id ?? index;
  }

  openDetail(e: EquipementDto): void {
    if (!e.id) return;
    this.showDetailModal = true;
    this.loadingDetail = true;
    forkJoin({
      equipement: this.rest.getEquipement(e.id),
      timeline: this.rest.getTimeline(e.id)
    })
      .pipe(
        finalize(() => {
          this.loadingDetail = false;
          this.cdr.markForCheck();
        })
      )
      .subscribe({
        next: ({ equipement, timeline }) => {
          this.detailEquipement = equipement;
          this.detailTimeline = timeline ?? [];
          this.cdr.markForCheck();
        },
        error: (err) => {
          this.detailEquipement = null;
          this.detailTimeline = [];
          this.closeDetailModal();
          this.openInfoModal('Erreur', err?.error?.message ?? 'Impossible de charger les details.');
        }
      });
  }

  closeDetailModal(): void {
    this.showDetailModal = false;
    this.loadingDetail = false;
    this.detailEquipement = null;
    this.detailTimeline = [];
  }

  saveEquipement(): void {
    if (this.equipementForm.invalid) {
      this.equipementForm.markAllAsTouched();
      return;
    }
    this.isSaving = true;
    const formValue = this.equipementForm.getRawValue();
    const payload: EquipementDto = {
      ...formValue,
      categorieId: formValue.categorieId ?? undefined,
      quantite: Math.max(1, Number(formValue.quantite) || 1),
      identifiant: formValue.identifiant?.trim() || undefined
    };
    const req = this.editingId
      ? this.api.invoke(update3, { id: this.editingId, body: payload })
      : this.api.invoke(create3, { body: payload });
    req.subscribe({
      next: () => {
        this.isSaving = false;
        this.showModal = false;
        this.loadEquipements();
      },
      error: (e) => {
        this.isSaving = false;
        this.openInfoModal('Erreur', e?.error?.message ?? 'Erreur enregistrement equipement.');
      }
    });
  }

  submitDeclare(): void {
    if (this.declareForm.invalid) {
      this.declareForm.markAllAsTouched();
      return;
    }
    const payload = this.declareForm.getRawValue();
    if (payload.equipementId == null) return;
    this.isSaving = true;
    this.rest
      .declarePanne({
        equipementId: payload.equipementId,
        type: payload.type,
        description: payload.description
      })
      .pipe(
        finalize(() => {
          this.isSaving = false;
          this.cdr.markForCheck();
        })
      )
      .subscribe({
        next: () => {
          this.closeDeclareModal();
          this.openInfoModal('Succes', 'La demande de maintenance a ete creee.');
          this.refreshUserSections();
        },
        error: (e) => this.openInfoModal('Erreur', e?.error?.message ?? 'Impossible de declarer la panne.')
      });
  }

  requestDelete(e: EquipementDto): void {
    if (!e.id) return;
    this.itemToDelete = e;
    this.showDeleteConfirm = true;
  }

  cancelDelete(): void {
    this.showDeleteConfirm = false;
    this.itemToDelete = null;
  }

  confirmDelete(): void {
    const e = this.itemToDelete;
    if (!e?.id) {
      this.cancelDelete();
      return;
    }
    this.isSaving = true;
    this.api.invoke(delete3, { id: e.id }).subscribe({
      next: () => {
        this.isSaving = false;
        this.cancelDelete();
        this.loadEquipements();
      },
      error: (err) => {
        this.isSaving = false;
        this.openInfoModal('Erreur', apiErrorMessage(err, 'Erreur suppression equipement.'));
      }
    });
  }

  deleteConfirmMessage(): string {
    const nom = this.itemToDelete?.nom ?? '';
    return `Etes-vous sur de vouloir supprimer l'equipement « ${nom} » ? Cette action est definitive.`;
  }

  categorieName(id?: number | null): string {
    if (!id) return '-';
    return this.categories.find((c) => c.id === id)?.nom ?? `#${id}`;
  }

  isInvalid(field: 'nom' | 'description' | 'statut' | 'dateAjout' | 'categorieId' | 'quantite'): boolean {
    const ctrl = this.equipementForm.get(field);
    return !!ctrl && ctrl.invalid && (ctrl.touched || ctrl.dirty);
  }

  refreshUserSections(): void {
    this.loadMesEquipements();
    this.loadDisponibles();
    this.loadMesDemandes();
    if (this.isAdmin()) {
      this.loadEquipements();
    }
  }

  closeInfoModal(): void {
    this.modalTitle = '';
    this.modalMessage = '';
  }

  get filteredEquipements(): EquipementDto[] {
    return this.filterEquipementList(
      this.equipements,
      this.searchControl.value,
      this.statutGestionFilter.value,
      this.categorieGestionFilter.value
    );
  }

  get filteredMesEquipements(): EquipementDto[] {
    return this.filterEquipementList(
      this.mesEquipements,
      this.searchMesControl.value,
      this.statutMesFilter.value,
      this.categorieMesFilter.value
    );
  }

  get filteredDisponibles(): EquipementDto[] {
    return this.filterEquipementList(
      this.disponibles,
      this.searchDispoControl.value,
      this.statutDispoFilter.value,
      this.categorieDispoFilter.value
    );
  }

  private filterEquipementList(
    list: EquipementDto[],
    search: string,
    statutFilter: string,
    categorieFilter: string
  ): EquipementDto[] {
    const q = search.trim().toLowerCase();
    return list.filter((e) => {
      const matchesSearch =
        !q ||
        String(e.id ?? '').includes(q) ||
        (e.identifiant ?? '').toLowerCase().includes(q) ||
        (e.nom ?? '').toLowerCase().includes(q) ||
        (e.utilisateurAffecteMatricule ?? '').toLowerCase().includes(q) ||
        (e.utilisateurAffecteNom ?? '').toLowerCase().includes(q) ||
        (e.description ?? '').toLowerCase().includes(q) ||
        (e.statut ?? '').toLowerCase().includes(q) ||
        this.categorieName(e.categorieId).toLowerCase().includes(q);
      const statut = (e.statut ?? '').toUpperCase();
      const matchesStatut = statutFilter === 'ALL' || statut === statutFilter;
      const matchesCategorie =
        categorieFilter === 'ALL' || String(e.categorieId ?? '') === categorieFilter;
      return matchesSearch && matchesStatut && matchesCategorie;
    });
  }

  isAdmin(): boolean {
    return this.role === 'ADMIN';
  }

  canDeclarePanne(): boolean {
    return this.role === 'UTILISATEUR' || this.role === 'TECHNICIEN' || this.role === 'ADMIN';
  }

  equipementStatutClass = equipementStatusClass;

  maintenanceDotClass(s?: string): string {
    return maintenanceStatusClass(s, false);
  }

  maintenancePillClass(s?: string): string {
    return maintenanceStatusClass(s, true);
  }

  trackByEquipementId(index: number, e: EquipementDto): number {
    return e.id ?? index;
  }

  trackByMaintenanceId(index: number, m: MaintenanceDto): number {
    return m.id ?? index;
  }

  private openInfoModal(title: string, message: string): void {
    this.modalTitle = title;
    this.modalMessage = message;
  }
}
