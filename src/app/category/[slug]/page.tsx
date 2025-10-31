import { notFound } from "next/navigation";
import { shopApi } from "@/lib/api/shop";
import CategoryPageClient from "./CategoryPageClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  try {
    const channel = process.env.NEXT_PUBLIC_CHANNEL || "default-channel";
    const decodedSlug = decodeURIComponent(slug);

    const categoriesResponse = await shopApi.getGraphQLCategories({ channel });

    let currentCategory = categoriesResponse.categories.edges.find(edge =>
      edge.node.slug === decodedSlug
    )?.node;

    if (!currentCategory) {
      currentCategory = categoriesResponse.categories.edges.find(edge =>
        edge.node.slug === slug
      )?.node;
    }

    if (!currentCategory) {
      return {
        title: "Category Not Found",
        description: "The requested category could not be found.",
      };
    }

    return {
      title: `${currentCategory.name} | Shop`,
      description: `Browse our ${currentCategory.name} collection. Find the best products in ${currentCategory.name} category.`,
      keywords: `${currentCategory.name}, shop, products, buy online`,
      openGraph: {
        title: `${currentCategory.name} | Shop`,
        description: `Browse our ${currentCategory.name} collection`,
        type: "website",
      },
    };
  } catch (error) {
    console.error("Error generating category metadata:", error);
    return {
      title: "Shop Category",
      description: "Browse our product categories.",
    };
  }
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const channel = process.env.NEXT_PUBLIC_CHANNEL || "default-channel";

  let productsData;
  let currentCategory: {
    id: string;
    name: string;
    slug: string;
    description?: string;
  } | null = null;

  try {
    const decodedSlug = decodeURIComponent(slug);

    const categoriesResponse = await shopApi.getGraphQLCategories({ channel });

    let foundCategory = categoriesResponse.categories.edges.find(edge =>
      edge.node.slug === decodedSlug
    )?.node;

    if (!foundCategory) {
      foundCategory = categoriesResponse.categories.edges.find(edge =>
        edge.node.slug === slug
      )?.node;
    }

    if (foundCategory) {
      currentCategory = {
        id: foundCategory.id,
        name: foundCategory.name,
        slug: foundCategory.slug,
        description: undefined
      };
    }

    if (!currentCategory) {
      notFound();
    }

    // Fetch initial products with default settings
    const productsResponse = await shopApi.getProductsByCategory({
      categoryIds: [currentCategory.id],
      channel: channel,
      first: 20,
    });

    productsData = productsResponse;

  } catch (err) {
    console.error("Error loading category:", err);
    notFound();
  }

  return (
    <CategoryPageClient
      initialCategory={currentCategory!}
      initialProducts={productsData}
      channel={channel}
    />
  );
}
