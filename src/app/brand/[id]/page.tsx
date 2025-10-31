import { notFound } from "next/navigation";
import { shopApi } from "@/lib/api/shop";
import BrandPageClient from "./BrandPageClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  try {
    const decodedId = decodeURIComponent(id);
    const productTypesResponse = await shopApi.getGraphQLProductTypes({ first: 100 });

    const currentBrand = productTypesResponse.productTypes.edges.find(edge =>
      edge.node.slug === decodedId || edge.node.slug === id
    )?.node;

    if (!currentBrand) {
      return {
        title: "Brand Not Found",
        description: "The requested brand could not be found.",
      };
    }

    return {
      title: `${currentBrand.name} | Shop`,
      description: `Browse our ${currentBrand.name} collection. Find the best products from ${currentBrand.name}.`,
      keywords: `${currentBrand.name}, brand, products, buy online`,
      openGraph: {
        title: `${currentBrand.name} | Shop`,
        description: `Browse our ${currentBrand.name} collection`,
        type: "website",
      },
    };
  } catch (error) {
    console.error("Error generating brand metadata:", error);
    return {
      title: "Shop Brand",
      description: "Browse our product brands.",
    };
  }
}

export default async function BrandPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const channel = process.env.NEXT_PUBLIC_CHANNEL || "default-channel";

  let productsData;
  let currentBrand: {
    id: string;
    name: string;
    slug: string;
    description?: string;
  } | null = null;

  try {
    const decodedId = decodeURIComponent(id);
    const productTypesResponse = await shopApi.getGraphQLProductTypes({ first: 100 });

    const foundBrand = productTypesResponse.productTypes.edges.find(edge =>
      edge.node.slug === decodedId || edge.node.slug === id
    )?.node;

    if (foundBrand) {
      currentBrand = {
        id: foundBrand.id,
        name: foundBrand.name,
        slug: foundBrand.slug,
        description: undefined
      };
    }

    if (!currentBrand) {
      notFound();
    }

    // Fetch initial products with default settings
    const productsResponse = await shopApi.getProductsByProductType({
      productTypeIds: [currentBrand.id],
      channel: channel,
      first: 20,
    });

    productsData = productsResponse;

  } catch (err) {
    console.error("Error loading brand:", err);
    notFound();
  }

  return (
    <BrandPageClient
      initialBrand={currentBrand!}
      initialProducts={productsData}
      channel={channel}
    />
  );
}
