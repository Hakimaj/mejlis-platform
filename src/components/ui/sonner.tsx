import { Toaster as Sonner, type ToasterProps } from 'sonner';
import { useUiStore } from '@/stores/ui';

export function Toaster(props: ToasterProps) {
  const theme = useUiStore((state) => state.theme);
  return (
    <Sonner
      theme={theme}
      position="top-right"
      closeButton
      richColors
      toastOptions={{
        classNames: {
          toast: 'font-sans',
          title: 'font-medium',
          description: 'text-muted-foreground',
        },
      }}
      {...props}
    />
  );
}
