import CategorySwiper from "./categorySwiper"
import EmptyState from "../reuseableUI/emptyState"
import Heading from "../reuseableUI/heading"
import { shopApi } from "@/lib/api/shop"

export const CategoryGrid = async () => {
  // Category shape expected by CategorySwiper (id, name, slug, optional backgroundImage, description)
  let categories: Array<{
    id: string
    name: string
    slug: string
    backgroundImage?: { url: string } | null
    description?: string
  }> = []

  try {
    // Get the channel from environment or use default
    const channel = process.env.NEXT_PUBLIC_CHANNEL || "default-channel"
    
    // Fetch categories from GraphQL API
    const categoriesResponse = await shopApi.getGraphQLCategories({ 
      channel 
    })

    // Transform GraphQL categories to CategorySwiper's expected shape
    // Only show parent categories (categories without a parent)
    categories = categoriesResponse.categories.edges
      .filter(edge =>
        !edge.node.parent && // Only parent categories (no parent)
        edge.node.products.totalCount > 0 // Only categories with products
      )
      .map((edge) => ({
        id: edge.node.id,
        name: edge.node.name,
        slug: edge.node.slug, // Use Saleor's slug field for SEO-friendly URLs
        backgroundImage: edge.node.backgroundImage ? {
          url: edge.node.backgroundImage.url
        } : null,
        description: edge.node.name,
      }))
  } catch (error) {
    console.error("[CategoryGrid] Error fetching categories:", error)
    // categories remains empty array, will show empty state
  }

  return (
    <section
      className="py-12 px-4 md:px-6 md:py-16 lg:py-24 lg:px-0"
      style={{
        backgroundColor: "var(--color-secondary-50)",
      }}
    >
      {!categories.length ? (
        <div className="container mx-auto">
          <div className="flex w-full items-center justify-between ">
            <Heading content="Shop by Category" />
          </div>
          <EmptyState
            text="No categories available"
            textParagraph="Categories will appear here once they are added"
            className="h-[20vh] mt-16"
          />
        </div>
      ) : (
        <CategorySwiper categories={categories} />
      )}
    </section>
  )
}
