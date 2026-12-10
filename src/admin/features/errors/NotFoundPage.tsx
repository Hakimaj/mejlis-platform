import { Link } from 'react-router-dom';
import { SearchX } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { adminPath } from '@/lib/admin-path';

export function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <Card className="mx-auto max-w-2xl p-4 sm:p-8">
      <EmptyState
        icon={SearchX}
        title={t('errors.notFoundTitle')}
        description={t('errors.notFoundDescription')}
        action={
          <Button asChild>
            <Link to={adminPath()}>{t('errors.goHome')}</Link>
          </Button>
        }
        className="border-0 bg-transparent"
      />
    </Card>
  );
}
