import { defineField, defineType } from 'sanity';

export const siteSettings = defineType({
  name: 'siteSettings',
  title: 'সাইট সেটিংস',
  type: 'document',
  groups: [
    { name: 'general', title: 'সাধারণ' },
    { name: 'contact', title: 'যোগাযোগ' },
    { name: 'seo', title: 'সার্চ ও শেয়ার' },
  ],
  fields: [
    defineField({
      name: 'brandName',
      title: 'ব্র্যান্ডের নাম',
      type: 'string',
      group: 'general',
      initialValue: 'শিলাজিত হালুয়া',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'phone',
      title: 'মোবাইল / হটলাইন নম্বর',
      type: 'string',
      group: 'contact',
      description: 'শুধু বাংলাদেশি মোবাইল নম্বর লিখুন, যেমন: 01901355140',
      initialValue: '01901355140',
      validation: (Rule) =>
        Rule.required().custom((value) => {
          const digits = String(value ?? '')
            .replace(/\D/g, '')
            .replace(/^880/, '0');
          return /^01[3-9]\d{8}$/.test(digits) ? true : 'সঠিক মোবাইল নম্বর লিখুন';
        }),
    }),
    defineField({
      name: 'waDefaultMsg',
      title: 'WhatsApp-এ ডিফল্ট বার্তা',
      type: 'text',
      rows: 3,
      group: 'contact',
      initialValue: 'আসসালামু আলাইকুম, শিলাজিত হালুয়ার স্যাম্পল সম্পর্কে জানতে চাই।',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'productName',
      title: 'প্রোডাক্টের পূর্ণ নাম',
      type: 'string',
      group: 'seo',
      description: 'Google ও শেয়ার কার্ডে ব্যবহৃত হবে।',
      initialValue: 'শিলাজিত হালুয়া — ভেষজ স্যাম্পল প্যাক',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'productDescription',
      title: 'প্রোডাক্টের সংক্ষিপ্ত বর্ণনা',
      type: 'text',
      rows: 3,
      group: 'seo',
      initialValue:
        'হাকিম মাওলানা আশরাফ আলী সাহেবের ভেষজ শিলাজিত হালুয়া স্যাম্পল প্যাক। ৫০০, ১,০০০ ও ১,৫০০ টাকার স্যাম্পল ভ্যারিয়েন্ট। সারাদেশে ক্যাশ অন ডেলিভারি।',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'seoTitle',
      title: 'পেজের টাইটেল',
      type: 'string',
      group: 'seo',
      initialValue: 'শিলাজিত হালুয়া — আগে শরীর সাক্ষী দিক, তারপর বড় কোর্স | ৫০০৳ স্যাম্পল',
      validation: (Rule) => Rule.required().max(70).warning('৭০ অক্ষরের মধ্যে রাখলে ভালো দেখায়।'),
    }),
    defineField({
      name: 'seoDescription',
      title: 'পেজের বর্ণনা',
      type: 'text',
      rows: 3,
      group: 'seo',
      initialValue:
        'হাকিম মাওলানা আশরাফ আলী সাহেবের ভেষজ শিলাজিত হালুয়া স্যাম্পল প্যাক। ৫০০ / ১,০০০ / ১,৫০০ টাকার স্যাম্পল, সারাদেশে ক্যাশ অন ডেলিভারি ও ১০০% গোপনীয়তা। অর্ডার করুন: 01901-355140',
      validation: (Rule) => Rule.required().max(170).warning('১৭০ অক্ষরের মধ্যে রাখলে ভালো দেখায়।'),
    }),
  ],
  preview: {
    select: { title: 'brandName', subtitle: 'phone' },
    prepare: ({ title, subtitle }) => ({
      title: title || 'সাইট সেটিংস',
      subtitle: subtitle ? `হটলাইন: ${subtitle}` : undefined,
    }),
  },
});
