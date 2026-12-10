import { Link, useRouteError } from 'react-router-dom';
import { adminPath } from '@/lib/admin-path';

export function RouteErrorFallback({ isPublic = false }: { isPublic?: boolean }) {
  useRouteError();
  return (
    <main className="grid min-h-dvh place-items-center px-4 text-center">
      <div>
        <h1 className="text-xl font-semibold">This page could not be loaded</h1>
        <p className="mt-2 text-sm text-muted-foreground">Please try again or return to the home page.</p>
        <Link className="mt-4 inline-block text-primary underline" to={isPublic ? '/' : adminPath()}>
          Return home
        </Link>
      </div>
    </main>
  );
}
