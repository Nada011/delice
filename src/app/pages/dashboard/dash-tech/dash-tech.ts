import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError, finalize } from 'rxjs/operators';
import { NgApexchartsModule } from 'ng-apexcharts';
import { Page } from '../../../components/page/page';
import { MaintenanceStepper } from '../../../components/maintenance-stepper/maintenance-stepper';
import { equipementStatusClass, maintenanceStatusClass } from '../../../utils/status-badge';
import { maintenanceStatutLabel } from '../../../utils/maintenance-workflow';
import { DeliceRestService } from '../../../services/delice-rest.service';
import { EquipementDto, MaintenanceDto } from '../../../services/delice-rest.types';
import {
  BarChartOptions,
  DonutChartOptions
} from '../dashboard-chart.types';

@Component({
  selector: 'app-dash-tech',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, NgApexchartsModule, Page, MaintenanceStepper],
  templateUrl: './dash-tech.html',
  styleUrls: ['../dashboard.css', '../../maintenances/maintenances.css']
})
export class DashTech implements OnInit {
  readonly searchControl;
  readonly maintenanceStatutFilterControl;

  isLoading = false;
  fileAttente: MaintenanceDto[] = [];
  toutesMaintenances: MaintenanceDto[] = [];

  techStatutChart: DonutChartOptions | null = null;
  techTypeChart: BarChartOptions | null = null;

  showDetailModal = false;
  detailEquipement: EquipementDto | null = null;
  detailTimeline: MaintenanceDto[] = [];
  detailFocus: MaintenanceDto | null = null;
  loadingDetail = false;
  actionLoading = false;
  modalTitle = '';
  modalMessage = '';

  constructor(
    private readonly deliceApi: DeliceRestService,
    private readonly route: ActivatedRoute,
    private readonly cdr: ChangeDetectorRef,
    private readonly fb: FormBuilder
  ) {
    this.searchControl = this.fb.nonNullable.control('');
    this.maintenanceStatutFilterControl = this.fb.nonNullable.control('ALL');
  }

  ngOnInit(): void {
    this.load();
    this.route.fragment.subscribe((f) => this.scrollToSection(f));
  }

  private scrollToSection(fragment: string | null): void {
    if (!fragment) return;
    queueMicrotask(() => {
      document.getElementById(fragment)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  load(): void {
    this.isLoading = true;
    forkJoin({
      file: this.deliceApi.getMaintenancesEnAttente().pipe(catchError(() => of([]))),
      liste: this.deliceApi.getAllMaintenances().pipe(catchError(() => of([])))
    })
      .pipe(
        finalize(() => {
          this.isLoading = false;
          this.cdr.markForCheck();
        })
      )
      .subscribe({
        next: ({ file, liste }) => {
          this.fileAttente = file ?? [];
          this.toutesMaintenances = liste ?? [];
          this.buildCharts();
          this.cdr.markForCheck();
        },
        error: () => {
          this.fileAttente = [];
          this.toutesMaintenances = [];
          this.techStatutChart = null;
          this.techTypeChart = null;
        }
      });
  }

  private matchesSearch(...parts: (string | number | undefined | null)[]): boolean {
    const q = this.searchControl.value.trim().toLowerCase();
    if (!q) return true;
    return parts.some((p) => String(p ?? '').toLowerCase().includes(q));
  }

  private filterMaintenances(list: MaintenanceDto[]): MaintenanceDto[] {
    const statutFilter = this.maintenanceStatutFilterControl.value;
    return list.filter((m) => {
      const st = (m.statutMaintenance ?? '').toUpperCase();
      const matchesStatut = statutFilter === 'ALL' || st === statutFilter;
      const matchesSearch = this.matchesSearch(
        m.id,
        m.equipementId,
        m.description,
        m.type,
        m.statutMaintenance,
        m.dateMaintenance
      );
      return matchesStatut && matchesSearch;
    });
  }

  get filteredFileAttente(): MaintenanceDto[] {
    return this.filterMaintenances(this.fileAttente);
  }

  get filteredMaintenances(): MaintenanceDto[] {
    return this.filterMaintenances(this.toutesMaintenances);
  }

  get techSignalees(): number {
    return this.toutesMaintenances.filter((m) => (m.statutMaintenance ?? '').toUpperCase() === 'SIGNALEE')
      .length;
  }

  get techEnCours(): number {
    return this.toutesMaintenances.filter((m) => (m.statutMaintenance ?? '').toUpperCase() === 'EN_COURS')
      .length;
  }

  private buildCharts(): void {
    const all = [...this.fileAttente, ...this.toutesMaintenances];
    const signalees = all.filter((m) => (m.statutMaintenance ?? '').toUpperCase() === 'SIGNALEE').length;
    const enCours = all.filter((m) => (m.statutMaintenance ?? '').toUpperCase() === 'EN_COURS').length;
    const terminees = all.filter((m) => (m.statutMaintenance ?? '').toUpperCase() === 'TERMINEE').length;
    const autres = Math.max(0, all.length - signalees - enCours - terminees);

    this.techStatutChart = {
      series: [signalees, enCours, terminees, autres],
      chart: { type: 'donut', height: 280 },
      labels: ['Signalees', 'En cours', 'Terminees', 'Autres'],
      colors: ['#f59e0b', '#3b82f6', '#10b981', '#94a3b8'],
      legend: { position: 'bottom' },
      plotOptions: { pie: { donut: { size: '60%' } } },
      dataLabels: { enabled: true }
    };

    const typeCounts: Record<string, number> = {};
    all.forEach((m) => {
      const t = (m.type ?? 'Non renseigne').trim() || 'Non renseigne';
      typeCounts[t] = (typeCounts[t] ?? 0) + 1;
    });
    const topTypes = Object.entries(typeCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    this.techTypeChart = {
      series: [{ name: 'Interventions', data: topTypes.map(([, c]) => c) }],
      chart: { type: 'bar', height: 280 },
      xaxis: { categories: topTypes.map(([t]) => t) },
      colors: ['#6366f1'],
      plotOptions: { bar: { borderRadius: 6, columnWidth: '55%' } },
      dataLabels: { enabled: true }
    };
  }

  prendre(m: MaintenanceDto): void {
    if (!m.id) return;
    this.actionLoading = true;
    this.deliceApi.prendreEnCharge(m.id).subscribe({
      next: (updated) => {
        this.actionLoading = false;
        if (updated?.id && this.detailFocus?.id === updated.id) {
          this.detailFocus = { ...this.detailFocus, ...updated };
        }
        this.load();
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
    this.deliceApi.cloturerMaintenance(m.id).subscribe({
      next: (updated) => {
        this.actionLoading = false;
        if (updated?.id && this.detailFocus?.id === updated.id) {
          this.detailFocus = { ...this.detailFocus, ...updated };
        }
        this.load();
      },
      error: (e) => {
        this.actionLoading = false;
        this.toast('Erreur', e?.error?.message ?? 'Cloture impossible');
      }
    });
  }

  openDetail(m: MaintenanceDto): void {
    const eid = m.equipementId;
    if (eid == null) return;
    this.detailFocus = m;
    this.loadingDetail = true;
    this.showDetailModal = true;
    forkJoin({
      eq: this.deliceApi.getEquipement(eid),
      tl: this.deliceApi.getTimeline(eid)
    }).subscribe({
      next: ({ eq, tl }) => {
        this.detailEquipement = eq;
        this.detailTimeline = tl ?? [];
        const fresh = this.detailTimeline.find((x) => x.id === m.id);
        if (fresh) this.detailFocus = fresh;
        this.loadingDetail = false;
        this.cdr.markForCheck();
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

  maintenanceStatutClass = maintenanceStatusClass;
  equipementStatutClass = equipementStatusClass;
  maintenanceStatutLabel = maintenanceStatutLabel;

  canPrendre(m: MaintenanceDto): boolean {
    return m.statutMaintenance === 'SIGNALEE' && !m.archived;
  }

  canCloturer(m: MaintenanceDto): boolean {
    return m.statutMaintenance === 'EN_COURS' && !m.archived;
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
