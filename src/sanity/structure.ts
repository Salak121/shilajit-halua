import type { StructureResolver } from 'sanity/structure';
import { BillIcon } from '@sanity/icons/Bill';
import { CogIcon } from '@sanity/icons/Cog';
import { HomeIcon } from '@sanity/icons/Home';
import { PackageIcon } from '@sanity/icons/Package';
import { OrdersTool } from './components/OrdersTool';

export const structure: StructureResolver = (S) =>
  S.list()
    .id('root')
    .title('ম্যানেজমেন্ট')
    .items([
      S.listItem()
        .id('orders')
        .title('অর্ডার সমূহ')
        .icon(BillIcon)
        .child(S.component(OrdersTool).id('orders-overview').title('অর্ডার সমূহ')),
      S.divider(),
      S.listItem()
        .id('home')
        .title('হোম পেজের লেখা')
        .icon(HomeIcon)
        .child(
          S.document()
            .schemaType('homePage')
            .documentId('homePage')
            .title('হোম পেজের লেখা'),
        ),
      S.listItem()
        .id('orderSettings')
        .title('প্যাক, দাম ও কুপন')
        .icon(PackageIcon)
        .child(
          S.document()
            .schemaType('orderSettings')
            .documentId('orderSettings')
            .title('প্যাক, দাম ও কুপন'),
        ),
      S.listItem()
        .id('siteSettings')
        .title('সাইট সেটিংস')
        .icon(CogIcon)
        .child(
          S.document()
            .schemaType('siteSettings')
            .documentId('siteSettings')
            .title('সাইট সেটিংস'),
        ),
    ]);
