import { MetadataRoute } from 'next'

// Dynamic content: blog posts (/blog/[slug]), products (/product/[slug]), categories (/category/[slug]), and brands (/brand/[slug])
export async function generateDynamicPagesSitemap(): Promise<MetadataRoute.Sitemap> {
  const dynamicPages: MetadataRoute.Sitemap = []

  try {
    // Get all dynamic content
    const blogPosts = await getBlogSitemapEntries()
    const products = await getProductSitemapEntries()
    const categories = await getCategorySitemapEntries()
    const brands = await getBrandSitemapEntries()

    dynamicPages.push(...blogPosts, ...products, ...categories, ...brands)
  } catch (error) {
    console.error('Error generating dynamic sitemap:', error)
  }

  return dynamicPages
}

export async function getBlogSitemapEntries(): Promise<MetadataRoute.Sitemap> {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
    // Import blog posts from the constant file
    const { blogPosts } = await import('../app/blog/constant')

    return blogPosts.map(post => ({
      url: `${baseUrl}/blog/${post.slug}`,
      lastModified: new Date(post.date),
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    }))
  } catch (error) {
    console.error('Error fetching blog posts for sitemap:', error)
    return []
  }
}

export async function getProductSitemapEntries(): Promise<MetadataRoute.Sitemap> {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
    const channel = process.env.NEXT_PUBLIC_CHANNEL || 'default-channel'

    // Import shop API to fetch products
    const { shopApi } = await import('../lib/api/shop')

    // Fetch all products from the API
    const response = await shopApi.getProductsByCategoriesAndProductTypes({
      channel,
      first: 100, // Adjust based on your needs, may need pagination
      sortField: 'DATE',
      sortDirection: 'DESC'
    })

    const products = response?.products?.edges || []

    return products.map(({ node }) => ({
      url: `${baseUrl}/product/${encodeURIComponent(node.slug)}`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    }))
  } catch (error) {
    console.error('Error fetching products for sitemap:', error)
    return []
  }
}

export async function getCategorySitemapEntries(): Promise<MetadataRoute.Sitemap> {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
    const channel = process.env.NEXT_PUBLIC_CHANNEL || 'default-channel'

    // Import shop API to fetch categories
    const { shopApi } = await import('../lib/api/shop')

    // Fetch all categories from the API
    const response = await shopApi.getGraphQLCategories({
      channel
    })

    const categories = response?.categories?.edges || []

    // Filter categories that have products and use their slugs
    return categories
      .filter(({ node }) => node.products.totalCount > 0)
      .map(({ node }) => ({
        url: `${baseUrl}/category/${encodeURIComponent(node.slug)}`,
        lastModified: new Date(),
        changeFrequency: 'weekly' as const,
        priority: 0.8,
      }))
  } catch (error) {
    console.error('Error fetching categories for sitemap:', error)
    return []
  }
}

export async function getBrandSitemapEntries(): Promise<MetadataRoute.Sitemap> {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'

    // Import shop API to fetch brands (product types)
    const { shopApi } = await import('../lib/api/shop')

    // Fetch all product types (brands) from the API
    const response = await shopApi.getGraphQLProductTypes({
      first: 100
    })

    const brands = response?.productTypes?.edges || []

    // Filter brands that have products and use their slugs
    return brands
      .filter(({ node }) => node.products.totalCount > 0)
      .map(({ node }) => ({
        url: `${baseUrl}/brand/${encodeURIComponent(node.slug)}`,
        lastModified: new Date(),
        changeFrequency: 'weekly' as const,
        priority: 0.8,
      }))
  } catch (error) {
    console.error('Error fetching brands for sitemap:', error)
    return []
  }
}

