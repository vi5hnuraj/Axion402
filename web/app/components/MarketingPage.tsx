export interface MarketingPageProps {
  children: React.ReactNode;
}

export default function MarketingPage({ children }: MarketingPageProps) {
  return <main className="mx-auto max-w-5xl px-6 pb-16">{children}</main>;
}
