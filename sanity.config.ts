import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure'
import { studioTheme } from './src/sanity/theme';
import { schemaTypes } from './src/sanity/schemaTypes';
import { structure } from './src/sanity/structure';

const singletonTypes = new Set(['siteSettings', 'homePage', 'orderSettings']);

export default defineConfig({
  name: 'shilajitHalua',
  title: 'শিলাজিত হালুয়া',
  projectId: '4dl4ku3d',
  dataset: 'production',
  theme: studioTheme,
  plugins: [structureTool({ title: 'ম্যানেজমেন্ট', structure })],
  schema: {
    types: schemaTypes,
  },
  document: {
    newDocumentOptions: (previous, { creationContext }) =>
      creationContext.type === 'global'
        ? previous.filter((item) => !singletonTypes.has(item.templateId))
        : previous,
    actions: (previous, { schemaType }) =>
      singletonTypes.has(schemaType)
        ? previous.filter(
            (action) => !['delete', 'duplicate', 'unpublish'].includes(action?.action ?? ''),
          )
        : previous,
  },
});
