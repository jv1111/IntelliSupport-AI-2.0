import { ProductGrid } from '@/components/store-front/product-grid';
import { StoreBanner } from '@/components/store-front/store-banner';

export default function StoreFrontPage() {
  return (
    <main className="flex-1">
      <div className="client-container py-6 sm:py-8">
        <StoreBanner
          title="IntelliSupport Official Store"
          description="Empower your customer support with verified AI-powered products, automated workflows, plug-and-play agents, and specialized ticketing solutions."
        />

        <ProductGrid />
      </div>
    </main>
  );
}
