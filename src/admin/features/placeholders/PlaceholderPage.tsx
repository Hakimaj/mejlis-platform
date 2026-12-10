import { useMatches } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { Blocks, MoveLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { adminPath } from '@/lib/admin-path';

interface PlaceholderHandle {
  titleKey?: string;
}

export default function PlaceholderPage() {
  const { t } = useTranslation();
  const matches = useMatches() as Array<{ handle?: PlaceholderHandle }>;
  const handle = [...matches].reverse().find((match) => match.handle?.titleKey)?.handle;
  const title = handle?.titleKey ? t(handle.titleKey) : t('placeholders.comingSoon');

  return (
    <div>
      <PageHeader
        title={title}
        badge={<Badge variant="gold">{t('placeholders.phase')}</Badge>}
      />
      <Card className="p-4 sm:p-8">
        <EmptyState
          icon={Blocks}
          title={t('placeholders.comingSoon')}
          description={t('placeholders.description', { title })}
          action={
            <Button asChild variant="outline">
              <Link to={adminPath()}>
                <MoveLeft className="h-4 w-4" />
                {t('placeholders.backToDashboard')}
              </Link>
            </Button>
          }
          className="border-0 bg-transparent"
        />
        <p className="pb-2 text-center text-xs text-muted-foreground">{t('placeholders.note')}</p>
      </Card>
    </div>
  );
}
