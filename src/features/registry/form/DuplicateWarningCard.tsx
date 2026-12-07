import { Link } from 'react-router-dom';
import { AlertTriangle, ExternalLink } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { DuplicateMatch } from '@/types/api';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { REGISTRY_BY_TYPE } from '../registryConfig';

interface DuplicateWarningCardProps {
  matches: DuplicateMatch[];
}

export function DuplicateWarningCard({ matches }: DuplicateWarningCardProps) {
  const { t } = useTranslation();
  if (matches.length === 0) return null;

  return (
    <Alert variant="warning">
      <AlertTriangle className="h-4 w-4" />
      <AlertTitle>{t('registry.duplicate.warningTitle')}</AlertTitle>
      <AlertDescription className="space-y-1.5">
        <p>{t('registry.duplicate.warningHint')}</p>
        <ul className="space-y-1">
          {matches.map((match) => {
            const slug = REGISTRY_BY_TYPE[match.type]?.slug ?? 'masjids';
            return (
              <li key={match.id}>
                <Link
                  to={`/registry/${slug}/${match.id}`}
                  target="_blank"
                  className="inline-flex items-center gap-1 font-medium underline underline-offset-2"
                >
                  <span>{match.nameAm}</span>
                  {match.subCityNameAm && (
                    <span className="text-xs opacity-80">({match.subCityNameAm})</span>
                  )}
                  <ExternalLink className="h-3 w-3" />
                </Link>
              </li>
            );
          })}
        </ul>
      </AlertDescription>
    </Alert>
  );
}
