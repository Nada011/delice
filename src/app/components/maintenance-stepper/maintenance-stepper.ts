import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  MAINTENANCE_WORKFLOW_STEPS,
  maintenanceActiveStepIndex
} from '../../utils/maintenance-workflow';

@Component({
  selector: 'app-maintenance-stepper',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './maintenance-stepper.html',
  styleUrl: './maintenance-stepper.css'
})
export class MaintenanceStepper {
  @Input() statut?: string | null;
  @Input() compact = false;

  readonly steps = MAINTENANCE_WORKFLOW_STEPS;

  get activeIndex(): number {
    return maintenanceActiveStepIndex(this.statut);
  }

  get isAnnulee(): boolean {
    return (this.statut ?? '').toUpperCase() === 'ANNULEE';
  }

  stepClass(index: number): Record<string, boolean> {
    if (this.isAnnulee) {
      return { 'step-item': true, 'step-item--muted': true };
    }
    return {
      'step-item': true,
      'step-item--active': index === this.activeIndex,
      'step-item--muted': index !== this.activeIndex
    };
  }
}
