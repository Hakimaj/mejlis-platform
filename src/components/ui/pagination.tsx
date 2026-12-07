import * as React from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, MoreHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';
import { buttonVariants } from '@/components/ui/button';

function Pagination({ className, ...props }: React.ComponentProps<'nav'>) {
  return (
    <nav
      role="navigation"
      aria-label="pagination"
      className={cn('mx-auto flex w-full justify-center', className)}
      {...props}
    />
  );
}

function PaginationContent({ className, ...props }: React.ComponentProps<'ul'>) {
  return <ul className={cn('flex flex-row items-center gap-1', className)} {...props} />;
}

function PaginationItem(props: React.ComponentProps<'li'>) {
  return <li {...props} />;
}

interface PaginationLinkProps extends React.ComponentProps<'button'> {
  isActive?: boolean;
}

function PaginationLink({ className, isActive, ...props }: PaginationLinkProps) {
  return (
    <button
      type="button"
      aria-current={isActive ? 'page' : undefined}
      className={cn(
        buttonVariants({ variant: isActive ? 'default' : 'ghost', size: 'icon-sm' }),
        'tabular-nums',
        className,
      )}
      {...props}
    />
  );
}

function PaginationPrevious({ className, ...props }: React.ComponentProps<'button'>) {
  return (
    <button
      type="button"
      aria-label="Previous page"
      className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'gap-1', className)}
      {...props}
    >
      <ChevronLeft className="h-4 w-4" />
    </button>
  );
}

function PaginationNext({ className, ...props }: React.ComponentProps<'button'>) {
  return (
    <button
      type="button"
      aria-label="Next page"
      className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'gap-1', className)}
      {...props}
    >
      <ChevronRight className="h-4 w-4" />
    </button>
  );
}

function PaginationEllipsis() {
  return (
    <span className="flex h-8 w-8 items-center justify-center" aria-hidden="true">
      <MoreHorizontal className="h-4 w-4" />
    </span>
  );
}

export {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationPrevious,
  PaginationNext,
  PaginationEllipsis,
  ChevronsLeft,
  ChevronsRight,
};
