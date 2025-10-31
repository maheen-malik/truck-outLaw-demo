import { Suspense } from "react"
import type { Metadata } from "next"
import { SkeletonLoader } from "./components/reuseableUI/skeletonLoader"
import { BundleProducts } from "./components/showroom/bundleProducts"
import { BrandsSwiper } from "./components/showroom/brandsSwiper"
import { CategoryGrid } from "./components/showroom/categoryGrid"
import { OffersSwiper } from "./components/showroom/offersSwiper"
import { ProductGrid } from "./components/showroom/productGrid"
import { PromotionsSwiper } from "./components/showroom/promotionsSwiper"
import { ShowroomHeroCarousel } from "./components/showroom/showroomHeroCarousel"
import { TestimonialsGrid } from "./components/showroom/testimonialsGrid"
import { getStoreName } from "./utils/branding"

export const metadata: Metadata = {
  title: `Home - ${getStoreName()}`,
  description: "Discover our featured products, best sellers, and exclusive offers. Shop quality products with fast shipping and satisfaction guarantee.",
}

export default function Home() {
  return (
    <>
      <Suspense fallback={<SkeletonLoader type="hero" />}>
        <ShowroomHeroCarousel slides={[]} />
      </Suspense>

      <div className="flex flex-col ">
        {/* Featured Products */}
        <>
          <Suspense
            fallback={
              <div className="container mx-auto m-24 flex flex-col gap-16">
                <div className="w-full max-w-3xs bg-gray-200   animate-pulse rounded h-12" />
                <div className="grid grid-cols-2 md:grid-cols-3  lg:grid-cols-5 gap-3">
                  <SkeletonLoader type="product" count={5} />
                </div>
              </div>
            }
          >
            <ProductGrid
              heading={"FEATURED PRODUCTS"}
              collection="featured-products"
              count={4}
            />
          </Suspense>
        </>

        {/* Categories */}
        <>
          <Suspense
            fallback={
              <div className="container mx-auto m-24 flex flex-col gap-16">
                <div className="w-full flex justify-between items-center">
                  <div className="w-full max-w-3xs bg-gray-200   animate-pulse rounded h-12" />
                  <div className="flex gap-2">
                    <div className="rounded-full size-10 bg-gray-200 animate-pulse " />
                    <div className="rounded-full size-10 bg-gray-200 animate-pulse " />
                  </div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                  <SkeletonLoader type="category" count={5} />
                </div>
              </div>
            }
          >
            <CategoryGrid />
          </Suspense>
        </>

        {/* Slider */}
        <Suspense
          fallback={
            <div className="w-full h-[704px] bg-gray-200 animate-pulse" />
          }
        >
          <PromotionsSwiper slides={[]} />
        </Suspense>

        {/* Best Sellers */}
        <>
          <Suspense
            fallback={
              <div className="container mx-auto m-24 flex flex-col gap-16">
                <div className="w-full max-w-3xs bg-gray-200   animate-pulse rounded h-12" />
                <div className="grid grid-cols-2 md:grid-cols-3  lg:grid-cols-5 gap-3">
                  <SkeletonLoader type="product" count={5} />
                </div>
              </div>
            }
          >
            <ProductGrid
              heading={"Best Sellers"}
              collection="best-sellers"
              count={4}
            />
          </Suspense>
        </>

        {/* Bundle Products */}
        <>
          <Suspense
            fallback={
              <div className="container mx-auto m-24 flex flex-col gap-16">
                <div className="w-full flex justify-between items-center">
                  <div className="w-full max-w-3xs bg-gray-200   animate-pulse rounded h-12" />
                  <div className="rounded w-28 h-8 bg-gray-200 animate-pulse " />
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                  <SkeletonLoader type="category" count={5} />
                </div>
              </div>
            }
          >
            <BundleProducts collection="bundle-2" />
          </Suspense>
        </>
        <Suspense
          fallback={
            <div
              className="py-24"
              style={{ backgroundColor: "var(--color-secondary-50)" }}
            >
              <div className="container mx-auto">
                <div className="w-full max-w-3xs bg-gray-200 animate-pulse rounded h-12 mb-16" />
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[1, 2, 3].map((item) => (
                    <div
                      key={item}
                      className="bg-gray-200 rounded-lg p-8 animate-pulse h-64"
                    >
                      <div className="h-4 bg-gray-300 rounded w-3/4 mb-4"></div>
                      <div className="space-y-2 mb-6">
                        <div className="h-4 bg-gray-300 rounded"></div>
                        <div className="h-4 bg-gray-300 rounded w-5/6"></div>
                        <div className="h-4 bg-gray-300 rounded w-4/6"></div>
                      </div>
                      <div className="flex items-center gap-3 mt-auto">
                        <div className="w-10 h-10 bg-gray-300 rounded-full"></div>
                        <div className="h-4 bg-gray-300 rounded w-24"></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          }
        >
          <TestimonialsGrid first={6} />
        </Suspense>

        {/* Brands */}
        <Suspense
          fallback={
            <div
              className="py-24"
              style={{ backgroundColor: "var(--color-secondary-50)" }}
            >
              <div className="container mx-auto">
                <div className="w-full max-w-3xs bg-gray-200 animate-pulse rounded h-12 mb-16" />
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
                  {[1, 2, 3, 4, 5].map((item) => (
                    <div
                      key={item}
                      className="bg-gray-200 rounded-lg p-6 animate-pulse h-32"
                    >
                      <div className="h-16 bg-gray-300 rounded mb-4"></div>
                      <div className="h-4 bg-gray-300 rounded w-3/4"></div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          }
        >
          <BrandsSwiper />
        </Suspense>

        {/* Slider */}
        <Suspense
          fallback={
            <div className="w-full h-[664px] container mx-auto bg-gray-200 animate-pulse" />
          }
        >
          <OffersSwiper />
        </Suspense>
      </div>
    </>
  )
}
