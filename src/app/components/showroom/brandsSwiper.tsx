import { shopApi } from "@/lib/api/shop";
import EmptyState from "../reuseableUI/emptyState";
import Heading from "../reuseableUI/heading";
import { BrandsSwiperClient } from "./brandsSwiperClient";

export const BrandsSwiper = async () => {
  let brands: Array<{
    name: string;
    imageUrl: string;
    id: string;
    url: string;
  }> = [];

  try {
    const response = await shopApi.getGraphQLProductTypes({ first: 100 });
    
    brands = response.productTypes.edges.map((edge) => {
      const productType = edge.node;
      // Extract image URL from metadata
      const imageMetadata = productType.metadata?.find(m => m.key === "image-url");
      const imageUrl = imageMetadata?.value || "/images/brandfallback.png";
      return {
        id: productType.id,
        name: productType.name,
        imageUrl: imageUrl,
        url: `/brand/${encodeURIComponent(productType.slug)}`, // Use Saleor's slug field
      };
    });
  } catch (error) {
    console.error("[BrandsSwiper] Error fetching brands:", error);
  }
  
  return (
    <section
      style={{
        backgroundColor: "var(--color-secondary-50)",
      }}
      className="py-12 px-4 md:px-6 md:py-16 lg:py-24 lg:px-0"
    >
      {!brands.length ? (
        <div className="container mx-auto">
          <div className="flex w-full items-center justify-between ">
            <Heading content="Our Brands" />
          </div>
          <EmptyState
            text="No brands available"
            textParagraph="Check back later to see our featured brands."
            className="h-[20vh] mt-16"
          />
        </div>
      ) : (
        <BrandsSwiperClient brands={brands} />
      )}
    </section>
  );
};
