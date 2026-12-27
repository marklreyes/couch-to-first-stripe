import { getCollection, type CollectionEntry } from 'astro:content';

export type Post = CollectionEntry<'blog'>;

// Drafts show in `npm run dev` and on Netlify deploy previews, never in production.
const showDrafts = import.meta.env.DEV || process.env.CONTEXT === 'deploy-preview';

export async function getPosts(): Promise<Post[]> {
  const posts = await getCollection('blog', ({ data }) => showDrafts || !data.draft);
  return posts.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
}

export const postPath = (post: Post) => `/blog/${post.id}/`;

export const lastModified = (post: Post) => post.data.updatedDate ?? post.data.pubDate;

// Frontmatter dates parse as midnight UTC, so format in UTC to keep the day right.
export const isoDate = (date: Date) => date.toISOString().slice(0, 10);
export const displayDate = (date: Date) =>
  date.toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' });
