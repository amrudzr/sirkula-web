export type MaterialCategory = 'PET' | 'ALUMINUM' | 'CUP' | 'UNKNOWN';

export interface MaterialInfo {
  category: MaterialCategory;
  name: string;
  description: string;
  color: string;
}

export const MATERIAL_LABELS: Record<MaterialCategory, string> = {
  PET: 'Botol PET',
  ALUMINUM: 'Kaleng Aluminium',
  CUP: 'Plastik Cup',
  UNKNOWN: 'Ditolak',
};
