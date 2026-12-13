import { createI18nSearchAPI } from 'fumadocs-core/search/server';
import { i18n } from 'lib/i18n';
import { source } from 'lib/source';

export const { GET } = createI18nSearchAPI('advanced', {
  i18n,
  // Content loads on demand since Fumadocs MDX 16, so the index has to await it.
  indexes: async () =>
    Promise.all(
      source.getLanguages().flatMap(({ language, pages }) =>
        pages.map(async (page) => ({
          title: page.data.title,
          description: page.data.description,
          structuredData: await page.data.structuredData(),
          id: page.url,
          url: page.url,
          locale: language,
        })),
      ),
    ),
});
