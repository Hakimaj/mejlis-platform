import { Link, useLocation, useParams } from 'react-router-dom';

export default function StubPage() {
  const location = useLocation();
  const { type } = useParams();
  const title = location.pathname === '/campaigns' ? 'Campaigns' : location.pathname.startsWith('/campaigns/') ? 'Campaign details' : location.pathname.startsWith('/directory') ? `${type ?? 'Community'} directory` : location.pathname.slice(1).replaceAll('-', ' ');
  return <section className="mx-auto max-w-2xl rounded-2xl border bg-card p-8 text-center sm:p-12"><p className="text-sm font-semibold uppercase tracking-wide text-primary">Amhara Islamic Affairs Council</p><h1 className="mt-3 text-3xl font-bold capitalize">{title}</h1><p className="mt-4 text-muted-foreground">This public service is coming soon. Please check back for updates.</p><Link to="/" className="mt-6 inline-block rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Return home</Link></section>;
}
