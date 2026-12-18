import { ParsedArticle } from './RssFetcher'
import { downloadAndUploadImage } from '@/infrastructure/storage/imageUploader'
import { decodeEntities } from '@/lib/decodeEntities'
import { fetchWithTimeout } from '@/lib/fetchWithTimeout'

interface WPPost {
  id: number
  link: string
  date: string
  date_gmt: string
  title: { rendered: string }
  excerpt: { rendered: string }
  _embedded?: {
    'wp:featuredmedia'?: Array<{ source_url?: string }>
  }
}

export async function fetchAdceutaOfficialNews(limit = 15): Promise<ParsedArticle[]> {
  const res = await fetchWithTimeout(
    `https://adceutafc.com/wp-json/wp/v2/posts?per_page=${limit}&_embed=1`,
    {
      headers: { 'User-Agent': 'FunHubCeuta/1.0' },
      next: { revalidate: 0 },
    },
    15_000
  )

  if (!res.ok) return []

  const posts: WPPost[] = await res.json()

  // Process posts: download + upload images to Supabase Storage
  const articles = await Promise.all(
    posts.map(async (post) => {
      const rawImageUrl = post._embedded?.['wp:featuredmedia']?.[0]?.source_url ?? null
      const title = decodeEntities(post.title.rendered.replace(/<[^>]+>/g, '').trim())
      const description = decodeEntities(
        post.excerpt.rendered.replace(/<[^>]+>/g, '').trim()
      ).slice(0, 300)

      // Download image and store in Supabase Storage to avoid hotlink issues.
      // If upload fails, fall back to the raw WP URL so the backfill cron can retry later.
      let imageUrl: string | null = rawImageUrl
      if (rawImageUrl) {
        const stored = await downloadAndUploadImage(rawImageUrl, `adceuta-${post.id}`)
        if (stored) imageUrl = stored
      }

      return {
        externalId: `adceuta-wp-${post.id}`,
        title,
        description: description || null,
        url: post.link,
        imageUrl,
        source: 'oficial',
        publishedAt: new Date(post.date_gmt + 'Z').toISOString(),
      }
    })
  )

  return articles
}
