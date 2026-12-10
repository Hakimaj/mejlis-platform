import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  CalendarDays,
  ChevronDown,
  Languages,
  LogOut,
  Moon,
  Rows3,
  Sun,
  UserCog,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { usePermissions } from '@/hooks/use-permissions';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { initials, isDev } from '@/lib/utils';
import { SwitchRoleDialog } from './SwitchRoleDialog';
import { adminPath } from '@/lib/admin-path';

export function UserMenu() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const { role } = usePermissions();

  const theme = useUiStore((state) => state.theme);
  const toggleTheme = useUiStore((state) => state.toggleTheme);
  const density = useUiStore((state) => state.density);
  const setDensity = useUiStore((state) => state.setDensity);
  const calendar = useUiStore((state) => state.calendar);
  const setCalendar = useUiStore((state) => state.setCalendar);
  const language = useUiStore((state) => state.language);
  const setLanguage = useUiStore((state) => state.setLanguage);
  const simulateErrors = useUiStore((state) => state.simulateErrors);
  const setSimulateErrors = useUiStore((state) => state.setSimulateErrors);
  const [roleOpen, setRoleOpen] = useState(false);

  const signOut = async () => {
    await logout();
    queryClient.clear();
    navigate(adminPath('/login'), { replace: true });
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            className="h-10 gap-2 px-1.5 sm:pr-2.5"
            aria-label={t('topbar.profile')}
          >
            <Avatar className="h-8 w-8 border border-border">
              <AvatarFallback className="bg-primary/10 text-primary">
                {user ? initials(user.name) : '—'}
              </AvatarFallback>
            </Avatar>
            <span className="hidden min-w-0 text-left md:block">
              <span className="block max-w-36 truncate text-xs font-semibold">{user?.name}</span>
              <span className="block text-[10px] text-muted-foreground">{t(`roles.${role}`)}</span>
            </span>
            <ChevronDown className="hidden h-3.5 w-3.5 text-muted-foreground sm:block" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuLabel className="space-y-1.5 py-2">
            <span className="block truncate text-sm font-semibold text-foreground">{user?.name}</span>
            <span className="block truncate text-xs font-normal text-muted-foreground">{user?.email}</span>
            <Badge variant="secondary" className="mt-1 text-[10px]">
              {t(`roles.${role}`)}
            </Badge>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuLabel>{t('topbar.settingsSection')}</DropdownMenuLabel>
          <DropdownMenuGroup>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <CalendarDays className="mr-2 h-4 w-4" />
                {t('topbar.calendar')}
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                <DropdownMenuRadioGroup value={calendar} onValueChange={(value) => setCalendar(value as typeof calendar)}>
                  <DropdownMenuRadioItem value="ethiopian">{t('calendar.ethiopian')}</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="gregorian">{t('calendar.gregorian')}</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="hijri">{t('calendar.hijri')}</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                {theme === 'dark' ? <Moon className="mr-2 h-4 w-4" /> : <Sun className="mr-2 h-4 w-4" />}
                {t('topbar.theme')}
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                <DropdownMenuRadioGroup
                  value={theme}
                  onValueChange={() => toggleTheme()}
                >
                  <DropdownMenuRadioItem value="light">{t('topbar.themeLight')}</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="dark">{t('topbar.themeDark')}</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <Rows3 className="mr-2 h-4 w-4" />
                {t('topbar.density')}
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                <DropdownMenuRadioGroup value={density} onValueChange={(value) => setDensity(value as typeof density)}>
                  <DropdownMenuRadioItem value="comfortable">{t('common.comfortable')}</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="compact">{t('common.compact')}</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <Languages className="mr-2 h-4 w-4" />
                {t('topbar.language')}
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                <DropdownMenuRadioGroup value={language} onValueChange={(value) => setLanguage(value as typeof language)}>
                  <DropdownMenuRadioItem value="am">አማርኛ</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="en">English</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          </DropdownMenuGroup>

          {isDev() && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuLabel>{t('topbar.devSection')}</DropdownMenuLabel>
              <DropdownMenuItem onSelect={() => setRoleOpen(true)}>
                <UserCog className="mr-2 h-4 w-4" />
                {t('topbar.switchRole')}
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={(event) => {
                  event.preventDefault();
                  setSimulateErrors(!simulateErrors);
                }}
              >
                <span className="mr-2 flex-1">
                  <span className="block">{t('topbar.simulateErrors')}</span>
                  <span className="block text-[10px] text-muted-foreground">
                    {t('topbar.simulateErrorsHint')}
                  </span>
                </span>
                <Switch
                  checked={simulateErrors}
                  aria-label={t('topbar.simulateErrors')}
                  tabIndex={-1}
                  className="pointer-events-none"
                />
              </DropdownMenuItem>
            </>
          )}

          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => navigate(adminPath('/profile'))}>
            <UserCog className="mr-2 h-4 w-4" />
            {t('topbar.profile')}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={signOut} className="text-destructive focus:text-destructive">
            <LogOut className="mr-2 h-4 w-4" />
            {t('topbar.logout')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {isDev() && <SwitchRoleDialog open={roleOpen} onOpenChange={setRoleOpen} />}
    </>
  );
}
