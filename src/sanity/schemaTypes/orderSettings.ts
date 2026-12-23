import { defineField, defineType } from 'sanity';

export const orderSettings = defineType({
  name: 'orderSettings',
  title: 'প্যাক, দাম ও কুপন',
  type: 'document',
  groups: [
    { name: 'packs', title: 'প্যাক ও দাম', default: true },
    { name: 'delivery', title: 'ডেলিভারি এলাকা' },
    { name: 'coupons', title: 'কুপন' },
    { name: 'offer', title: 'অফার ও স্টক' },
    { name: 'images', title: 'ছবি' },
  ],
  fields: [
    defineField({
      name: 'packs',
      title: 'স্যাম্পল প্যাকসমূহ',
      type: 'array',
      group: 'packs',
      description: 'প্রথম প্যাকটিই ডিফল্ট থাকবে, যদি আলাদা করে কোনো প্যাক ডিফল্ট না করা হয়।',
      of: [
        {
          type: 'object',
          name: 'productPack',
          fields: [
            defineField({
              name: 'title',
              title: 'প্যাকের নাম',
              type: 'string',
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: 'sub',
              title: 'সংক্ষিপ্ত বিবরণ',
              description: 'প্রোডাক্ট কার্ড ও অর্ডার বক্সে দেখা যাবে।',
              type: 'text',
              rows: 2,
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: 'image',
              title: 'প্যাকের ছবি',
              description: 'প্রোডাক্ট কার্ড ও অর্ডার বক্সে এই ছবিটিই দেখা যাবে।',
              type: 'image',
              options: { hotspot: true },
              fields: [
                defineField({
                  name: 'alt',
                  title: 'ছবির বর্ণনা (alt)',
                  type: 'string',
                }),
              ],
            }),
            defineField({
              name: 'badge',
              title: 'কার্ডের ব্যাজ (ঐচ্ছিক)',
              description: 'যেমন: সবচেয়ে জনপ্রিয় / সাশ্রয় ৳৫০০',
              type: 'string',
            }),
            defineField({
              name: 'price',
              title: 'বিক্রয় মূল্য (টাকা)',
              type: 'number',
              validation: (Rule) => Rule.required().integer().min(1),
            }),
            defineField({
              name: 'oldPrice',
              title: 'পুরোনো দাম (ঐচ্ছিক)',
              description: 'দিলে কার্ডে কাটা দাম হিসেবে দেখা যাবে।',
              type: 'number',
              validation: (Rule) => Rule.integer().min(0),
            }),
            defineField({
              name: 'isDefault',
              title: 'ডিফল্ট নির্বাচিত প্যাক',
              type: 'boolean',
              initialValue: false,
            }),
          ],
          validation: (Rule) =>
            Rule.custom((value?: { price?: number; oldPrice?: number }) => {
              if (value?.oldPrice && value.price && value.oldPrice <= value.price) {
                return 'পুরোনো দাম বর্তমান বিক্রয় মূল্যের চেয়ে বেশি হতে হবে।';
              }
              return true;
            }),
          preview: {
            select: { title: 'title', price: 'price', oldPrice: 'oldPrice', media: 'image' },
            prepare: ({ title, price, oldPrice, media }) => ({
              title: title || 'নতুন প্যাক',
              subtitle: oldPrice ? `৳${price} (আগে ৳${oldPrice})` : `৳${price ?? 0}`,
              media,
            }),
          },
        },
      ],
      validation: (Rule) =>
        Rule.required()
          .min(1)
          .max(8)
          .custom((packs?: { isDefault?: boolean }[]) => {
            const defaults = (packs ?? []).filter((pack) => pack?.isDefault).length;
            return defaults <= 1 ? true : 'একটিমাত্র প্যাক ডিফল্ট হিসেবে নির্বাচন করা যাবে।';
          }),
    }),

    defineField({
      name: 'deliveryAreas',
      title: 'ডেলিভারি এলাকাসমূহ',
      type: 'array',
      group: 'delivery',
      of: [
        {
          type: 'object',
          name: 'deliveryArea',
          fields: [
            defineField({
              name: 'label',
              title: 'এলাকার নাম',
              type: 'string',
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: 'charge',
              title: 'ডেলিভারি চার্জ (টাকা)',
              type: 'number',
              validation: (Rule) => Rule.required().integer().min(0),
            }),
            defineField({
              name: 'isDefault',
              title: 'ডিফল্ট নির্বাচিত এলাকা',
              type: 'boolean',
              initialValue: false,
            }),
          ],
          preview: {
            select: { title: 'label', subtitle: 'charge' },
            prepare: ({ title, subtitle }) => ({
              title: title || 'নতুন এলাকা',
              subtitle: `৳${subtitle ?? 0}`,
            }),
          },
        },
      ],
      validation: (Rule) =>
        Rule.required()
          .min(1)
          .max(6)
          .custom((areas?: { isDefault?: boolean }[]) => {
            const defaults = (areas ?? []).filter((area) => area?.isDefault).length;
            return defaults <= 1 ? true : 'একটিমাত্র এলাকা ডিফল্ট নির্বাচন করা যাবে।';
          }),
    }),

    defineField({
      name: 'coupons',
      title: 'কুপন কোডসমূহ',
      type: 'array',
      group: 'coupons',
      description: 'কোড বড় হাতের ইংরেজি অক্ষর ও সংখ্যায় লিখুন। নিষ্ক্রিয় কুপন সাইটে কাজ করবে না।',
      of: [
        {
          type: 'object',
          name: 'coupon',
          fields: [
            defineField({
              name: 'code',
              title: 'কুপন কোড',
              type: 'string',
              validation: (Rule) =>
                Rule.required().custom((code?: string) => {
                  if (!code) return true;
                  return code === code.trim().toUpperCase() && /^[A-Z0-9_-]{2,24}$/.test(code)
                    ? true
                    : 'কোড বড় হাতের ইংরেজি অক্ষর/সংখ্যায় লিখুন (যেমন HALUWA100)।';
                }),
            }),
            defineField({
              name: 'amount',
              title: 'ছাড়ের পরিমাণ (টাকা)',
              type: 'number',
              validation: (Rule) => Rule.required().integer().min(1),
            }),
            defineField({
              name: 'active',
              title: 'সক্রিয়',
              type: 'boolean',
              initialValue: true,
            }),
          ],
          preview: {
            select: { title: 'code', subtitle: 'amount', active: 'active' },
            prepare: ({ title, subtitle, active }) => ({
              title: title || 'নতুন কুপন',
              subtitle: `৳${subtitle ?? 0} ছাড়${active === false ? ' • নিষ্ক্রিয়' : ''}`,
            }),
          },
        },
      ],
      validation: (Rule) => Rule.max(20),
    }),

    defineField({
      name: 'offer',
      title: 'অফার টাইমার ও স্টক',
      type: 'object',
      group: 'offer',
      fields: [
        defineField({
          name: 'timerHours',
          title: 'টাইমার কত ঘণ্টার',
          type: 'number',
          initialValue: 72,
          validation: (Rule) => Rule.required().integer().min(1).max(720),
        }),
        defineField({
          name: 'stockNote',
          title: 'স্টকের লেখা',
          type: 'string',
          initialValue: 'মাত্র ২৩টি স্যাম্পল প্যাক বাকি',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'stockPercent',
          title: 'স্টক বারের শতাংশ',
          description: 'কতটা ভরাট দেখাবে (০–১০০)।',
          type: 'number',
          initialValue: 72,
          validation: (Rule) => Rule.required().integer().min(0).max(100),
        }),
      ],
    }),

    defineField({
      name: 'productImage',
      title: 'প্রোডাক্ট কার্ডের ছবি',
      type: 'image',
      group: 'images',
      options: { hotspot: true },
      fields: [
        defineField({
          name: 'alt',
          title: 'ছবির বর্ণনা (alt)',
          type: 'string',
          initialValue: 'শিলাজিত হালুয়া স্যাম্পল প্যাক',
        }),
      ],
    }),
    defineField({
      name: 'packThumb',
      title: 'অর্ডার বক্সের ছোট ছবি',
      type: 'image',
      group: 'images',
      options: { hotspot: true },
    }),
  ],
  preview: {
    select: { title: 'packs.0.title', subtitle: 'packs.0.price' },
    prepare: () => ({ title: 'প্যাক, দাম ও কুপন' }),
  },
});
