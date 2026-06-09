import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { Page } from '../../components/page/page';
import { Api } from '../../api/api';
import { create4 } from '../../api/fn/categorie-controller/create-4';
import { delete4 } from '../../api/fn/categorie-controller/delete-4';
import { getAll4 } from '../../api/fn/categorie-controller/get-all-4';
import { update4 } from '../../api/fn/categorie-controller/update-4';
import { CategorieDto } from '../../api/models';
import { apiErrorMessage } from '../../utils/api-error';
import { normalizeListResponse } from '../../utils/list-response';

@Component({
  selector: 'app-categories',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, Page],
  templateUrl: './categories.html',
  styleUrl: './categories.css'
})
export class Categories implements OnInit {
  categories: CategorieDto[] = [];

  editingId: number | null = null;
  isSaving = false;
  isLoadingList = false;

  showModal = false;
  showDeleteConfirm = false;
  itemToDelete: CategorieDto | null = null;

  modalTitle = '';
  modalMessage = '';

  readonly searchControl;
  readonly categoryForm;

  constructor(
    private readonly fb: FormBuilder,
    private readonly api: Api,
    private readonly router: Router,
    private readonly cdr: ChangeDetectorRef
  ) {
    this.searchControl = this.fb.nonNullable.control('');
    this.categoryForm = this.fb.nonNullable.group({
      nom: ['', Validators.required],
      description: ['']
    });
  }

  ngOnInit(): void {
    this.loadCategories();
  }

  loadCategories(): void {
    this.isLoadingList = true;
    this.api
      .invoke(getAll4)
      .pipe(
        finalize(() => {
          this.isLoadingList = false;
          this.cdr.markForCheck();
        })
      )
      .subscribe({
        next: (data) => {
          this.categories = normalizeListResponse<CategorieDto>(data);
          this.cdr.markForCheck();
        },
        error: (err) => this.openInfoModal('Erreur', err?.error?.message ?? 'Erreur chargement')
      });
  }

  openCreate(): void {
    this.editingId = null;
    this.categoryForm.reset({ nom: '', description: '' });
    this.showModal = true;
  }

  editCategory(c: CategorieDto): void {
    this.editingId = c.id ?? null;

    this.categoryForm.setValue({
      nom: c.nom ?? '',
      description: c.description ?? ''
    });

    this.showModal = true;
  }

  saveCategory(): void {
    if (this.categoryForm.invalid) {
      this.categoryForm.markAllAsTouched();
      return;
    }
    this.isSaving = true;
    const payload = this.categoryForm.getRawValue();
    const request$ = this.editingId
      ? this.api.invoke(update4, { id: this.editingId, body: payload })
      : this.api.invoke(create4, { body: payload });

    request$.subscribe({
      next: () => {
        this.isSaving = false;
        this.showModal = false;
        this.loadCategories();
      },
      error: (err) => {
        this.isSaving = false;
        this.openInfoModal('Erreur', err?.error?.message ?? 'Erreur enregistrement');
      }
    });
  }

  requestDelete(c: CategorieDto): void {
    if (!c.id) return;
    this.itemToDelete = c;
    this.showDeleteConfirm = true;
  }

  cancelDelete(): void {
    this.showDeleteConfirm = false;
    this.itemToDelete = null;
  }

  confirmDelete(): void {
    const c = this.itemToDelete;
    if (!c?.id) {
      this.cancelDelete();
      return;
    }
    this.isSaving = true;
    this.api.invoke(delete4, { id: c.id }).subscribe({
      next: () => {
        this.isSaving = false;
        this.cancelDelete();
        this.loadCategories();
      },
      error: (err) => {
        this.isSaving = false;
        this.openInfoModal('Erreur', apiErrorMessage(err, 'Erreur suppression categorie.'));
      }
    });
  }

  deleteConfirmMessage(): string {
    const nom = this.itemToDelete?.nom ?? '';
    return `Etes-vous sur de vouloir supprimer la categorie « ${nom} » ? Cette action est definitive.`;
  }

  get filteredCategories(): CategorieDto[] {
    const q = this.searchControl.value.trim().toLowerCase();
    if (!q) return this.categories;
    return this.categories.filter(
      (c) =>
        (c.nom ?? '').toLowerCase().includes(q) ||
        (c.description ?? '').toLowerCase().includes(q)
    );
  }

  trackByCategoryId(index: number, c: CategorieDto): number {
    return c.id ?? index;
  }

  isInvalid(field: 'nom' | 'description'): boolean {
    const ctrl = this.categoryForm.get(field);
    return !!ctrl && ctrl.invalid && (ctrl.touched || ctrl.dirty);
  }

  closeModal(): void {
    this.showModal = false;
    this.isSaving = false;
  }

  openInfoModal(title: string, message: string): void {
    this.modalTitle = title;
    this.modalMessage = message;
  }

  closeInfoModal(): void {
    this.modalTitle = '';
    this.modalMessage = '';
  }

}
