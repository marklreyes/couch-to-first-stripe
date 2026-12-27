import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: ({ image }) => z
    .object({
      title: z.string(),
      // Shown under the headline, on the blog index, and in search results.
      description: z.string().max(160),
      pubDate: z.coerce.date(),
      // Only set after a real content change, not a typo fix.
      updatedDate: z.coerce.date().optional(),
      // Feature image: shown on the post and in link previews, cropped to
      // 1200x630. Without one, link previews use the site's default image.
      image: image().optional(),
      imageAlt: z.string().optional(),
      draft: z.boolean().default(false),
    })
    .refine((post) => !post.updatedDate || post.updatedDate >= post.pubDate, {
      message: 'updatedDate must not be earlier than pubDate',
      path: ['updatedDate'],
    })
    .refine((post) => !post.image || post.imageAlt, {
      message: 'imageAlt is required when image is set: describe the picture in a few words',
      path: ['imageAlt'],
    }),
});

export const collections = { blog };
