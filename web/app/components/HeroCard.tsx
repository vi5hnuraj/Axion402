import Link from 'next/link';

export interface HeroAction {
  label: string;
  href: string;
  primary?: boolean;
}

export interface HeroCardProps {
  title: string;
  subtitle: string;
  actions: HeroAction[];
  children?: React.ReactNode;
}

export default function HeroCard({ title, subtitle, actions, children }: HeroCardProps) {
  return (
    <section className="py-14">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">{title}</h1>
      <p className="mt-4 max-w-2xl text-lg text-zinc-300">{subtitle}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        {actions.map((a) =>
          a.href.startsWith('/') ? (
            <Link key={a.href} href={a.href} className={`btn ${a.primary ? 'btn-primary' : 'btn-ghost'}`}>
              {a.label}
            </Link>
          ) : (
            <a key={a.href} href={a.href} className={`btn ${a.primary ? 'btn-primary' : 'btn-ghost'}`} target="_blank" rel="noreferrer">
              {a.label}
            </a>
          ),
        )}
      </div>
      {children}
    </section>
  );
}
