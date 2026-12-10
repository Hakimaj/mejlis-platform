import type { Document, DocumentKind } from '@/types';
import { institutions } from './institutions';

const KINDS: DocumentKind[] = ['deed_map', 'photo', 'letter', 'other'];
const FILE_NAMES: Record<DocumentKind, string> = {
  deed_map: 'የመሬት-ካርታ.pdf',
  photo: 'የመስጊድ-ፎቶ.jpg',
  letter: 'የድጋፍ-ደብዳቤ.pdf',
  other: 'ተጨማሪ-ሰነድ.pdf',
};

export const documents: Document[] = institutions.slice(0, 22).map((institution, index) => {
  const kind = KINDS[index % 4];
  return {
    id: `doc-${String(index + 1).padStart(3, '0')}`,
    institutionId: institution.id,
    kind,
    fileName: FILE_NAMES[kind],
    url: `/mock/documents/${institution.id}-${kind}.pdf`,
    uploadedAt: new Date(Date.now() - (index + 1) * 3 * 86_400_000).toISOString(),
    uploadedBy: index % 2 === 0 ? 'u-zone' : 'u-super',
    verified: index % 5 !== 0,
  };
});
