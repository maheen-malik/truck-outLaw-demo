"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import ReactPaginate from "react-paginate";
import ItemsPerPageSelectClient from "@/app/components/shop/ItemsPerPageSelectClient";
import Breadcrumb from "@/app/components/reuseableUI/breadcrumb";
import YMMSearchSidebar from "@/app/components/search/YMMSearchSidebar";
import SearchFilters from "@/app/components/search/SearchFilters";
import { SortDropdown } from "@/app/components/sortDropdown";
import { ListIcon } from "@/app/utils/svgs/listIcon";
import { GridIcon } from "@/app/utils/svgs/GridIcon";
import ListCard from "@/app/components/reuseableUI/listCard";
import { ProductCard } from "@/app/components/reuseableUI/productCard";
import ShopMobileFilters from "@/app/components/shop/ShopMobileFilters";
import { getFullImageUrl } from "@/app/utils/functions";

export const dynamic = "force-dynamic";

type ViewMode = "grid" | "list";

// Chevron icon for pagination
const ChevronDownIcon = (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
    strokeWidth={2}
    stroke="currentColor"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M19.5 8.25l-7.5 7.5-7.5-7.5"
    />
  </svg>
);

type ItemsPerPage = 10 | 20 | 50 | 100;

interface YMMProduct {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: {
    id: string;
    name: string;
  };
  productType: {
    id: string;
    name: string;
    slug: string;
  };
  thumbnail: {
    url: string;
    alt: string;
  };
  pricing: {
    priceRange: {
      start: {
        gross: {
          amount: number;
          currency: string;
        };
      };
      stop: {
        gross: {
          amount: number;
          currency: string;
        };
      };
    };
  };
  media: Array<{
    id: number;
    url: string;
    alt: string;
  }>;
}

interface YMMCategory {
  id: string;
  name: string;
  slug: string;
  level: number;
  parent: {
    id: string;
    name: string;
  } | null;
  backgroundImage: {
    url: string;
    alt: string;
  } | null;
  productCount: number;
}

interface YMMProductType {
  id: string;
  name: string;
  slug: string;
  productCount: number;
}

interface YMMSearchResponse {
  success: boolean;
  data: {
    products: YMMProduct[];
    categories: YMMCategory[];
    productTypes: YMMProductType[];
    pagination: {
      current_page: number;
      page_size: number;
      total_items: number;
      total_pages: number;
    };
  };
  message: string;
}

function SearchPageContent() {
  const searchParams = useSearchParams();
  const year = searchParams?.get("year") || "";
  const make = searchParams?.get("make") || "";
  const model = searchParams?.get("model") || "";

  const [itemsPerPage, setItemsPerPage] = useState<ItemsPerPage>(20);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [searchData, setSearchData] = useState<YMMSearchResponse | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [sortKey, setSortKey] = useState<string>("name_asc");

  // Sort options matching shop page
  const SORT_OPTIONS = [
    { key: "name_asc", label: "Name: A to Z" },
    { key: "name_desc", label: "Name: Z to A" },
    { key: "price_asc", label: "Price: Low to High" },
    { key: "price_desc", label: "Price: High to Low" },
  ];

  // Fetch YMM search results or all products if no YMM selected
  useEffect(() => {
    const fetchYMMResults = async () => {
      setLoading(true);
      try {
        // Create fitment string in format: year|make|model
        const fitment = [year, make, model].filter(Boolean).join('|');

        const params = new URLSearchParams({
          page: String(currentPage),
          page_size: String(itemsPerPage),
        });

        // Add YMM parameters if they exist
        if (year) params.set("year", year);
        if (make) params.set("make", make);
        if (model) params.set("model", model);

        // Add fitment parameter if we have complete YMM
        if (fitment && year && make && model) {
          params.set("fitment", fitment);
        }

        if (selectedCategories.length > 0) {
          selectedCategories.forEach(cat => params.append("category", cat));
        }

        if (selectedBrands.length > 0) {
          selectedBrands.forEach(brand => params.append("product_type", brand));
        }

        // Add sorting parameter
        if (sortKey) {
          const [field, order] = sortKey.split("_");
          params.set("order_by", order); // asc or desc
        }

        const baseUrl = process.env.NEXT_PUBLIC_PARTSLOGIC_URL || "https://pl-aeroexhaust.wsm-dev.com";
        const response = await fetch(
          `${baseUrl}/api/v1/ymm/products?${params.toString()}`,
          {
            headers: {
              accept: "application/json",
            },
          }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch YMM products");
        }

        const data: YMMSearchResponse = await response.json();
        setSearchData(data);
      } catch (error) {
        console.error("Error fetching YMM products:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchYMMResults();
  }, [year, make, model, currentPage, itemsPerPage, selectedCategories, selectedBrands, sortKey]);

  // Transform YMM products to ProductsGrid format
  const productsForGrid = searchData?.data.products.map((product) => ({
    node: {
      id: product.id,
      name: product.name,
      slug: product.slug,
      media: product.media?.map((m) => ({
        id: String(m.id),
        url: m.url,
        alt: m.alt || null,
      })),
      category: product.category || null,
      pricing: {
        onSale: null,
        priceRange: {
          start: product.pricing?.priceRange?.start || null,
          stop: product.pricing?.priceRange?.stop || null,
        },
      },
    },
  })) || [];

  const breadcrumbItems = [
    { text: "HOME", link: "/" },
    { text: "SHOP", link: "/shop" },
    { text: "SEARCH RESULTS" },
  ];

  const totalProducts = searchData?.data.pagination.total_items || 0;
  const totalPages = searchData?.data.pagination.total_pages || 1;

  // Determine page title based on whether YMM is selected
  const pageTitle = year && make && model
    ? `Parts for ${year} ${make} ${model}`
    : "All Products";

  return (
    <div className="container mx-auto min-h-[100dvh] py-12 px-4 md:px-6 md:py-16 lg:py-24 lg:px-0 relative">
      <div className="space-y-5">
        <Breadcrumb items={breadcrumbItems} />

        {/* Title Section */}
        <div className="space-y-2">
          <p className="font-normal uppercase text-[var(--color-secondary-800)] text-2xl md:text-3xl lg:text-5xl font-primary">
            {pageTitle}
          </p>
          <p className="text-[var(--color-secondary-600)] text-sm md:text-base">
            {totalProducts} product{totalProducts === 1 ? "" : "s"} found
          </p>
        </div>

        {/* Controls Row */}
        <div className="flex flex-col md:flex-row items-center gap-1 md:gap-3 w-full justify-end">
          <SortDropdown
            sortOptions={SORT_OPTIONS}
            sortKey={sortKey}
            setSortKey={setSortKey}
          />
          {/* Mobile Filter Button */}
          <div className="flex items-center justify-end w-full md:w-auto gap-4">

          <div className="lg:hidden">
            <ShopMobileFilters
              categories={
                (searchData?.data.categories || []).map(cat => ({
                  ...cat,
                  products: { totalCount: cat.productCount }
                })) as unknown as Parameters<typeof ShopMobileFilters>[0]['categories']
              }
              productTypes={
                (searchData?.data.productTypes || []).map(pt => ({
                  ...pt,
                  products: { totalCount: pt.productCount }
                })) as unknown as Parameters<typeof ShopMobileFilters>[0]['productTypes']
              }
              selectedCategoryIds={selectedCategories}
              selectedProductTypeIds={selectedBrands}
              onCategoryChange={setSelectedCategories}
              onProductTypeChange={setSelectedBrands}
              filtersLoading={loading}
            />
          </div>
          <div className="flex items-center transition-all ease-in-out duration-300 p-1 bg-[var(--color-secondary-100)]">
            {/* LIST */}
            <button
              type="button"
              onClick={() => setViewMode("list")}
              aria-pressed={viewMode === "list"}
              aria-label="List view"
              className={`p-2.5 transition-all ease-in-out duration-300 cursor-pointer ${
                viewMode === "list" ? "bg-white" : "bg-transparent"
              }`}
            >
              <span
                className={`size-5 ${
                  viewMode === "list"
                    ? "text-[var(--color-primary-600)]"
                    : "text-[var(--color-secondary-600)]"
                }`}
              >
                {ListIcon}
              </span>
            </button>

            {/* GRID */}
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-pressed={viewMode === "grid"}
              aria-label="Grid view"
              className={`p-2.5 transition-all ease-in-out duration-300 cursor-pointer ${
                viewMode === "grid" ? "bg-white" : "bg-transparent"
              }`}
            >
              <span
                className={`size-5 ${
                  viewMode === "grid"
                    ? "text-[var(--color-primary-600)]"
                    : "text-[var(--color-secondary-600)]"
                }`}
              >
                {GridIcon}
              </span>
            </button>
          </div>
          <ItemsPerPageSelectClient value={itemsPerPage} onChange={setItemsPerPage} />
          </div>
        </div>
      </div>

      {/* Mobile YMM Search */}
      <div className="lg:hidden mt-6">
        <YMMSearchSidebar
          initialYear={year}
          initialMake={make}
          initialModel={model}
        />
      </div>

      <div className="mt-10 flex gap-8">
        {/* Sidebar */}
        <aside className="hidden lg:block w-80 flex-shrink-0">
          <div className="sticky top-24 space-y-6">
            {/* YMM Search Widget */}
            <YMMSearchSidebar
              initialYear={year}
              initialMake={make}
              initialModel={model}
            />

            {/* Filters */}
            {searchData && (
              <SearchFilters
                categories={searchData.data.categories}
                productTypes={searchData.data.productTypes}
                selectedCategories={selectedCategories}
                selectedBrands={selectedBrands}
                onCategoriesChange={setSelectedCategories}
                onBrandsChange={setSelectedBrands}
              />
            )}
          </div>
        </aside>

        {/* Main Content */}
        <section className="flex-1 relative min-h-[400px]">
          {loading && (
            <div className="absolute inset-0 bg-white/70 z-10 flex items-center justify-center rounded-lg">
              <div className="w-8 h-8 border-4 border-[var(--color-secondary-300)] border-t-[var(--color-primary-500)] rounded-full animate-spin" />
            </div>
          )}

          {!loading && productsForGrid.length === 0 ? (
            <div className="text-center py-12">
              <h2 className="text-xl font-semibold text-[var(--color-secondary-800)]">
                No products found
              </h2>
              <p className="mt-2 text-[var(--color-secondary-600)]">
                Try adjusting your filters or search criteria.
              </p>
            </div>
          ) : !loading ? (
            <>
              {viewMode === "grid" ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {productsForGrid.map((product) => {
                    const href = `/product/${encodeURIComponent(product.node.slug)}`;
                    const imageUrl = getFullImageUrl(product.node.media?.[0]?.url) || "/images/Hero.png";
                    return (
                      <ProductCard
                        key={product.node.id}
                        id={product.node.id}
                        name={product.node.name}
                        image={imageUrl}
                        price={product.node.pricing?.priceRange?.start?.gross.amount || 0}
                        href={href}
                        category_id={product.node.category?.id || ""}
                        category={product.node.category?.name || ""}
                        onSale={false}
                      />
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-4">
                  {productsForGrid.map((product) => {
                    const href = `/product/${encodeURIComponent(product.node.slug)}`;
                    const imageUrl = getFullImageUrl(product.node.media?.[0]?.url) || "/images/Hero.png";
                    return (
                      <ListCard
                        key={product.node.id}
                        id={product.node.id}
                        name={product.node.name}
                        image={imageUrl}
                        price={product.node.pricing?.priceRange?.start?.gross.amount || 0}
                        href={href}
                        category_id={product.node.category?.id || ""}
                        category={product.node.category?.name || ""}
                        onSale={false}
                      />
                    );
                  })}
                </div>
              )}
            </>
          ) : null}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-16">
              <ReactPaginate
                pageCount={totalPages}
                forcePage={Math.max(0, Math.min(totalPages - 1, currentPage - 1))}
                onPageChange={({ selected }) => setCurrentPage(selected + 1)}
                marginPagesDisplayed={1}
                pageRangeDisplayed={2}
                previousLabel={
                  <p className="flex items-center gap-1">
                    <span className="size-5 text-black rotate-90">
                      {ChevronDownIcon}
                    </span>
                    Prev
                  </p>
                }
                nextLabel={
                  <p className="flex items-center gap-1 !text-[var(--color-secondary-600)] font-semibold">
                    Next
                    <span className="size-5 -rotate-90">{ChevronDownIcon}</span>
                  </p>
                }
                renderOnZeroPageCount={undefined}
                containerClassName="flex items-center justify-center gap-2 font-secondary"
                pageClassName="list-none"
                pageLinkClassName="px-3 py-2 !text-base bg-[var(--color-secondary-200)] text-gray-900 hover:opacity-80"
                previousClassName="list-none"
                previousLinkClassName="px-3 py-2 !text-base bg-[var(--color-secondary-200)] text-gray-700 hover:opacity-80 flex items-center gap-1"
                nextClassName="list-none"
                nextLinkClassName="px-3 py-2 !text-base bg-[var(--color-secondary-200)] text-gray-700 hover:opacity-80 flex items-center gap-1"
                activeClassName="list-none"
                activeLinkClassName="px-3 py-2 !text-base !bg-[var(--color-primary-600)] text-white border border-[var(--color-primary-600)]"
                disabledClassName="opacity-50 pointer-events-none"
                breakLabel={"..."}
                breakLinkClassName="px-2 !text-base text-gray-500"
              />
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="container mx-auto min-h-[100dvh] py-12 px-4 flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-[var(--color-secondary-300)] border-t-[var(--color-primary-500)] rounded-full animate-spin" />
        </div>
      }
    >
      <SearchPageContent />
    </Suspense>
  );
}
