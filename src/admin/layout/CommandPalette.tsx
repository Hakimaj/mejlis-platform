import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  ClipboardCheck,
  Megaphone,
  Plus,
  Search,
  UserRound,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from '@/components/ui/command';
import { useDebounce } from '@/hooks/use-debounce';
import { useGlobalSearch } from '@/hooks/use-api-queries';
import { usePermissions } from '@/hooks/use-permissions';
import type { Permission } from '@/types';
import type { SearchEntityType } from '@/types/api';
import { adminPath } from '@/lib/admin-path';

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const ENTITY_ICON = {
  institution: Building2,
  person: UserRound,
  campaign: Megaphone,
} satisfies Record<SearchEntityType, typeof Building2>;

const ENTITY_GROUP = {
  institution: 'command.institutions',
  person: 'command.people',
  campaign: 'command.campaigns',
} as const;

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { canAny } = usePermissions();
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query.trim(), 300);
  const language = i18n.language === 'en' ? 'en' : 'am';
  const { data, isFetching } = useGlobalSearch(debouncedQuery, language);

  const actions = useMemo(() => {
    const items: { key: string; label: string; href: string; permissions: Permission[] }[] = [
      {
        key: 'add-masjid',
        label: t('command.addMasjid'),
        href: `${adminPath('/registry/masjids')}?action=create`,
        permissions: ['institution.create'],
      },
      {
        key: 'add-person',
        label: t('command.addPerson'),
        href: `${adminPath('/people/all')}?action=create`,
        permissions: ['person.create'],
      },
      {
        key: 'new-campaign',
        label: t('command.newCampaign'),
        href: `${adminPath('/fundraising/campaigns')}?action=create`,
        permissions: ['campaign.create'],
      },
      {
        key: 'approvals',
        label: t('command.openApprovals'),
        href: adminPath('/workflow/approvals'),
        permissions: ['approval.view', 'campaign.approve_zakat'],
      },
      {
        key: 'new-announcement',
        label: t('command.newAnnouncement', { defaultValue: 'New announcement' }),
        href: adminPath('/announcements/new'),
        permissions: ['announcement.create'],
      },
    ];
    return items.filter((item) => canAny(item.permissions));
  }, [t, canAny]);

  const grouped = useMemo(() => {
    const groups: Record<SearchEntityType, NonNullable<typeof data>['results']> = {
      institution: [],
      person: [],
      campaign: [],
    };
    data?.results.forEach((result) => groups[result.type].push(result));
    return groups;
  }, [data]);

  const go = (href: string) => {
    onOpenChange(false);
    setQuery('');
    navigate(href);
  };

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange} title={t('command.title')}>
      <CommandInput
        value={query}
        onValueChange={setQuery}
        placeholder={t('command.placeholder')}
        aria-label={t('command.placeholder')}
        autoFocus
      />
      <CommandList>
        {debouncedQuery.length < 2 && (
          <>
            <div className="flex items-start gap-2 px-3 py-2 text-xs text-muted-foreground">
              <Search className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {t('command.hint')}
            </div>
            {actions.length > 0 && (
              <CommandGroup heading={t('command.actions')}>
                {actions.map((action) => (
                  <CommandItem key={action.key} value={action.key} onSelect={() => go(action.href)}>
                    <Plus className="h-4 w-4 text-muted-foreground" />
                    <span>{action.label}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </>
        )}

        {debouncedQuery.length >= 2 && isFetching && (
          <CommandItem disabled value="searching">
            <Search className="h-4 w-4 animate-pulse" />
            {t('command.searching')}
          </CommandItem>
        )}

        {debouncedQuery.length >= 2 && !isFetching && (
          <>
            {(Object.keys(grouped) as SearchEntityType[]).map((type) => {
              const results = grouped[type];
              if (results.length === 0) return null;
              const Icon = ENTITY_ICON[type];
              return (
                <CommandGroup key={type} heading={t(ENTITY_GROUP[type])}>
                  {results.map((result) => (
                    <CommandItem
                      key={`${result.type}-${result.id}`}
                      value={`${result.title} ${result.id}`}
                      onSelect={() => go(result.href)}
                    >
                      <Icon className="h-4 w-4 text-muted-foreground" />
                      <span className="min-w-0">
                        <span className="block truncate">{result.title}</span>
                        {result.subtitle && (
                          <span className="block truncate text-[11px] text-muted-foreground">
                            {result.subtitle}
                          </span>
                        )}
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              );
            })}
            {data?.results.length === 0 && <CommandEmpty>{t('command.noResults')}</CommandEmpty>}
            {actions.length > 0 && (
              <>
                <CommandSeparator />
                <CommandGroup heading={t('command.actions')}>
                  {actions.map((action) => (
                    <CommandItem key={action.key} value={action.key} onSelect={() => go(action.href)}>
                      <ClipboardCheck className="h-4 w-4 text-muted-foreground" />
                      <span>{action.label}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </>
            )}
          </>
        )}
      </CommandList>
      <div className="flex items-center justify-between gap-2 border-t px-3 py-2 text-[11px] text-muted-foreground">
        <span>{t('command.footerHint')}</span>
        <CommandShortcut>{t('command.shortcut')}</CommandShortcut>
      </div>
    </CommandDialog>
  );
}
