export interface MarketingPageProps {
  children: React.ReactNode;
}

export default function MarketingPage({ children }: MarketingPageProps) {
  return (
    <main className="max-w-4xl mx-auto p-6">
      {children}
    </main>
  );
}
