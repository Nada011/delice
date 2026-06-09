import { Component, Input } from '@angular/core';
import { Sidebar } from '../sidebar/sidebar';
import { Topbar } from '../topbar/topbar';

/** Grille page + sidebar + topbar (sans logique metier). */
@Component({
  selector: 'app-page',
  standalone: true,
  imports: [Sidebar, Topbar],
  templateUrl: './page.html'
})
export class Page {
  @Input() title = '';
}
