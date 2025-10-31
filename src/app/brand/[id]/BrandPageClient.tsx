"use client";

import { useState, useEffect } from "react";
import ProductsGrid from "@/app/components/shop/ProductsGrid";
import ItemsPerPageSelectClient from "@/app/components/shop/ItemsPerPageSelectClient";
import SearchFilterClient from "@/app/components/shop/SearchFilterClient";
import Breadcrumb from "@/app/components/reuseableUI/breadcrumb";
import { shopApi, type GraphQLProductsResponse } from "@/lib/api/shop";

type ItemsPerPage = 10 | 20 | 50 | 100;

interface ProductEdge {
  node: {
    id: string;
    name: string;
    slug: string;
    media?: Array<{
      id: string;
      url: string;
      alt: string | null;
    }>;
    category: {
      id: string;
      name: string;
    } | null;
    pricing: {
      onSale: boolean | null;
      priceRange: {
        start: {
          gross: {
            amount: number;
            currency: string;
          };
        } | null;
        stop: {
          gross: {
            amount: number;
            currency: string;
          };
        } | null;
      } | null;
    } | null;
  };
}

interface BrandPageClientProps {
  initialBrand: {
    id: string;
    name: string;
    slug: string;
    description?: string;
  };
  initialProducts: GraphQLProductsResponse;
  channel: string;
}

export default function BrandPageClient({
  initialBrand,
  initialProducts,
  channel,
}: BrandPageClientProps) {
  const [itemsPerPage, setItemsPerPage] = useState<ItemsPerPage>(20);
  const [searchQuery, setSearchQuery] = useState("");
  const [products, setProducts] = useState(initialProducts);
  const [loading, setLoading] = useState(false);
  const [isInitialMount, setIsInitialMount] = useState(true);

  // Fetch products when filters change (skip initial mount)
  useEffect(() => {
    // Skip the initial mount to avoid fetching data we already have
    if (isInitialMount) {
      setIsInitialMount(false);
      return;
    }

    const fetchProducts = async () => {
      setLoading(true);
      try {
        const response = await shopApi.getProductsByProductType({
          productTypeIds: [initialBrand.id],
          channel: channel,
          first: itemsPerPage,
          search: searchQuery || undefined,
        });
        setProducts(response);
      } catch (error) {
        console.error("Error fetching products:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [itemsPerPage, searchQuery, initialBrand.id, channel, isInitialMount]);

  const productsData = products?.products || { edges: [], totalCount: 0, pageInfo: {} };
  const productEdges = productsData.edges || [];
  const total = productsData.totalCount || 0;
  const pageInfo = productsData.pageInfo || {
    hasNextPage: false,
    hasPreviousPage: false,
    startCursor: null,
    endCursor: null,
  };

  // Transform GraphQL products to match ProductsGrid expected format
  const productsForGrid: {
    edges: ProductEdge[];
    pageInfo: typeof pageInfo;
  } = {
    edges: productEdges.map((edge) => ({
      node: {
        ...edge.node,
        media: edge.node.media?.map((m) => ({
          id: m.id,
          url: m.url,
          alt: m.alt ?? null,
        })),
        category: edge.node.category || { id: initialBrand.id, name: initialBrand.name },
        pricing: edge.node.pricing
          ? {
              onSale: null,
              priceRange: {
                start: edge.node.pricing.priceRange?.start || null,
                stop: edge.node.pricing.priceRange?.stop || null,
              },
            }
          : null,
      },
    })),
    pageInfo: pageInfo,
  };

  const breadcrumbItems = [
    { text: "HOME", link: "/" },
    { text: "SHOP", link: "/shop" },
    { text: initialBrand.name.toUpperCase() },
  ];

  return (
    <div className="container mx-auto min-h-[100dvh] py-12 px-4 md:px-6 md:py-16 lg:py-24 lg:px-0 relative">
      <div className="space-y-5">
        <Breadcrumb items={breadcrumbItems} />
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between w-full gap-4">
          <div className="space-y-2">
            <p className="font-normal whitespace-nowrap uppercase text-[var(--color-secondary-800)] text-xl md:text-3xl lg:text-5xl font-primary">
              {initialBrand.name}
            </p>
            {initialBrand.description && (
              <p className="text-[var(--color-secondary-600)] text-sm md:text-base max-w-2xl">
                {initialBrand.description}
              </p>
            )}
          </div>
          <div className="flex w-full flex-col md:flex-row md:items-center justify-between lg:justify-end gap-4">
            <SearchFilterClient value={searchQuery} onChange={setSearchQuery} />
            <ItemsPerPageSelectClient value={itemsPerPage} onChange={setItemsPerPage} />
          </div>
        </div>
        {searchQuery && (
          <div className="flex items-center gap-2 text-sm text-[var(--color-secondary-600)]">
            <div className="flex items-center gap-2">
              {total > 0
                ? `Found ${total} result${total === 1 ? "" : "s"} for "${searchQuery}" in ${initialBrand.name}`
                : `No results found for "${searchQuery}" in ${initialBrand.name}`}
            </div>
          </div>
        )}
        {!searchQuery && (
          <div className="flex items-center gap-2 text-sm text-[var(--color-secondary-600)]">
            <div className="flex items-center gap-2">
              {total} product{total === 1 ? "" : "s"} from {initialBrand.name}
            </div>
          </div>
        )}
      </div>

      <section className="mt-10 relative min-h-[400px]">
        {/* {loading && (
          <div className="absolute inset-0 bg-white/70 backdrop-blur-sm z-10 flex items-center justify-center rounded-lg">
            <div className="w-8 h-8 border-4 border-[var(--color-secondary-300)] border-t-[var(--color-primary-500)] rounded-full animate-spin" />
          </div>
        )} */}
        <ProductsGrid
          initialEdges={productsForGrid.edges}
          initialPageInfo={productsForGrid.pageInfo}
          channel={channel}
          first={itemsPerPage}
          brandIds={[initialBrand.id]}
          search={searchQuery}
          layout="category"
        />
      </section>
    </div>
  );
}
