import { useState, type FormEvent } from 'react';

export default function ContactPage() {
  const [sent, setSent] = useState(false);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSent(true);
  };
  return <div className="mx-auto grid max-w-4xl gap-8 md:grid-cols-2"><section><p className="text-sm font-semibold uppercase tracking-wide text-primary">Get in touch</p><h1 className="mt-2 text-3xl font-bold">Contact the Council</h1><address className="mt-5 space-y-2 text-sm not-italic text-muted-foreground"><p>Bahir Dar, Amhara Region, Ethiopia</p><p><a href="tel:+251582201234" className="text-primary underline">+251 58 220 1234</a></p><p><a href="mailto:info@amhara-islamic.org" className="text-primary underline">info@amhara-islamic.org</a></p></address></section><form onSubmit={submit} className="space-y-4 rounded-xl border bg-card p-5"><h2 className="text-lg font-semibold">Send a message</h2><label className="block text-sm">Name<input required className="mt-1 h-10 w-full rounded-md border bg-background px-3" /></label><label className="block text-sm">Email<input required type="email" className="mt-1 h-10 w-full rounded-md border bg-background px-3" /></label><label className="block text-sm">Message<textarea required rows={4} className="mt-1 w-full rounded-md border bg-background p-3" /></label><button type="submit" className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Send message</button>{sent && <p role="status" className="text-sm text-emerald-700">Thank you. Your message has been recorded in this demo.</p>}</form></div>;
}
