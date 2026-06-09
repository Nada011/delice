import { CategorieDto, EquipementDto } from '../api/models';
import { categorieIcon, isParcInformatiqueCategorie } from './categorie-catalog';

export interface StockModeleSummary {
  nom: string;
  total: number;
  disponibles: number;
  affectees: number;
  maintenance: number;
}

export interface StockCategorieSummary {
  categorieId?: number;
  categorieNom: string;
  icon: string;
  total: number;
  disponibles: number;
  affectees: number;
  maintenance: number;
  modeles: StockModeleSummary[];
}

function unitCounts(e: EquipementDto): { dispo: boolean; affectee: boolean; maintenance: boolean } {
  const maintenance = e.statut === 'EN_MAINTENANCE';
  const affectee = !!e.utilisateurAffecteId && !maintenance;
  const dispo = e.statut === 'ACTIF' && !e.utilisateurAffecteId;
  return { dispo, affectee, maintenance };
}

export function filterEquipementsParcInformatique(
  list: EquipementDto[],
  categories: CategorieDto[]
): EquipementDto[] {
  const excludedCatIds = new Set<number>();
  for (const c of categories) {
    if (c.id != null && !isParcInformatiqueCategorie(c.nom)) {
      excludedCatIds.add(c.id);
    }
  }
  return list.filter((e) => e.categorieId == null || !excludedCatIds.has(e.categorieId));
}

export function stockSummaryByCategorie(
  list: EquipementDto[],
  categories: CategorieDto[]
): StockCategorieSummary[] {
  const catNameById = new Map<number, string>();
  for (const c of categories) {
    if (c.id != null && isParcInformatiqueCategorie(c.nom)) {
      catNameById.set(c.id, c.nom?.trim() || 'Sans categorie');
    }
  }

  const byCat = new Map<
    string,
    {
      categorieId?: number;
      categorieNom: string;
      total: number;
      disponibles: number;
      affectees: number;
      maintenance: number;
      modeles: Map<string, StockModeleSummary>;
    }
  >();

  for (const e of list) {
    const catId = e.categorieId;
    if (catId != null && !catNameById.has(catId)) continue;
    const catNom = catId != null ? catNameById.get(catId) ?? 'Autre' : 'Sans categorie';
    const catKey = catId != null ? `id:${catId}` : 'none';

    const bucket =
      byCat.get(catKey) ??
      (() => {
        const b = {
          categorieId: catId,
          categorieNom: catNom,
          total: 0,
          disponibles: 0,
          affectees: 0,
          maintenance: 0,
          modeles: new Map<string, StockModeleSummary>()
        };
        byCat.set(catKey, b);
        return b;
      })();

    bucket.total++;
    const u = unitCounts(e);
    if (u.dispo) bucket.disponibles++;
    if (u.affectee) bucket.affectees++;
    if (u.maintenance) bucket.maintenance++;

    const modeleNom = e.nom?.trim() || 'Sans modele';
    const m =
      bucket.modeles.get(modeleNom) ??
      (() => {
        const row: StockModeleSummary = {
          nom: modeleNom,
          total: 0,
          disponibles: 0,
          affectees: 0,
          maintenance: 0
        };
        bucket.modeles.set(modeleNom, row);
        return row;
      })();
    m.total++;
    if (u.dispo) m.disponibles++;
    if (u.affectee) m.affectees++;
    if (u.maintenance) m.maintenance++;
  }

  return Array.from(byCat.values())
    .map((b) => ({
      categorieId: b.categorieId,
      categorieNom: b.categorieNom,
      icon: categorieIcon(b.categorieNom),
      total: b.total,
      disponibles: b.disponibles,
      affectees: b.affectees,
      maintenance: b.maintenance,
      modeles: Array.from(b.modeles.values()).sort((a, b) => a.nom.localeCompare(b.nom))
    }))
    .sort((a, b) => a.categorieNom.localeCompare(b.categorieNom));
}

export function stockPercent(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((part / total) * 100);
}

export function equipementStockLabel(e?: EquipementDto | null): string {
  return e?.identifiant ?? '—';
}
