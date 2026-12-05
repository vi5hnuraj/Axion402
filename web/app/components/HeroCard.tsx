import Image from 'next/image';

export interface HeroCardProps {
  title: string;
  subtitle: string;
  cta: string;
  ctaLink: string;
}

export default function HeroCard({ title, subtitle, cta, ctaLink }: HeroCardProps) {
  return (
    <section className="bg-gray-800 rounded-xl p-8 min-h-[400px] flex flex-col justify-center">
      <h1 className="text-4xl font-bold text-white mb-2">{title}</h1>
      <p className="text-lg text-gray-300 mb-6">{subtitle}</p>
      <a
        href={ctaLink}
        className="inline-block bg-blue-600 text-white font-medium rounded px-4 py-2 hover:bg-blue-700 transition-colors"
      >
        {cta}
      </a>
    </section>
  );
}
