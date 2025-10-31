"use client";

import { ProductCard } from "@/app/components/reuseableUI/productCard";
import {
  shopApi,
  type GraphQLCategory,
  type GraphQLProductType,
} from "@/lib/api/shop";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState, useMemo } from "react";
import ReactPaginate from "react-paginate";
import { FiltersCollapsible } from "../components/filtersCollapsible";
import Breadcrumb from "../components/reuseableUI/breadcrumb";
import Heading from "../components/reuseableUI/heading";
import { SortDropdown } from "../components/sortDropdown";
import { productBreadcrumbItems } from "../utils/constant";
import { ShopEmptyState } from "./components/shopEmptyState";
import { ListIcon } from "../utils/svgs/listIcon";
import { GridIcon } from "../utils/svgs/GridIcon";
import ListCard from "../components/reuseableUI/listCard";
import { ChevronDownIcon } from "../utils/svgs/chevronDownIcon";
import ShopMobileFilters from "../components/shop/ShopMobileFilters";

type ViewMode = "grid" | "list";
type SimpleProduct = {
  id: string;
  name: string;
  slug: string;
  image_url: string;
  price: number;
  category: string;
};

type HierarchicalCategory = {
  id: string;
  name: string;
  level: number;
  count: number;
  children: HierarchicalCategory[];
};

// Helper function to build hierarchical category structure
function buildCategoryHierarchy(categories: GraphQLCategory[]): HierarchicalCategory[] {
  const categoryMap = new Map<string, HierarchicalCategory>();
  const rootCategories: HierarchicalCategory[] = [];

  // First pass: create all categories
  categories.forEach(cat => {
    categoryMap.set(cat.id, {
      id: cat.id,
      name: cat.name,
      level: cat.level,
      count: cat.products.totalCount,
      children: []
    });
  });

  // Second pass: build hierarchy
  categories.forEach(cat => {
    const hierarchicalCat = categoryMap.get(cat.id)!;
    
    if (cat.parent) {
      const parentCat = categoryMap.get(cat.parent.id);
      if (parentCat) {
        parentCat.children.push(hierarchicalCat);
      } else {
        // If parent not found, treat as root
        rootCategories.push(hierarchicalCat);
      }
    } else {
      // No parent, it's a root category
      rootCategories.push(hierarchicalCat);
    }
  });

  // Sort categories by name at each level
  const sortCategories = (cats: HierarchicalCategory[]) => {
    cats.sort((a, b) => a.name.localeCompare(b.name));
    cats.forEach(cat => sortCategories(cat.children));
  };
  
  sortCategories(rootCategories);
  return rootCategories;
}

// Helper function to convert to CategoryNode format for FiltersCollapsible
type CategoryNodeConverted = {
  id: string;
  name: string;
  product_count: number;
  children?: CategoryNodeConverted[];
};

function convertToCategoryNodes(categories: HierarchicalCategory[]): CategoryNodeConverted[] {
  return categories.map(cat => ({
    id: cat.id,
    name: cat.name,
    product_count: cat.count,
    children: cat.children.length > 0 ? convertToCategoryNodes(cat.children) : undefined
  }));
}

function ShopPageInner() {
  const [products, setProducts] = useState<SimpleProduct[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 9;
  const [cursors, setCursors] = useState<{ [page: number]: string | null }>({ 1: null });
  const [pageInfo, setPageInfo] = useState<{ hasNextPage: boolean; hasPreviousPage: boolean; startCursor: string | null; endCursor: string | null } | null>(null);

  // Filter data
  const [categories, setCategories] = useState<GraphQLCategory[]>([]);
  const [hierarchicalCategories, setHierarchicalCategories] = useState<HierarchicalCategory[]>([]);
  const [productTypes, setProductTypes] = useState<GraphQLProductType[]>([]);
  const [filtersLoading, setFiltersLoading] = useState(true);

  // Selected filters
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<Set<string>>(new Set());
  const [selectedProductTypeIds, setSelectedProductTypeIds] = useState<Set<string>>(new Set());
  
  // Flag to prevent URL sync during initialization
  const [isInitialized, setIsInitialized] = useState(false);

  const searchParams = useSearchParams();
  
  const SORT_OPTIONS = useMemo(() => [
    { key: "new", label: "New Items", sortField: "DATE" as const, sortDirection: "ASC" as const },
    { key: "price_desc", label: "Price: High to Low", sortField: "PRICE" as const, sortDirection: "DESC" as const },
    { key: "price_asc", label: "Price: Low to High", sortField: "PRICE" as const, sortDirection: "ASC" as const },
  ], []);
  const [sortKey, setSortKey] = useState<string>("new");

  const loadFilters = useCallback(async () => {
    try {
      setFiltersLoading(true);
      const channel = "default-channel";
      
      const [categoriesResponse, productTypesResponse] = await Promise.all([
        shopApi.getGraphQLCategories({ channel }),
        shopApi.getGraphQLProductTypes({}),
      ]);

      const categoryNodes = categoriesResponse.categories.edges.map(edge => edge.node);
      setCategories(categoryNodes);
      setHierarchicalCategories(buildCategoryHierarchy(categoryNodes));
      setProductTypes(productTypesResponse.productTypes.edges.map(edge => edge.node));
    } catch (error) {
      console.error("Error loading filters:", error);
    } finally {
      setFiltersLoading(false);
    }
  }, []);

  const loadProducts = useCallback(
    async (page = 1, customFilters?: { categoryIds?: string[], productTypeIds?: string[], sortKey?: string }) => {
      try {
        setLoading(true);

        // Use custom filters if provided, otherwise use current state
        const categoryIds = customFilters?.categoryIds ?? (selectedCategoryIds.size > 0 ? Array.from(selectedCategoryIds) : undefined);
        const productTypeIds = customFilters?.productTypeIds ?? (selectedProductTypeIds.size > 0 ? Array.from(selectedProductTypeIds) : undefined);
        const currentSortKey = customFilters?.sortKey ?? sortKey;

        // Use a default channel - you might want to make this configurable
        const channel = "default-channel";
        
        // Get cursor for the requested page
        const after = cursors[page] || null;

        // Get sorting parameters
        const selectedSort = SORT_OPTIONS.find(option => option.key === currentSortKey);
        const sortField = selectedSort?.sortField || "DATE";
        const sortDirection = selectedSort?.sortDirection || "ASC";

        const response = await shopApi.getProductsByCategoriesAndProductTypes({
          categoryIds,
          productTypeIds,
          channel,
          first: pageSize,
          after: after || undefined,
          sortField,
          sortDirection,
        });

        // Transform GraphQL products to simple products
        const products = response.products.edges.map((edge) => {
          const graphqlProduct = edge.node;
          const media = graphqlProduct.media?.[0];
          const pricing = graphqlProduct.pricing?.priceRange;
          const price = pricing?.start?.gross?.amount || 0;

          return {
            id: graphqlProduct.id,
            name: graphqlProduct.name,
            slug: graphqlProduct.slug,
            image_url: media?.url || "/images/Hero.png",
            price: price,
            category: graphqlProduct.category?.name || "",
          };
        });

        setProducts(products);
        setTotalCount(response.products.totalCount);
        setPageInfo(response.products.pageInfo);
        
        // Store cursor for next page if available
        if (response.products.pageInfo.hasNextPage && response.products.pageInfo.endCursor) {
          setCursors(prev => ({
            ...prev,
            [page + 1]: response.products.pageInfo.endCursor
          }));
        }
        
        setLoading(false);
      } catch (error) {
        console.error("Error loading products:", error);
        setProducts([]);
        setTotalCount(0);
        setPageInfo(null);
        setLoading(false);
      }
    },
    [cursors, pageSize, SORT_OPTIONS, selectedCategoryIds, selectedProductTypeIds, sortKey]
  );

  // Initialize filters and load data on mount
  useEffect(() => {
    const initializeData = async () => {
      try {
        // First load filters
        await loadFilters();
      } catch (error) {
        console.error("Error loading filters:", error);
      }
    };
    
    initializeData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Initialize as ready once filters are loaded
  useEffect(() => {
    if (!filtersLoading && categories.length > 0 && !isInitialized) {
      setIsInitialized(true);
    }
  }, [filtersLoading, categories.length, isInitialized]);

  // Load products when filters or sort change
  useEffect(() => {
    if (!filtersLoading && categories.length > 0) {
      setCurrentPage(1);
      setCursors({ 1: null });
      setPageInfo(null);
      
      const categoryIds = selectedCategoryIds.size > 0 ? Array.from(selectedCategoryIds) : undefined;
      const productTypeIds = selectedProductTypeIds.size > 0 ? Array.from(selectedProductTypeIds) : undefined;
      
      loadProducts(1, { categoryIds, productTypeIds, sortKey });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtersLoading, categories.length, selectedCategoryIds, selectedProductTypeIds, sortKey]);

  // No URL sync - filters work entirely via API without changing URL

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const hasNextPage = pageInfo?.hasNextPage ?? false;
  const effectiveTotalPages = hasNextPage ? Math.max(totalPages, currentPage + 1) : currentPage;

  const handlePageChange = async ({ selected }: { selected: number }) => {
    const targetPage = selected + 1;
    setCurrentPage(targetPage);
    await loadProducts(targetPage);
    if (typeof window !== "undefined") {
      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    }
  };

  return (
    <div className="container mx-auto  py-10 xl:py-24 px-2">
      {/* Navigation */}
      <Breadcrumb items={productBreadcrumbItems} />

      <div className="flex w-full flex-col md:flex-row justify-between md:items-center">
        <Heading className="mt-5" content={"Products"} />
        <div className="flex items-center gap-2 md:gap-3 w-full md:w-auto">
          <SortDropdown
            sortOptions={SORT_OPTIONS}
            sortKey={sortKey}
            setSortKey={setSortKey}
          />
          {/* Mobile Filter Button */}
          <div className="lg:hidden">
            <ShopMobileFilters
              categories={categories}
              productTypes={productTypes}
              selectedCategoryIds={Array.from(selectedCategoryIds)}
              selectedProductTypeIds={Array.from(selectedProductTypeIds)}
              onCategoryChange={(ids) => setSelectedCategoryIds(new Set(ids))}
              onProductTypeChange={(ids) => setSelectedProductTypeIds(new Set(ids))}
              filtersLoading={filtersLoading}
            />
          </div>
          <div className="flex items-center transition-all ease-in-out duration-300 p-1 bg-[var(--color-secondary-100)] ">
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
        </div>
      </div>

      <div className="mt-10 flex gap-[64px]">
        {/* Left Filters Sidebar - Hidden on mobile */}
        <aside className="hidden lg:flex w-full flex-col gap-10 max-w-[336px] h-fit">
          <FiltersCollapsible
            title="Categories"
            categoryTree={{
              data: convertToCategoryNodes(hierarchicalCategories),
              selected: Array.from(selectedCategoryIds),
              onChange: (ids: string[]) => {
                setSelectedCategoryIds(new Set(ids));
                setCurrentPage(1);
              },
              loading: filtersLoading,
            }}
          />

          <FiltersCollapsible
            title="Product Types"
            list={{
              items: productTypes.map(productType => ({
                id: productType.id,
                label: productType.name,
                count: productType.products.totalCount,
              })),
              selected: Array.from(selectedProductTypeIds),
              onChange: (ids: string[]) => {
                setSelectedProductTypeIds(new Set(ids));
                setCurrentPage(1);
              },
              loading: filtersLoading,
            }}
            defaultOpen={true}
          />
        </aside>

        {/* Right content */}
        <section className="flex-1">
          {/* Loading skeletons */}
          {loading && (
          <>
            {viewMode === "grid" ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {Array.from({ length: pageSize }).map((_, i) => (
                  <div
                    key={`skeleton-grid-${i}`}
                    className="animate-pulse h-[568px] w-full bg-white"
                  >
                    <div className="h-full bg-gray-200" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {Array.from({ length: pageSize }).map((_, i) => (
                  <div
                    key={`skeleton-list-${i}`}
                    className="animate-pulse border border-[var(--color-secondary-200)] bg-white flex gap-4"
                  >
                    <div className="h-24 w-24 bg-gray-200" />
                    <div className="flex-1 p-4">
                      <div className="h-4 bg-gray-200 w-3/4 mb-2" />
                      <div className="h-4 bg-gray-200 w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* Products */}
        {!loading && products?.length > 0 && (
          <>
            {viewMode === "grid" ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {products.map((p) => {
                  const href = `/product/${encodeURIComponent(p.slug)}`;
                  return (
                    <ProductCard
                      key={p.id}
                      id={p.id}
                      name={p.name}
                      image={p.image_url}
                      href={href}
                      price={p.price}
                      category_id={p.category}
                      category={p.category}
                      onSale={false}
                    />
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {products.map((p) => {
                  const href = `/product/${encodeURIComponent(p.slug)}`;
                  return (
                    <ListCard
                      key={p.id}
                      id={p.id}
                      name={p.name}
                      image={p.image_url}
                      href={href}
                      price={p.price}
                      category_id={p.category}
                      category={p.category}
                      onSale={false}
                    />
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* Empty state */}
        {!loading && products?.length === 0 && <ShopEmptyState />}

        {/* Pagination */}
        {products?.length > 0 && (
          <div className="mt-16">
            <ReactPaginate
              pageCount={effectiveTotalPages}
              forcePage={Math.max(
                0,
                Math.min(effectiveTotalPages - 1, currentPage - 1)
              )}
              onPageChange={handlePageChange}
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

export default function ShopPage() {
  return (
    <Suspense>
      <ShopPageInner />
    </Suspense>
  );
}