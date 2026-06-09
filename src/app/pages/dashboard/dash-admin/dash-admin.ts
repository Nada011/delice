import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError, finalize } from 'rxjs/operators';
import { NgApexchartsModule } from 'ng-apexcharts';
import { Page } from '../../../components/page/page';
import {
  affectationStatusClass,
  equipementStatusClass,
  roleBadgeClass as resolveRoleBadgeClass
} from '../../../utils/status-badge';
import { Api } from '../../../api/api';
import { getAll5 } from '../../../api/fn/affectation-controller/get-all-5';
import { getAll4 } from '../../../api/fn/categorie-controller/get-all-4';
import { getAll3 } from '../../../api/fn/equipement-controller/get-all-3';
import { getAll as getAllUsers } from '../../../api/fn/utilisateur-controller/get-all';
import { AffectationDto, CategorieDto, EquipementDto, UtilisateurDto } from '../../../api/models';
import {
  filterEquipementsParcInformatique,
  stockPercent,
  stockSummaryByCategorie,
  StockModeleSummary
} from '../../../utils/equipement-stock';
import { isParcInformatiqueCategorie } from '../../../utils/categorie-catalog';
import { DeliceRestService } from '../../../services/delice-rest.service';
import { MaintenanceDto } from '../../../services/delice-rest.types';
import { normalizeListResponse } from '../../../utils/list-response';
import { utilisateurDisplayName } from '../../../utils/utilisateur-display';
import {
  BarChartOptions,
  DASH_LIST_MAX,
  DonutChartOptions,
  LineChartOptions
} from '../dashboard-chart.types';

@Component({
  selector: 'app-dash-admin',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, NgApexchartsModule, Page],
  templateUrl: './dash-admin.html',
  styleUrl: '../dashboard.css'
})
export class DashAdmin implements OnInit {
  readonly searchControl;
  readonly roleFilterControl;
  readonly equipementStatutFilterControl;

  isLoading = false;
  users: UtilisateurDto[] = [];
  equipements: EquipementDto[] = [];
  categories: CategorieDto[] = [];
  affectations: AffectationDto[] = [];
  maintenancesHist: MaintenanceDto[] = [];

  statutChart: DonutChartOptions | null = null;
  categorieChart: BarChartOptions | null = null;
  evolutionChart: LineChartOptions | null = null;

  constructor(
    private readonly api: Api,
    private readonly deliceApi: DeliceRestService,
    private readonly router: Router,
    private readonly cdr: ChangeDetectorRef,
    private readonly fb: FormBuilder
  ) {
    this.searchControl = this.fb.nonNullable.control('');
    this.roleFilterControl = this.fb.nonNullable.control('ALL');
    this.equipementStatutFilterControl = this.fb.nonNullable.control('ALL');
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.isLoading = true;
    forkJoin({
      users: this.api.invoke(getAllUsers).pipe(catchError(() => of([]))),
      equipements: this.api.invoke(getAll3).pipe(catchError(() => of([]))),
      categories: this.api.invoke(getAll4).pipe(catchError(() => of([]))),
      affectations: this.api.invoke(getAll5).pipe(catchError(() => of([]))),
      maintenancesHist: this.deliceApi.getHistoriqueMaintenances().pipe(catchError(() => of([])))
    })
      .pipe(
        finalize(() => {
          this.isLoading = false;
          this.cdr.markForCheck();
        })
      )
      .subscribe({
        next: ({ users, equipements, categories, affectations, maintenancesHist }) => {
          this.users = normalizeListResponse<UtilisateurDto>(users);
          this.equipements = normalizeListResponse<EquipementDto>(equipements);
          this.categories = normalizeListResponse<CategorieDto>(categories);
          this.affectations = normalizeListResponse<AffectationDto>(affectations);
          this.maintenancesHist = maintenancesHist ?? [];
          this.buildCharts();
          this.cdr.markForCheck();
        },
        error: () => {
          this.users = [];
          this.equipements = [];
          this.categories = [];
          this.affectations = [];
          this.maintenancesHist = [];
          this.statutChart = null;
          this.categorieChart = null;
          this.evolutionChart = null;
        }
      });
  }

  private matchesSearch(...parts: (string | number | undefined | null)[]): boolean {
    const q = this.searchControl.value.trim().toLowerCase();
    if (!q) return true;
    return parts.some((p) => String(p ?? '').toLowerCase().includes(q));
  }

  get filteredUsers(): UtilisateurDto[] {
    const roleFilter = this.roleFilterControl.value;
    return this.users.filter((u) => {
      const userRole = (u.role ?? '').toUpperCase();
      const matchesRole = roleFilter === 'ALL' || userRole === roleFilter;
      return (
        matchesRole &&
        this.matchesSearch(
          u.matricule,
          u.prenom,
          u.nom,
          u.email,
          u.role,
          u.actif ? 'actif' : 'archive'
        )
      );
    });
  }

  get filteredEquipements(): EquipementDto[] {
    const statutFilter = this.equipementStatutFilterControl.value;
    return this.equipements.filter((e) => {
      const st = (e.statut ?? '').toUpperCase();
      return (
        (statutFilter === 'ALL' || st === statutFilter) &&
        this.matchesSearch(e.nom, e.statut, e.id, e.categorieId)
      );
    });
  }

  get filteredAffectations(): AffectationDto[] {
    return this.affectations.filter((a) =>
      this.matchesSearch(
        this.resolveUserName(a.utilisateurId),
        this.resolveEquipementName(a.equipementId),
        a.statut,
        a.dateDebut,
        a.dateFin,
        a.id
      )
    );
  }

  get usersPreview(): UtilisateurDto[] {
    return this.filteredUsers.slice(0, DASH_LIST_MAX);
  }

  get equipementsPreview(): EquipementDto[] {
    return this.filteredEquipements.slice(0, DASH_LIST_MAX);
  }

  get affectationsPreview(): AffectationDto[] {
    return this.filteredAffectations.slice(0, DASH_LIST_MAX);
  }

  get totalUsers(): number {
    return this.users.length;
  }

  get activeUsers(): number {
    return this.users.filter((u) => u.actif).length;
  }

  get totalEquipements(): number {
    return this.equipements.length;
  }

  get equipementsActifs(): number {
    return this.equipements.filter((e) => (e.statut ?? '').toUpperCase() === 'ACTIF').length;
  }

  get equipementsEnMaintenance(): number {
    return this.parcEquipements.filter((e) => (e.statut ?? '').toUpperCase() === 'EN_MAINTENANCE').length;
  }

  get affectationsEnCours(): number {
    return this.affectations.length;
  }

  stockPercent = stockPercent;

  get parcEquipements(): EquipementDto[] {
    return filterEquipementsParcInformatique(this.equipements, this.categories);
  }

  get stockSummariesByCategorie() {
    return stockSummaryByCategorie(this.parcEquipements, this.categories);
  }

  topModeles(modeles: StockModeleSummary[], max = 4): StockModeleSummary[] {
    return modeles.slice(0, max);
  }

  extraModelesCount(modeles: StockModeleSummary[], max = 4): number {
    return Math.max(0, modeles.length - max);
  }

  get parcTotals(): { total: number; disponibles: number; affectees: number; maintenance: number } {
    let disponibles = 0;
    let affectees = 0;
    let maintenance = 0;
    for (const e of this.parcEquipements) {
      if (e.statut === 'EN_MAINTENANCE') maintenance++;
      else if (e.utilisateurAffecteId) affectees++;
      else if (e.statut === 'ACTIF') disponibles++;
    }
    return {
      total: this.parcEquipements.length,
      disponibles,
      affectees,
      maintenance
    };
  }

  private buildCharts(): void {
    const parc = this.parcEquipements;
    const actifs = parc.filter((e) => (e.statut ?? '').toUpperCase() === 'ACTIF').length;
    const enMaintenance = parc.filter((e) => (e.statut ?? '').toUpperCase() === 'EN_MAINTENANCE').length;
    const horsService = parc.filter((e) => (e.statut ?? '').toUpperCase() === 'HORS_SERVICE').length;
    const total = parc.length;

    this.statutChart = {
      series: [actifs, enMaintenance, horsService],
      chart: { type: 'donut', height: 280 },
      labels: ['Actifs', 'En maintenance', 'Hors service'],
      colors: ['#10b981', '#f59e0b', '#ef4444'],
      legend: { position: 'bottom' },
      plotOptions: {
        pie: {
          donut: {
            size: '65%',
            labels: {
              show: true,
              total: { show: true, label: 'Total', formatter: () => `${total}` }
            }
          }
        }
      },
      dataLabels: { enabled: true }
    };

    const catNameById = new Map<number, string>();
    for (const c of this.categories) {
      if (c.id != null && isParcInformatiqueCategorie(c.nom)) {
        catNameById.set(c.id, c.nom?.trim() || 'Sans categorie');
      }
    }
    const counts: Record<string, number> = {};
    parc.forEach((e) => {
      const cat =
        e.categorieId != null ? catNameById.get(e.categorieId) ?? 'Autre' : 'Non categorise';
      counts[cat] = (counts[cat] ?? 0) + 1;
    });
    const top5 = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    this.categorieChart = {
      series: [{ name: 'Equipements', data: top5.map(([, count]) => count) }],
      chart: { type: 'bar', height: 280 },
      xaxis: { categories: top5.map(([cat]) => cat) },
      colors: ['#6366f1'],
      plotOptions: { bar: { borderRadius: 6, horizontal: true, barHeight: '60%' } },
      dataLabels: { enabled: true }
    };

    const now = new Date();
    const months: { label: string; year: number; month: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        label: d.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' }),
        year: d.getFullYear(),
        month: d.getMonth()
      });
    }
    const countsEv = months.map((m) =>
      this.maintenancesHist.filter((maint) => {
        const dateStr = maint.dateMaintenance;
        if (!dateStr) return false;
        const d = new Date(dateStr);
        return d.getFullYear() === m.year && d.getMonth() === m.month;
      }).length
    );

    this.evolutionChart = {
      series: [{ name: 'Maintenances', data: countsEv }],
      chart: { type: 'line', height: 280, toolbar: { show: false } },
      xaxis: { categories: months.map((m) => m.label) },
      stroke: { curve: 'smooth', width: 3 },
      colors: ['#3b82f6'],
      dataLabels: { enabled: false },
      markers: { size: 5 }
    };
  }

  resolveUserName(id?: number): string {
    if (!id) return '—';
    const u = this.users.find((x) => x.id === id);
    return u ? utilisateurDisplayName(u) : `#${id}`;
  }

  resolveEquipementName(id?: number): string {
    if (!id) return '—';
    return this.equipements.find((e) => e.id === id)?.nom ?? `#${id}`;
  }

  equipementStatutClass = equipementStatusClass;

  roleBadgeClass(role?: string): string {
    return resolveRoleBadgeClass(role);
  }

  affectationStatutClass = affectationStatusClass;

  goUsers(): void {
    this.router.navigate(['/admin/users']);
  }

  goAffectations(): void {
    this.router.navigate(['/admin/affectations/gestion']);
  }

  goEquipementsGestion(): void {
    this.router.navigate(['/equipements/gestion']);
  }

  userLabel(u: UtilisateurDto): string {
    return utilisateurDisplayName(u);
  }

  trackUser(_i: number, u: UtilisateurDto): number {
    return u.id ?? _i;
  }

  trackEq(_i: number, e: EquipementDto): number {
    return e.id ?? _i;
  }

  trackAff(_i: number, a: AffectationDto): number {
    return a.id ?? _i;
  }
}
