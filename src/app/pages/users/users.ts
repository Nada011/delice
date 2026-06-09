import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { Page } from '../../components/page/page';
import {
  roleBadgeClass as resolveRoleBadgeClass,
  userActiveBadgeClass as resolveUserActiveBadgeClass
} from '../../utils/status-badge';
import { Api } from '../../api/api';
import { archive } from '../../api/fn/utilisateur-controller/archive';
import { create } from '../../api/fn/utilisateur-controller/create';
import { dearchive } from '../../api/fn/utilisateur-controller/dearchive';
import { getAll } from '../../api/fn/utilisateur-controller/get-all';
import { getById } from '../../api/fn/utilisateur-controller/get-by-id';
import { update } from '../../api/fn/utilisateur-controller/update';
import { UtilisateurDto } from '../../api/models';
import { normalizeListResponse } from '../../utils/list-response';
import { nameInitials, utilisateurDisplayName, utilisateurInitials } from '../../utils/utilisateur-display';
import { DEPARTEMENTS, getPostesForDepartement } from '../../utils/org-structure';
import {
  utilisateurApiPayload,
  utilisateurFormValues,
  UtilisateurWritePayload
} from '../../utils/utilisateur-form';
import { MATRICULE_ERROR_MSG, MATRICULE_PATTERN } from '../../utils/matricule';

type UserDto = UtilisateurDto;

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, Page],
  templateUrl: './users.html',
  styleUrl: './users.css',
})
export class Users implements OnInit {
  users: UserDto[] = [];
  editingId: number | null = null;
  /** Email conserve a la modification (lecture seule cote UI). */
  editingEmailOriginal: string | null = null;
  editingMatriculeOriginal: string | null = null;
  isSaving = false;
  isLoadingUserForm = false;
  showDetailModal = false;
  detailUser: UserDto | null = null;
  showUserModal = false;
  modalMode: 'create' | 'edit' = 'create';
  modalTitle = '';
  modalMessage = '';
  isLoadingList = false;
  showArchiveConfirm = false;
  pendingArchiveUser: UserDto | null = null;

  readonly userForm;
  readonly searchControl;
  readonly roleFilterControl;
  readonly statusFilterControl;

  constructor(
    private readonly fb: FormBuilder,
    private readonly api: Api,
    private readonly router: Router,
    private readonly cdr: ChangeDetectorRef
  ) {
    this.userForm = this.fb.nonNullable.group({
      matricule: ['', [Validators.required, Validators.pattern(MATRICULE_PATTERN)]],
      prenom: [''],
      nom: [''],
      dateNaissance: [''],
      departement: [''],
      poste: [''],
      email: ['', [Validators.required, Validators.email]],
      role: ['UTILISATEUR', [Validators.required]],
      motDePasse: [''],
      confirmationMotDePasse: ['']
    });
    this.searchControl = this.fb.nonNullable.control('');
    this.roleFilterControl = this.fb.nonNullable.control('ALL');
    this.statusFilterControl = this.fb.nonNullable.control('ALL');
  }

  readonly departements = DEPARTEMENTS;

  ngOnInit(): void {
    this.loadUsers();

    const initialDep = (this.userForm.get('departement')?.value ?? '').trim();
    if (!initialDep) {
      this.userForm.get('poste')?.disable({ emitEvent: false });
    }

    this.userForm.get('departement')?.valueChanges.subscribe((dep) => {
      const posteCtrl = this.userForm.get('poste');
      const poste = (posteCtrl?.value ?? '').trim();
      const cleanDep = (dep ?? '').trim();
      const allowed = getPostesForDepartement(cleanDep);

      if (cleanDep) {
        posteCtrl?.enable({ emitEvent: false });
      } else {
        posteCtrl?.disable({ emitEvent: false });
      }

      if (poste && allowed.length > 0 && !allowed.includes(poste)) {
        this.userForm.patchValue({ poste: '' }, { emitEvent: false });
      }
    });
  }

  get departementOptions(): string[] {
    const current = (this.userForm.get('departement')?.value ?? '').trim();
    if (current && !DEPARTEMENTS.includes(current as (typeof DEPARTEMENTS)[number])) {
      return [current, ...DEPARTEMENTS];
    }
    return [...DEPARTEMENTS];
  }

  get availablePostes(): string[] {
    const dep = (this.userForm.get('departement')?.value ?? '').trim();
    const base = getPostesForDepartement(dep);
    const current = (this.userForm.get('poste')?.value ?? '').trim();
    if (current && !base.includes(current)) {
      return [current, ...base];
    }
    return base;
  }

  get isEditMode(): boolean {
    return this.modalMode === 'edit';
  }

  onUserModalBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closeUserModal();
    }
  }

  loadUsers(): void {
    this.isLoadingList = true;
    this.api
      .invoke(getAll)
      .pipe(
        finalize(() => {
          this.isLoadingList = false;
          this.cdr.markForCheck();
        })
      )
      .subscribe({
        next: (data) => {
          this.users = normalizeListResponse<UserDto>(data);
          this.cdr.markForCheck();
        },
        error: (e) =>
          this.openModal('Erreur', e?.error?.message ?? 'Erreur chargement utilisateurs.')
      });
  }

  openDetail(u: UserDto): void {
    this.detailUser = u;
    this.showDetailModal = true;
  }

  closeDetailModal(): void {
    this.showDetailModal = false;
    this.detailUser = null;
  }

  onDetailBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closeDetailModal();
    }
  }

  editUser(u: UserDto): void {
    if (!u.id) return;
    this.modalMode = 'edit';
    this.editingId = u.id;
    this.editingEmailOriginal = (u.email ?? '').trim() || null;
    this.editingMatriculeOriginal = (u.matricule ?? '').trim() || null;
    this.showUserModal = true;
    this.isLoadingUserForm = true;
    this.setEditLockedFields(true);
    this.fillUserForm(u);
    this.api.invoke(getById, { id: u.id }).subscribe({
      next: (data) => {
        this.editingEmailOriginal = (data.email ?? '').trim() || this.editingEmailOriginal;
        this.editingMatriculeOriginal = (data.matricule ?? '').trim() || this.editingMatriculeOriginal;
        this.fillUserForm(data);
        this.isLoadingUserForm = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.isLoadingUserForm = false;
        this.cdr.markForCheck();
      }
    });
  }

  private fillUserForm(u: UserDto): void {
    const dep = (u.departement ?? '').trim();
    const posteCtrl = this.userForm.get('poste');
    if (dep) {
      posteCtrl?.enable({ emitEvent: false });
    } else {
      posteCtrl?.disable({ emitEvent: false });
    }
    this.userForm.patchValue(utilisateurFormValues(u), { emitEvent: false });
    this.userForm.markAsPristine();
  }

  private setEditLockedFields(locked: boolean): void {
    for (const name of ['matricule', 'email'] as const) {
      const ctrl = this.userForm.get(name);
      if (!ctrl) continue;
      if (locked) {
        ctrl.disable({ emitEvent: false });
      } else {
        ctrl.enable({ emitEvent: false });
      }
    }
  }

  openCreate(): void {
    this.modalMode = 'create';
    this.showUserModal = true;
    this.resetForm();
  }

  closeUserModal(): void {
    this.showUserModal = false;
    this.isSaving = false;
    this.isLoadingUserForm = false;
    this.resetForm();
  }

  resetForm(): void {
    this.editingId = null;
    this.editingEmailOriginal = null;
    this.editingMatriculeOriginal = null;
    this.setEditLockedFields(false);
    this.userForm.reset({
      matricule: '',
      prenom: '',
      nom: '',
      dateNaissance: '',
      departement: '',
      poste: '',
      email: '',
      role: 'UTILISATEUR',
      motDePasse: '',
      confirmationMotDePasse: ''
    });
    this.userForm.get('poste')?.disable({ emitEvent: false });
  }

  saveUser(): void {
    if (this.userForm.invalid) {
      this.userForm.markAllAsTouched();
      if (this.userForm.get('matricule')?.invalid) {
        this.openModal('Validation', MATRICULE_ERROR_MSG);
      }
      return;
    }

    const raw = this.userForm.getRawValue();
    if (this.isDuplicateMatricule(raw.matricule, this.editingId ?? undefined)) {
      this.openModal('Validation', 'Matricule deja utilise.');
      return;
    }
    if (!this.editingId && this.isDuplicateEmail(raw.email, undefined)) {
      this.openModal('Validation', 'Email deja utilise.');
      return;
    }
    if (!this.editingId) {
      if (!raw.motDePasse || raw.motDePasse.length < 8) {
        this.openModal('Validation', 'Mot de passe requis (minimum 8 caracteres).');
        return;
      }
      if (raw.motDePasse !== raw.confirmationMotDePasse) {
        this.openModal('Validation', 'La confirmation du mot de passe est invalide.');
        return;
      }
    }

    const apiPayload = utilisateurApiPayload(raw, {
      isEdit: !!this.editingId,
      emailReadonly: this.editingEmailOriginal ?? undefined,
      matriculeReadonly: this.editingMatriculeOriginal ?? undefined
    });

    this.isSaving = true;
    const req = this.editingId
      ? this.api.invoke(update, { id: this.editingId, body: apiPayload })
      : this.api.invoke(create, { body: apiPayload as UtilisateurWritePayload });

    req.subscribe({
      next: () => {
        this.isSaving = false;
        this.showUserModal = false;
        this.resetForm();
        this.loadUsers();
      },
      error: (e) => {
        this.isSaving = false;
        if (e?.status === 403) {
          this.openModal('Acces refuse', "Vous n'avez pas l'autorisation pour cette action.");
          return;
        }
        this.openModal('Erreur', e?.error?.message ?? 'Erreur enregistrement utilisateur.');
      }
    });
  }

  requestArchiveChange(u: UserDto): void {
    if (!u.id) return;
    this.pendingArchiveUser = u;
    this.showArchiveConfirm = true;
  }

  cancelArchiveConfirm(): void {
    this.showArchiveConfirm = false;
    this.pendingArchiveUser = null;
  }

  confirmArchiveChange(): void {
    const u = this.pendingArchiveUser;
    if (!u?.id) {
      this.cancelArchiveConfirm();
      return;
    }
    this.isSaving = true;
    const request$ = u.actif
      ? this.api.invoke(archive, { id: u.id })
      : this.api.invoke(dearchive, { id: u.id });
    request$.subscribe({
      next: () => {
        this.isSaving = false;
        this.cancelArchiveConfirm();
        this.loadUsers();
      },
      error: () => {
        this.isSaving = false;
        this.openModal('Erreur', 'Erreur archive/desarchive.');
      }
    });
  }

  archiveConfirmTitle(): string {
    return this.pendingArchiveUser?.actif ? 'Archiver le compte' : 'Reactiver le compte';
  }

  displayName(u: UserDto): string {
    return utilisateurDisplayName(u);
  }

  modalInitials(): string {
    const v = this.userForm.getRawValue();
    return nameInitials(v.prenom, v.nom, this.modalMode === 'create' ? '+' : '?');
  }

  detailUserInitials(): string {
    return this.detailUser ? utilisateurInitials(this.detailUser) : '?';
  }

  archiveConfirmMessage(): string {
    const name = this.pendingArchiveUser ? utilisateurDisplayName(this.pendingArchiveUser) : '';
    return this.pendingArchiveUser?.actif
      ? `Etes-vous sur de vouloir archiver « ${name} » ? Le compte ne pourra plus se connecter.`
      : `Etes-vous sur de vouloir reactiver « ${name} » ?`;
  }

  isInvalid(field: 'matricule' | 'email' | 'role' | 'motDePasse' | 'confirmationMotDePasse'): boolean {
    const c = this.userForm.get(field);
    return !!c && c.invalid && (c.touched || c.dirty);
  }

  goBack(): void {
    this.router.navigate(['/login']);
  }

  get filteredUsers(): UserDto[] {
    const q = this.searchControl.value.trim().toLowerCase();
    const roleFilter = this.roleFilterControl.value;
    const statusFilter = this.statusFilterControl.value;

    return this.safeUsers.filter((u) => {
      const matchesSearch =
        !q ||
        (u.matricule ?? '').toLowerCase().includes(q) ||
        (u.email ?? '').toLowerCase().includes(q) ||
        (u.role ?? '').toLowerCase().includes(q) ||
        (u.prenom ?? '').toLowerCase().includes(q) ||
        (u.nom ?? '').toLowerCase().includes(q) ||
        (u.departement ?? '').toLowerCase().includes(q) ||
        (u.poste ?? '').toLowerCase().includes(q) ||
        this.displayName(u).toLowerCase().includes(q);
      const userRole = (u.role ?? '').toUpperCase();
      const matchesRole = roleFilter === 'ALL' || userRole === roleFilter;
      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ACTIVE' && u.actif) ||
        (statusFilter === 'ARCHIVED' && !u.actif);

      return matchesSearch && matchesRole && matchesStatus;
    });
  }

  roleBadgeClass(role?: string): string {
    return resolveRoleBadgeClass(role);
  }

  userActiveBadgeClass(actif?: boolean): string {
    return resolveUserActiveBadgeClass(actif);
  }

  get totalUsers(): number {
    return this.safeUsers.length;
  }

  get activeUsers(): number {
    return this.safeUsers.filter((u) => u.actif).length;
  }

  get adminUsers(): number {
    return this.safeUsers.filter((u) => (u.role ?? '').toUpperCase() === 'ADMIN').length;
  }

  get archivedUsers(): number {
    return this.safeUsers.filter((u) => !u.actif).length;
  }

  trackByUserId(index: number, user: UserDto): number {
    return user.id ?? index;
  }

  closeInfoModal(): void {
    this.modalTitle = '';
    this.modalMessage = '';
  }

  private openModal(title: string, message: string): void {
    this.modalTitle = title;
    this.modalMessage = message;
  }

  private get safeUsers(): UserDto[] {
    return Array.isArray(this.users) ? this.users : [];
  }

  private isDuplicateEmail(value: string, currentId?: number): boolean {
    const needle = value.trim().toLowerCase();
    return this.safeUsers.some(
      (u) => (u.email ?? '').trim().toLowerCase() === needle && (currentId == null || u.id !== currentId)
    );
  }

  private isDuplicateMatricule(value: string, currentId?: number): boolean {
    const needle = value?.trim().toLowerCase();
    if (!needle) return false;
    return this.safeUsers.some(
      (u) => (u.matricule ?? '').trim().toLowerCase() === needle && (currentId == null || u.id !== currentId)
    );
  }
}
