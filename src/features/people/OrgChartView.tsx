import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Printer } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { PersonListItem } from '@/types/api';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { initials } from '@/lib/utils';

interface OrgChartViewProps {
  items: PersonListItem[];
  bodyFilter?: string;
}

export function OrgChartView({ items, bodyFilter }: OrgChartViewProps) {
  const { t } = useTranslation();

  const grouped = useMemo(() => {
    const map = new Map<string, PersonListItem[]>();
    items.forEach((person) => {
      const pos =
        person.positions.find((p) => !bodyFilter || p.body === bodyFilter) ?? person.positions[0];
      const title = pos?.title ?? t('people.unassigned');
      const list = map.get(title) ?? [];
      list.push(person);
      map.set(title, list);
    });
    return Array.from(map.entries());
  }, [items, bodyFilter, t]);

  return (
    <div className="space-y-4">
      <div className="flex justify-end print:hidden">
        <Button type="button" variant="outline" size="sm" onClick={() => window.print()}>
          <Printer className="h-4 w-4" />
          {t('registry.detail.print')}
        </Button>
      </div>
      <div className="space-y-6">
        {grouped.map(([title, members]) => (
          <div key={title} className="space-y-2.5">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold">{title}</h3>
              <Badge variant="outline">{members.length}</Badge>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {members.map((person) => {
                const pos = person.positions.find((p) => p.title === title) ?? person.positions[0];
                return (
                  <Link key={person.id} to={`/people/${person.id}`}>
                    <Card className="flex items-center gap-3 p-3.5 transition-colors hover:border-primary/40">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback className="bg-primary/10 text-primary">
                          {initials(person.fullName)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{person.fullName}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {pos?.zoneNameAm ?? pos?.institutionNameAm ?? title}
                        </p>
                      </div>
                    </Card>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
