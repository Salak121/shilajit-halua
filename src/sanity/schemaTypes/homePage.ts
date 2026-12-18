import { defineField, defineType } from 'sanity';
import { ICON_OPTIONS } from './iconOptions';

export const homePage = defineType({
  name: 'homePage',
  title: 'হোম পেজ',
  type: 'document',
  groups: [
    { name: 'hero', title: 'হিরো', default: true },
    { name: 'about', title: 'পরিচিতি' },
    { name: 'products', title: 'পণ্য ও সুবিধা' },
    { name: 'details', title: 'বিস্তারিত' },
    { name: 'order', title: 'অর্ডার সেকশন' },
    { name: 'faq', title: 'প্রশ্নোত্তর' },
    { name: 'closing', title: 'শেষ অংশ' },
  ],
  fields: [
    defineField({
      name: 'hero',
      title: 'হিরো সেকশন',
      type: 'object',
      group: 'hero',
      options: { collapsible: false },
      fields: [
        defineField({
          name: 'eyebrow',
          title: 'উপরের ছোট লেখা',
          type: 'string',
          initialValue: '৫০০ / ১,০০০ / ১,৫০০ টাকা • ভেষজ স্যাম্পল প্যাক',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'titleLine1',
          title: 'বড় শিরোনাম — প্রথম লাইন',
          type: 'string',
          initialValue: 'আগে শরীর সাক্ষী দিক,',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'titleLine2',
          title: 'বড় শিরোনাম — দ্বিতীয় লাইনের সাধারণ অংশ',
          type: 'string',
          initialValue: 'তারপর',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'highlight',
          title: 'বড় শিরোনাম — সবুজ হাইলাইট',
          type: 'string',
          initialValue: 'বড় কোর্স।',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'lead',
          title: 'হিরোর অনুচ্ছেদ',
          type: 'text',
          rows: 4,
          initialValue:
            'টাইমিং ও উত্তেজনা সমস্যার ভেষজ সমাধান — হাকিম মাওলানা আশরাফ আলী সাহেবের ভেষজ স্যাম্পল প্যাক। এখনই হাজার হাজার টাকা খরচ না করে আগে সাধ্যের মধ্যে ছোট স্যাম্পল ব্যবহার করে নিজেই ফলাফল যাচাই করুন।',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'primaryCtaLabel',
          title: 'প্রধান বাটনের লেখা',
          type: 'string',
          initialValue: 'এখনই অর্ডার করুন',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'secondaryCtaLabel',
          title: 'দ্বিতীয় বাটনের লেখা',
          type: 'string',
          initialValue: 'স্যাম্পল সম্পর্কে জানুন',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'trust',
          title: 'বিশ্বাসের ব্যাজসমূহ',
          type: 'array',
          of: [
            {
              type: 'object',
              name: 'trustBadge',
              fields: [
                defineField({
                  name: 'icon',
                  title: 'আইকন',
                  type: 'string',
                  options: { list: ICON_OPTIONS, layout: 'dropdown' },
                  validation: (Rule) => Rule.required(),
                }),
                defineField({
                  name: 'label',
                  title: 'লেখা',
                  type: 'string',
                  validation: (Rule) => Rule.required(),
                }),
              ],
              preview: { select: { title: 'label', subtitle: 'icon' } },
            },
          ],
          validation: (Rule) => Rule.required().min(1).max(4),
        }),
        defineField({
          name: 'badgeText',
          title: 'গোল ব্যাজের ঘূর্ণায়মান লেখা',
          type: 'string',
          initialValue: '১০০% ভেষজ • বিশ্বস্ত সেবা • ৫০০৳ থেকে শুরু •',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'videoUrl',
          title: 'ভিডিওর ঠিকানা (URL)',
          type: 'string',
          description: 'ভিডিও ফাইল Sanity-তে না রেখে সার্ভারের media ফোল্ডারে রাখুন।',
          initialValue: '/media/hujur.mp4',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'videoPoster',
          title: 'ভিডিওর পোস্টার ছবি (URL)',
          type: 'string',
          initialValue: '/media/hujur-poster.jpg',
          validation: (Rule) => Rule.required(),
        }),
      ],
    }),

    defineField({
      name: 'stats',
      title: 'এক নজরে পরিসংখ্যান',
      type: 'object',
      group: 'about',
      fields: [
        defineField({
          name: 'intro',
          title: 'উপরের ছোট লেখা',
          type: 'string',
          initialValue: 'এক নজরে শিলাজিত হালুয়া স্যাম্পল',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'items',
          title: 'পরিসংখ্যানসমূহ',
          type: 'array',
          of: [
            {
              type: 'object',
              name: 'statItem',
              fields: [
                defineField({
                  name: 'count',
                  title: 'সংখ্যা',
                  type: 'number',
                  validation: (Rule) => Rule.required().integer().min(0),
                }),
                defineField({
                  name: 'suffix',
                  title: 'সংখ্যার পরে লেখা',
                  description: 'যেমন: টি, %, জেলা',
                  type: 'string',
                  initialValue: '',
                }),
                defineField({
                  name: 'label',
                  title: 'বর্ণনা',
                  type: 'string',
                  validation: (Rule) => Rule.required(),
                }),
              ],
              preview: {
                select: { title: 'count', subtitle: 'label' },
              },
            },
          ],
          validation: (Rule) => Rule.required().min(1).max(4),
        }),
      ],
    }),

    defineField({
      name: 'tickerItems',
      title: 'চলমান গোল ব্যান্ডের লেখা',
      type: 'array',
      group: 'about',
      of: [{ type: 'string' }],
      validation: (Rule) => Rule.required().min(1).max(12),
    }),

    defineField({
      name: 'founder',
      title: 'পরিচালকের পরিচিতি',
      type: 'object',
      group: 'about',
      fields: [
        defineField({
          name: 'eyebrow',
          title: 'উপরের ছোট লেখা',
          type: 'string',
          initialValue: 'পরিচালনায়',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'name',
          title: 'নাম',
          type: 'string',
          initialValue: 'হাকিম মাওলানা আশরাফ আলী',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'role',
          title: 'পরিচয় / পদবি',
          type: 'string',
          initialValue: 'মুক্তাগাছা ও ফুলবাড়িয়া থানা প্রতিনিধি',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'image',
          title: 'ছবি',
          type: 'image',
          options: { hotspot: true },
          fields: [
            defineField({
              name: 'alt',
              title: 'ছবির বর্ণনা (alt)',
              type: 'string',
              initialValue: 'হাকিম মাওলানা আশরাফ আলী',
            }),
          ],
        }),
        defineField({
          name: 'stats',
          title: 'সংক্ষিপ্ত তথ্য',
          type: 'array',
          of: [
            {
              type: 'object',
              name: 'founderStat',
              fields: [
                defineField({
                  name: 'value',
                  title: 'বড় লেখা',
                  type: 'string',
                  validation: (Rule) => Rule.required(),
                }),
                defineField({
                  name: 'text',
                  title: 'বর্ণনা',
                  type: 'string',
                  validation: (Rule) => Rule.required(),
                }),
              ],
              preview: { select: { title: 'value', subtitle: 'text' } },
            },
          ],
          validation: (Rule) => Rule.required().min(1).max(6),
        }),
        defineField({
          name: 'text',
          title: 'পরিচিতির অনুচ্ছেদ',
          type: 'text',
          rows: 5,
          initialValue:
            'কম টাকায় সর্বোত্তম ভেষজ সেবা নিয়ে আমি—হাকিম মাওলানা আশরাফ আলী। মাওলানা আশরাফ আলীর তত্ত্বাবধানে প্রস্তুতকৃত ভেষজ স্যাম্পল প্যাক। মহব্বত থেকে বলি: যেখান-সেখান থেকে গোপন সমস্যার ওষুধ কিনবেন না। আগে শরীর সাক্ষী দিক, তারপর বড় কোর্স।',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'ctaLabel',
          title: 'ফোন বাটনের লেখা',
          description: 'নম্বরটি সাইট সেটিংস থেকে স্বয়ংক্রিয়ভাবে যোগ হবে।',
          type: 'string',
          initialValue: 'হাকিমের সাথে কথা বলুন',
          validation: (Rule) => Rule.required(),
        }),
      ],
    }),

    defineField({
      name: 'productsSection',
      title: 'পণ্য সেকশনের শিরোনাম',
      type: 'object',
      group: 'products',
      fields: [
        defineField({
          name: 'eyebrow',
          title: 'উপরের ছোট লেখা',
          type: 'string',
          initialValue: 'প্রোডাক্ট',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'title',
          title: 'শিরোনাম',
          type: 'string',
          initialValue: 'কম কথায় বেশি বুঝবেন — স্যাম্পল সম্পর্কে জানুন',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'lead',
          title: 'নিচের লেখা',
          type: 'text',
          rows: 2,
          initialValue: 'পছন্দের পণ্যটি বেছে নিন আর সরাসরি অর্ডার করুন।',
          validation: (Rule) => Rule.required(),
        }),
      ],
    }),

    defineField({
      name: 'benefits',
      title: 'কেন এই স্যাম্পল',
      type: 'object',
      group: 'products',
      fields: [
        defineField({
          name: 'eyebrow',
          title: 'উপরের ছোট লেখা',
          type: 'string',
          initialValue: 'কেন এই স্যাম্পল',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'title',
          title: 'শিরোনাম',
          type: 'string',
          initialValue: 'কেন এই স্যাম্পল ও আমাদের প্রতিশ্রুতি',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'lead',
          title: 'নিচের লেখা',
          type: 'text',
          rows: 3,
          initialValue:
            'গোপন সমস্যা গোপনেই সমাধান, হা-হুতাশের কিছু নাই। আগে শরীর সাক্ষী দিক, তারপর বড় কোর্স।',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'textLinkLabel',
          title: 'লিংকের লেখা',
          type: 'string',
          initialValue: 'স্যাম্পল প্যাক দেখুন',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'items',
          title: 'বৈশিষ্ট্যসমূহ',
          type: 'array',
          of: [
            {
              type: 'object',
              name: 'benefitItem',
              fields: [
                defineField({
                  name: 'icon',
                  title: 'আইকন',
                  type: 'string',
                  options: { list: ICON_OPTIONS, layout: 'dropdown' },
                  validation: (Rule) => Rule.required(),
                }),
                defineField({
                  name: 'title',
                  title: 'শিরোনাম',
                  type: 'string',
                  validation: (Rule) => Rule.required(),
                }),
                defineField({
                  name: 'text',
                  title: 'বর্ণনা',
                  type: 'text',
                  rows: 3,
                  validation: (Rule) => Rule.required(),
                }),
              ],
              preview: { select: { title: 'title', subtitle: 'text' } },
            },
          ],
          validation: (Rule) => Rule.required().min(1).max(12),
        }),
      ],
    }),

    defineField({
      name: 'detailsSection',
      title: 'বিস্তারিত সেকশন',
      type: 'object',
      group: 'details',
      fields: [
        defineField({
          name: 'eyebrow',
          title: 'উপরের ছোট লেখা',
          type: 'string',
          initialValue: 'বিস্তারিত',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'title',
          title: 'শিরোনাম',
          type: 'string',
          initialValue: 'স্যাম্পল সম্পর্কে বিস্তারিত জানুন',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'lead',
          title: 'নিচের লেখা',
          type: 'text',
          rows: 2,
          initialValue: 'কম কথায় বেশি বুঝবেন — প্রতিটি বিভাগে ক্লিক করে দেখে নিন।',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'items',
          title: 'অ্যাকর্ডিয়ন কার্ডসমূহ',
          type: 'array',
          of: [
            {
              type: 'object',
              name: 'detailItem',
              fields: [
                defineField({
                  name: 'kicker',
                  title: 'ছোট লেবেল',
                  description: 'যেমন: বিভাগ ০১',
                  type: 'string',
                  validation: (Rule) => Rule.required(),
                }),
                defineField({
                  name: 'title',
                  title: 'কার্ডের শিরোনাম',
                  type: 'string',
                  validation: (Rule) => Rule.required(),
                }),
                defineField({
                  name: 'rowTitle',
                  title: 'ভেতরের উপশিরোনাম',
                  type: 'string',
                  validation: (Rule) => Rule.required(),
                }),
                defineField({
                  name: 'chips',
                  title: 'চিপ / ট্যাগসমূহ',
                  type: 'array',
                  of: [{ type: 'string' }],
                  validation: (Rule) => Rule.required().min(1),
                }),
                defineField({
                  name: 'foot',
                  title: 'নিচের হাইলাইট লেখা',
                  type: 'string',
                  validation: (Rule) => Rule.required(),
                }),
              ],
              preview: { select: { title: 'title', subtitle: 'kicker' } },
            },
          ],
          validation: (Rule) => Rule.required().min(1).max(8),
        }),
      ],
    }),

    defineField({
      name: 'audience',
      title: 'কারা এই স্যাম্পল নেবেন',
      type: 'object',
      group: 'details',
      fields: [
        defineField({
          name: 'forTitle',
          title: 'যাদের জন্য — শিরোনাম',
          type: 'string',
          initialValue: 'এই স্যাম্পল যাদের জন্য',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'forItems',
          title: 'যাদের জন্য',
          type: 'array',
          of: [{ type: 'string' }],
          validation: (Rule) => Rule.required().min(1),
        }),
        defineField({
          name: 'notForTitle',
          title: 'যাদের জন্য নয় — শিরোনাম',
          type: 'string',
          initialValue: 'এই স্যাম্পল যাদের জন্য নয়',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'notForItems',
          title: 'যাদের জন্য নয়',
          type: 'array',
          of: [{ type: 'string' }],
          validation: (Rule) => Rule.required().min(1),
        }),
      ],
    }),

    defineField({
      name: 'orderSection',
      title: 'অর্ডার সেকশনের লেখা',
      type: 'object',
      group: 'order',
      fields: [
        defineField({
          name: 'eyebrow',
          title: 'উপরের ছোট লেখা',
          type: 'string',
          initialValue: 'স্যাম্পল প্যাক ও মূল্য',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'title',
          title: 'শিরোনাম',
          type: 'string',
          initialValue: 'পছন্দের স্যাম্পল বেছে নিন',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'text',
          title: 'নিচের অনুচ্ছেদ',
          type: 'text',
          rows: 3,
          initialValue:
            'স্যাম্পল প্যাকেজ ৫০০ টাকা, ১,০০০ টাকা এবং ১,৫০০ টাকা—এই তিনটি ভ্যারিয়েন্টে পাওয়া যাচ্ছে। আগে শরীর সাক্ষী দিক, তারপর বড় কোর্স।',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'perks',
          title: 'অর্ডার বক্সের পাশের তালিকা',
          type: 'array',
          of: [
            {
              type: 'object',
              name: 'orderPerk',
              fields: [
                defineField({
                  name: 'text',
                  title: 'লেখা',
                  type: 'string',
                  validation: (Rule) => Rule.required(),
                }),
                defineField({
                  name: 'chip',
                  title: 'ছোট ব্যাজ (ঐচ্ছিক)',
                  type: 'string',
                }),
              ],
              preview: { select: { title: 'text', subtitle: 'chip' } },
            },
          ],
          validation: (Rule) => Rule.required().min(1).max(10),
        }),
      ],
    }),

    defineField({
      name: 'faq',
      title: 'সচরাচর জিজ্ঞাসা',
      type: 'object',
      group: 'faq',
      fields: [
        defineField({
          name: 'eyebrow',
          title: 'উপরের ছোট লেখা',
          type: 'string',
          initialValue: 'সচরাচর জিজ্ঞাসা',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'title',
          title: 'শিরোনাম',
          type: 'string',
          initialValue: 'সাধারণ কিছু প্রশ্ন ও উত্তর',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'text',
          title: 'নিচের লেখা',
          type: 'text',
          rows: 3,
          initialValue:
            'অর্ডার করার আগে আপনার মনে থাকা প্রশ্নগুলোর উত্তর দেখে নিন। আরও কিছু জানতে চাইলে সরাসরি কল বা WhatsApp করুন।',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'callLabel',
          title: 'কল বাটনের লেখা',
          type: 'string',
          initialValue: 'কল করুন',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'items',
          title: 'প্রশ্ন ও উত্তর',
          type: 'array',
          of: [
            {
              type: 'object',
              name: 'faqItem',
              fields: [
                defineField({
                  name: 'question',
                  title: 'প্রশ্ন',
                  type: 'string',
                  validation: (Rule) => Rule.required(),
                }),
                defineField({
                  name: 'answer',
                  title: 'উত্তর',
                  type: 'text',
                  rows: 4,
                  validation: (Rule) => Rule.required(),
                }),
              ],
              preview: { select: { title: 'question', subtitle: 'answer' } },
            },
          ],
          validation: (Rule) => Rule.required().min(1).max(20),
        }),
      ],
    }),

    defineField({
      name: 'cta',
      title: 'শেষের অর্ডার ব্যানার',
      type: 'object',
      group: 'closing',
      fields: [
        defineField({
          name: 'kicker',
          title: 'উপরের ছোট লেখা',
          type: 'string',
          initialValue: 'সীমিত স্টক • আজই শুরু করুন',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'title',
          title: 'শিরোনাম',
          type: 'string',
          initialValue: 'আগে শরীর সাক্ষী দিক, তারপর বড় কোর্স।',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'text',
          title: 'অনুচ্ছেদ',
          type: 'text',
          rows: 2,
          initialValue:
            'এখনই হাজার হাজার টাকা খরচ করবেন না। মাত্র ৫০০ টাকার স্যাম্পল দিয়ে নিজেই ফলাফল যাচাই করুন।',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'buttonLabel',
          title: 'বাটনের লেখা',
          type: 'string',
          initialValue: 'এখনই অর্ডার করুন',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'phoneNote',
          title: 'ফোনের পাশের লেখা',
          description: 'নম্বরটি সাইট সেটিংস থেকে স্বয়ংক্রিয়ভাবে যোগ হবে।',
          type: 'string',
          initialValue: 'WhatsApp-এও যোগাযোগ করতে পারেন',
          validation: (Rule) => Rule.required(),
        }),
      ],
    }),

    defineField({
      name: 'footer',
      title: 'ফুটার',
      type: 'object',
      group: 'closing',
      fields: [
        defineField({
          name: 'tagline',
          title: 'ফুটারের পরিচিতি লেখা',
          type: 'text',
          rows: 3,
          initialValue:
            'হাকিম মাওলানা আশরাফ আলী — মুক্তাগাছা ও ফুলবাড়িয়া থানা প্রতিনিধি। কম টাকায় সর্বোত্তম ভেষজ সেবা।',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'copyright',
          title: 'কপিরাইট লেখা',
          type: 'string',
          initialValue: '© ২০২৬ শিলাজিত হালুয়া — সর্বস্বত্ব সংরক্ষিত।',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'credit',
          title: 'নিচের ডান পাশের লেখা',
          type: 'string',
          initialValue: 'মুক্তাগাছা ও ফুলবাড়িয়া থানা প্রতিনিধি — হাকিম মাওলানা আশরাফ আলী',
          validation: (Rule) => Rule.required(),
        }),
      ],
    }),
  ],
  preview: {
    select: { title: 'hero.titleLine1', subtitle: 'hero.highlight' },
    prepare: ({ title, subtitle }) => ({
      title: title ? `${title} ${subtitle ?? ''}` : 'হোম পেজ',
    }),
  },
});
