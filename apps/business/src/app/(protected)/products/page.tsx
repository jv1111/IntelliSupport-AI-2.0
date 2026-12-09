import Image from 'next/image';

import { BusinessProductCard } from '@/components/products/business-product-card';
import { ProductsBanner } from '@/components/products/products-banner';
import { ProductHeader } from '@/components/products/product-header';
import { businessProducts } from '@/sample/products';

export default function ProductsPage() {
  return (
    <div className="flex h-full flex-col">
      <ProductHeader variant="products" />

      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
        <ProductsBanner />

        <section
          aria-label="Products and services"
          className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        >
          {businessProducts.map(
            ({
              productId,
              imageSrc,
              category,
              provider,
              title,
              description,
              startingPrice,
              billingPeriod,
              inquiryCount,
              needsUpdateReason,
            }) => (
              <BusinessProductCard
                key={productId}
                productId={productId}
                category={category}
                provider={provider}
                title={title}
                description={description}
                startingPrice={startingPrice}
                billingPeriod={billingPeriod}
                inquiryCount={inquiryCount}
                needsUpdateReason={needsUpdateReason}
                image={
                  <Image
                    src={imageSrc}
                    alt=""
                    fill
                    sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, (max-width: 1279px) 33vw, 25vw"
                    className="object-cover"
                  />
                }
              />
            ),
          )}
        </section>
      </div>
    </div>
  );
}
