import { loader } from 'fumadocs-core/source';
import { pageSchema } from 'fumadocs-core/source/schema';
import { defineCollections, defineDocs } from 'fumadocs-mdx/macro';
import { icons } from 'lucide-react';
import { createElement } from 'react';
import { z } from 'zod';

import { i18n } from './i18n';

/**
 * Collections live in the app with the Macro API (Fumadocs MDX 16), so there is
 * no generated `collections/*` entry and no `postinstall` step to run.
 */
const docs = defineDocs({
  dir: 'content/docs',
  docs: {
    schema: pageSchema.extend({
      title: z.string(),
      description: z.string(),
    }),
    lastModified: true,
  },
});

const blogCollection = defineCollections({
  type: 'doc',
  dir: 'content/blog',
  schema: pageSchema.extend({
    title: z.string(),
    description: z.string(),
    date: z.string().date().or(z.date()),
  }),
});

const pageCollection = defineCollections({
  type: 'doc',
  dir: 'content/page',
  schema: pageSchema.extend({
    title: z.string(),
    description: z.string(),
  }),
});

export const source = loader({
  i18n,
  baseUrl: '/docs',
  source: docs.toFumadocsSource(),
  icon(icon) {
    if (icon && icon in icons)
      return createElement(icons[icon as keyof typeof icons]);
  },
});

export const blog = loader({
  i18n,
  baseUrl: '/blog',
  source: blogCollection.toFumadocsSource(),
});

export const pages = loader({
  i18n,
  baseUrl: '/page',
  source: pageCollection.toFumadocsSource(),
});

export type Page = ReturnType<typeof source.getPages>[number];
