import { useQuery } from '@tanstack/react-query';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { ErrorState } from '@/components/common/ErrorState';
import { EmptyState } from '@/components/common/EmptyState';
import { publicApi } from './api';

export default function AboutPage() {
  const leaders = useQuery({ queryKey: ['public-leaders'], queryFn: publicApi.leaders });
  const publicLeaders = leaders.data ?? [];
  return <article className="mx-auto max-w-4xl space-y-8"><header><p className="text-sm font-semibold uppercase tracking-wide text-primary">Who we are</p><h1 className="mt-2 text-3xl font-bold">About the Council</h1></header><section className="space-y-4 text-muted-foreground"><p>The Amhara Region Islamic Affairs Council serves Muslim communities across the region, supporting masjids, madrasas, community leadership and charitable programmes.</p><h2 className="text-xl font-semibold text-foreground">Our mission</h2><p>To strengthen faith-based community services through accountable leadership, accessible religious education, compassionate support and transparent stewardship of shared resources.</p></section><section><h2 className="text-xl font-semibold">Council leadership</h2>{leaders.isLoading ? <LoadingSkeleton variant="cards" /> : leaders.isError ? <ErrorState title="Leadership information could not be loaded" onRetry={() => void leaders.refetch()} /> : publicLeaders.length ? <div className="mt-4 grid gap-3 sm:grid-cols-2">{publicLeaders.map((leader) => <div key={leader.id} className="rounded-xl border bg-card p-4"><h3 className="font-semibold">{leader.name}</h3><p className="text-sm text-muted-foreground">{leader.title}</p></div>)}</div> : <EmptyState title="Leadership details will be shared soon" />}</section></article>;
}
