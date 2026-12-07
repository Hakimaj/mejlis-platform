import type { LucideIcon } from 'lucide-react';
import {
  BookOpen,
  Building2,
  Handshake,
  HeartHandshake,
  LandPlot,
  School,
  Store,
} from 'lucide-react';
import type { InstitutionType } from '@/types';

export type RegistrySlug =
  | 'masjids'
  | 'madrasas'
  | 'harimas'
  | 'iddirs'
  | 'schools'
  | 'charities'
  | 'income-properties';

export interface RegistryTypeConfig {
  type: InstitutionType;
  slug: RegistrySlug;
  navKey: string;
  singularKey: string;
  icon: LucideIcon;
  supportsParent: boolean;
  specificSection: 'none' | 'school' | 'charity' | 'income_property';
}

export const REGISTRY_CONFIGS: Record<RegistrySlug, RegistryTypeConfig> = {
  masjids: {
    type: 'masjid',
    slug: 'masjids',
    navKey: 'nav.items.masjids',
    singularKey: 'registry.types.masjid',
    icon: Building2,
    supportsParent: false,
    specificSection: 'none',
  },
  madrasas: {
    type: 'madrasa',
    slug: 'madrasas',
    navKey: 'nav.items.madrasas',
    singularKey: 'registry.types.madrasa',
    icon: BookOpen,
    supportsParent: true,
    specificSection: 'none',
  },
  harimas: {
    type: 'harima',
    slug: 'harimas',
    navKey: 'nav.items.harimas',
    singularKey: 'registry.types.harima',
    icon: LandPlot,
    supportsParent: true,
    specificSection: 'none',
  },
  iddirs: {
    type: 'iddir',
    slug: 'iddirs',
    navKey: 'nav.items.iddirs',
    singularKey: 'registry.types.iddir',
    icon: Handshake,
    supportsParent: true,
    specificSection: 'none',
  },
  schools: {
    type: 'school',
    slug: 'schools',
    navKey: 'nav.items.schools',
    singularKey: 'registry.types.school',
    icon: School,
    supportsParent: false,
    specificSection: 'school',
  },
  charities: {
    type: 'charity',
    slug: 'charities',
    navKey: 'nav.items.charities',
    singularKey: 'registry.types.charity',
    icon: HeartHandshake,
    supportsParent: false,
    specificSection: 'charity',
  },
  'income-properties': {
    type: 'income_property',
    slug: 'income-properties',
    navKey: 'nav.items.incomeProperties',
    singularKey: 'registry.types.income_property',
    icon: Store,
    supportsParent: true,
    specificSection: 'income_property',
  },
};

export const REGISTRY_BY_TYPE: Record<InstitutionType, RegistryTypeConfig> = {
  masjid: REGISTRY_CONFIGS.masjids,
  madrasa: REGISTRY_CONFIGS.madrasas,
  harima: REGISTRY_CONFIGS.harimas,
  iddir: REGISTRY_CONFIGS.iddirs,
  school: REGISTRY_CONFIGS.schools,
  charity: REGISTRY_CONFIGS.charities,
  income_property: REGISTRY_CONFIGS['income-properties'],
};

export function getRegistryConfig(slug?: string): RegistryTypeConfig | null {
  if (!slug) return null;
  return REGISTRY_CONFIGS[slug as RegistrySlug] ?? null;
}
