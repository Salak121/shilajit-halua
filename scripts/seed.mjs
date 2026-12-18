import { createClient } from '@sanity/client';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');

const token = process.env.SANITY_WRITE_TOKEN;
if (!token) {
  console.error('SANITY_WRITE_TOKEN is missing. Run with: node --env-file=.env scripts/seed.mjs');
  process.exit(1);
}

const client = createClient({
  projectId: '4dl4ku3d',
  dataset: 'production',
  apiVersion: '2024-10-01',
  token,
  useCdn: false,
});

const keyed = (prefix, items) => items.map((item, index) => ({ ...item, _key: `${prefix}-${index + 1}` }));

const getExistingAssetRef = async (fieldPath) => {
  const [documentId, ...rest] = fieldPath.split('.');
  try {
    const existing = await client.getDocument(documentId);
    let current = existing;
    for (const part of rest) {
      current = current?.[part];
    }
    return current?.asset?._ref ?? null;
  } catch {
    return null;
  }
};

const uploadImageIfNeeded = async ({ existingRef, relativeFile, filename }) => {
  if (existingRef) return existingRef;
  const data = await readFile(path.join(projectRoot, relativeFile));
  const asset = await client.assets.upload('image', data, { filename });
  return asset._id;
};

const existingHome = await client.getDocument('homePage').catch(() => null);
const existingOrderSettings = await client.getDocument('orderSettings').catch(() => null);

const founderAssetRef = await uploadImageIfNeeded({
  existingRef: existingHome?.founder?.image?.asset?._ref,
  relativeFile: 'public/media/hakim-ashraf-ali.jpg',
  filename: 'hakim-ashraf-ali.jpg',
});
const productAssetRef = await uploadImageIfNeeded({
  existingRef: existingOrderSettings?.productImage?.asset?._ref,
  relativeFile: 'public/media/halwa-product.webp',
  filename: 'halwa-product.webp',
});
const packThumbAssetRef = await uploadImageIfNeeded({
  existingRef: existingOrderSettings?.packThumb?.asset?._ref,
  relativeFile: 'public/media/halwa-product-thumb.webp',
  filename: 'halwa-product-thumb.webp',
});

const siteSettings = {
  _id: 'siteSettings',
  _type: 'siteSettings',
  brandName: 'শিলাজিত হালুয়া',
  phone: '01901355140',
  waDefaultMsg: 'আসসালামু আলাইকুম, শিলাজিত হালুয়ার স্যাম্পল সম্পর্কে জানতে চাই।',
  productName: 'শিলাজিত হালুয়া — ভেষজ স্যাম্পল প্যাক',
  productDescription:
    'হাকিম মাওলানা আশরাফ আলী সাহেবের ভেষজ শিলাজিত হালুয়া স্যাম্পল প্যাক। ৫০০, ১,০০০ ও ১,৫০০ টাকার স্যাম্পল ভ্যারিয়েন্ট। সারাদেশে ক্যাশ অন ডেলিভারি।',
  seoTitle: 'শিলাজিত হালুয়া — আগে শরীর সাক্ষী দিক, তারপর বড় কোর্স | ৫০০৳ স্যাম্পল',
  seoDescription:
    'হাকিম মাওলানা আশরাফ আলী সাহেবের ভেষজ শিলাজিত হালুয়া স্যাম্পল প্যাক। ৫০০ / ১,০০০ / ১,৫০০ টাকার স্যাম্পল, সারাদেশে ক্যাশ অন ডেলিভারি ও ১০০% গোপনীয়তা। অর্ডার করুন: {phone}',
};

const homePage = {
  _id: 'homePage',
  _type: 'homePage',
  hero: {
    eyebrow: '৫০০ / ১,০০০ / ১,৫০০ টাকা • ভেষজ স্যাম্পল প্যাক',
    titleLine1: 'আগে শরীর সাক্ষী দিক,',
    titleLine2: 'তারপর',
    highlight: 'বড় কোর্স।',
    lead:
      'টাইমিং ও উত্তেজনা সমস্যার ভেষজ সমাধান — হাকিম মাওলানা আশরাফ আলী সাহেবের ভেষজ স্যাম্পল প্যাক। এখনই হাজার হাজার টাকা খরচ না করে আগে সাধ্যের মধ্যে ছোট স্যাম্পল ব্যবহার করে নিজেই ফলাফল যাচাই করুন।',
    primaryCtaLabel: 'এখনই অর্ডার করুন',
    secondaryCtaLabel: 'স্যাম্পল সম্পর্কে জানুন',
    trust: keyed('trust', [
      { icon: 'leaf', label: '১০০% ভেষজ' },
      { icon: 'lock', label: 'গোপনীয়তা ১০০% সুরক্ষিত' },
      { icon: 'cash', label: 'ক্যাশ অন ডেলিভারি' },
      { icon: 'truck', label: 'সারাদেশে হোম ডেলিভারি' },
    ]),
    badgeText: '১০০% ভেষজ • বিশ্বস্ত সেবা • ৫০০৳ থেকে শুরু •',
    videoUrl: '/media/hujur.mp4',
    videoPoster: '/media/hujur-poster.jpg',
  },
  stats: {
    intro: 'এক নজরে শিলাজিত হালুয়া স্যাম্পল',
    items: keyed('stat', [
      {
        count: 5,
        suffix: 'টি',
        label: 'টাইমিং প্যাকেট + ছোট শিলাজিত হালুয়া ফ্রি — মাত্র ৫০০ টাকার স্যাম্পলে',
      },
      { count: 100, suffix: '%', label: 'ভেষজ উপকরণ ও গোপনীয়তায় আস্থা' },
      { count: 64, suffix: ' জেলা', label: 'সারাদেশে ক্যাশ অন ডেলিভারির সুবিধা' },
    ]),
  },
  tickerItems: [
    'আগে শরীর সাক্ষী দিক, তারপর বড় কোর্স',
    '৫০০ টাকার স্যাম্পলে ৫টি টাইমিং প্যাকেট + ছোট শিলাজিত হালুয়া ফ্রি',
    'সারাদেশে ক্যাশ অন ডেলিভারি',
    'গোপন সমস্যা গোপনেই সমাধান',
    'কম টাকায় সর্বোত্তম ভেষজ সেবা',
    'ঢাকার ভেতরে ৳৬০ • ঢাকার বাইরে ৳১২০',
  ],
  founder: {
    eyebrow: 'পরিচালনায়',
    name: 'হাকিম মাওলানা আশরাফ আলী',
    role: 'মুক্তাগাছা ও ফুলবাড়িয়া থানা প্রতিনিধি',
    image: {
      _type: 'image',
      asset: { _type: 'reference', _ref: founderAssetRef },
      alt: 'হাকিম মাওলানা আশরাফ আলী',
    },
    stats: keyed('founder-stat', [
      {
        value: '৫টি',
        text: 'টাইমিং প্যাকেট + ছোট শিলাজিত হালুয়া ফ্রি — ৫০০ টাকার স্যাম্পলে',
      },
      { value: '৩টি', text: 'স্যাম্পল ভ্যারিয়েন্ট — ৫০০ / ১,০০০ / ১,৫০০ টাকা' },
      { value: '১০০%', text: 'ভেষজ উপকরণ ও গোপনীয়তায় আস্থা' },
      { value: '৬৪ জেলা', text: 'সারাদেশে হোম ডেলিভারি ও ক্যাশ অন ডেলিভারি' },
    ]),
    text:
      'কম টাকায় সর্বোত্তম ভেষজ সেবা নিয়ে আমি—হাকিম মাওলানা আশরাফ আলী। মাওলানা আশরাফ আলীর তত্ত্বাবধানে প্রস্তুতকৃত ভেষজ স্যাম্পল প্যাক। মহব্বত থেকে বলি: যেখান-সেখান থেকে গোপন সমস্যার ওষুধ কিনবেন না। আগে শরীর সাক্ষী দিক, তারপর বড় কোর্স।',
    ctaLabel: 'হাকিমের সাথে কথা বলুন',
  },
  productsSection: {
    eyebrow: 'প্রোডাক্ট',
    title: 'কম কথায় বেশি বুঝবেন — স্যাম্পল সম্পর্কে জানুন',
    lead: 'পছন্দের পণ্যটি বেছে নিন আর সরাসরি অর্ডার করুন।',
  },
  benefits: {
    eyebrow: 'কেন এই স্যাম্পল',
    title: 'কেন এই স্যাম্পল ও আমাদের প্রতিশ্রুতি',
    lead: 'গোপন সমস্যা গোপনেই সমাধান, হা-হুতাশের কিছু নাই। আগে শরীর সাক্ষী দিক, তারপর বড় কোর্স।',
    textLinkLabel: 'স্যাম্পল প্যাক দেখুন',
    items: keyed('benefit', [
      {
        icon: 'timer',
        title: 'টাইমিং ও উত্তেজনা সমস্যার ভেষজ সমাধান',
        text: 'দাম্পত্য জীবনে হারানো প্রশান্তি ও আত্মবিশ্বাস ফিরিয়ে আনতে সহায়ক।',
      },
      {
        icon: 'shield',
        title: 'আগে শরীর সাক্ষী দিক, তারপর বড় কোর্স',
        text: 'বিশ্বাস অর্জনের পরই বড় কোর্স নেওয়ার সিদ্ধান্ত নিন।',
      },
      {
        icon: 'cash',
        title: 'এখনই হাজার হাজার টাকা খরচ করবেন না',
        text: 'মাত্র ৫০০ / ১,০০০ / ১,৫০০ টাকার স্যাম্পল নিয়েই শুরু করতে পারেন।',
      },
      {
        icon: 'lock',
        title: 'গোপন সমস্যা গোপনেই সমাধান',
        text: 'সম্পূর্ণ গোপনীয়তা বজায় রেখে ডেলিভারি ও পরামর্শ প্রদান করা হয়।',
      },
      {
        icon: 'leaf',
        title: 'কম টাকায় সর্বোত্তম ভেষজ সেবা',
        text: 'মাওলানা আশরাফ আলীর তত্ত্বাবধানে প্রস্তুতকৃত ভেষজ স্যাম্পল।',
      },
      {
        icon: 'truck',
        title: 'সারাদেশে ক্যাশ অন ডেলিভারি',
        text: 'বাংলাদেশের যেকোনো প্রান্তে পণ্য হাতে পেয়ে টাকা পরিশোধের সুবিধা।',
      },
      {
        icon: 'message',
        title: 'সরাসরি কল সেন্টার ও WhatsApp সাপোর্ট',
        text: 'বিস্তারিত জানতে যোগাযোগ করুন: {phone}।',
      },
      {
        icon: 'package',
        title: '৫০০ টাকার স্যাম্পলে ৫টি টাইমিং প্যাকেট',
        text: 'সাথে থাকছে ছোট শিলাজিত হালুয়া সম্পূর্ণ ফ্রি।',
      },
      {
        icon: 'sprout',
        title: 'সহজ ৩ ধাপে অর্ডার',
        text: 'প্যাক বাছুন, তথ্য দিন, পণ্য হাতে পেয়ে টাকা পরিশোধ করুন।',
      },
    ]),
  },
  detailsSection: {
    eyebrow: 'বিস্তারিত',
    title: 'স্যাম্পল সম্পর্কে বিস্তারিত জানুন',
    lead: 'কম কথায় বেশি বুঝবেন — প্রতিটি বিভাগে ক্লিক করে দেখে নিন।',
    items: keyed('detail', [
      {
        kicker: 'বিভাগ ০১',
        title: '৫০০ টাকার স্যাম্পলে যা থাকছে',
        rowTitle: 'প্রতিটি ৫০০ টাকার স্যাম্পলে থাকছে',
        chips: ['৫টি টাইমিং প্যাকেট', 'ছোট শিলাজিত হালুয়া ফ্রি', 'সহজ ব্যবহারবিধি', 'গোপন প্যাকেজিং'],
        foot: 'মোট: ৫টি প্যাকেট + শিলাজিত হালুয়া',
      },
      {
        kicker: 'বিভাগ ০২',
        title: 'স্যাম্পল প্যাকেজের মূল্য',
        rowTitle: '৩টি ভ্যারিয়েন্ট',
        chips: [
          '৫০০ টাকা — ৫টি টাইমিং প্যাকেট + শিলাজিত হালুয়া ফ্রি',
          '১,০০০ টাকা — বড় স্যাম্পল প্যাক',
          '১,৫০০ টাকা — সর্বোচ্চ সাশ্রয়ের প্যাক',
        ],
        foot: 'সাশ্রয়: ৳৫০০ পর্যন্ত',
      },
      {
        kicker: 'বিভাগ ০৩',
        title: 'ডেলিভারি ও গোপনীয়তা',
        rowTitle: 'ডেলিভারি ও গোপনীয়তা',
        chips: [
          'ঢাকার ভেতরে ৳৬০',
          'ঢাকার বাইরে ৳১২০',
          'সারাদেশে ক্যাশ অন ডেলিভারি',
          'সম্পূর্ণ গোপন প্যাকেজিং',
          'তথ্য গোপন রাখা হয়',
        ],
        foot: 'গোপনীয়তা: ১০০%',
      },
      {
        kicker: 'বিভাগ ০৪',
        title: 'বিশ্বাস ও প্রতিশ্রুতি',
        rowTitle: 'মহব্বত থেকে বলি',
        chips: [
          'আগে শরীর সাক্ষী দিক',
          'তারপর বড় কোর্স',
          'অন্য জায়গা থেকে ওষুধ কিনবেন না',
          'বিশ্বাসের পর বড় কোর্স',
        ],
        foot: 'প্রতিশ্রুতি: ৪',
      },
    ]),
  },
  audience: {
    forTitle: 'এই স্যাম্পল যাদের জন্য',
    forItems: [
      'যাদের টাইমিং ও উত্তেজনায় সমস্যা আছে',
      'যারা দাম্পত্য জীবনে হারানো প্রশান্তি ফিরে পেতে চান',
      'যারা আগে ছোট স্যাম্পল দিয়ে নিজেই ফলাফল যাচাই করতে চান',
      'যারা গোপনীয়তার সাথে ভেষজ সেবা পেতে চান',
      'যারা পণ্য হাতে পেয়ে ক্যাশ অন ডেলিভারিতে অর্ডার করতে চান',
    ],
    notForTitle: 'এই স্যাম্পল যাদের জন্য নয়',
    notForItems: [
      'যারা সঙ্গে সঙ্গে ফলাফল আশা করেন',
      'যারা না বুঝে হাজার হাজার টাকার বড় কোর্স নিতে চান',
      'যারা নিয়ম না মেনে নিজের ইচ্ছায় সেবন করতে চান',
      'যারা চলমান ঔষধ চিকিৎসকের পরামর্শ ছাড়া বন্ধ করতে চান',
    ],
  },
  orderSection: {
    eyebrow: 'স্যাম্পল প্যাক ও মূল্য',
    title: 'পছন্দের স্যাম্পল বেছে নিন',
    text:
      'স্যাম্পল প্যাকেজ ৫০০ টাকা, ১,০০০ টাকা এবং ১,৫০০ টাকা—এই তিনটি ভ্যারিয়েন্টে পাওয়া যাচ্ছে। আগে শরীর সাক্ষী দিক, তারপর বড় কোর্স।',
    perks: keyed('perk', [
      { text: '৫০০ টাকার স্যাম্পল — ৫টি টাইমিং প্যাকেট + ছোট শিলাজিত হালুয়া ফ্রি', chip: 'সবচেয়ে জনপ্রিয়' },
      { text: '১,০০০ টাকার স্যাম্পল — সাশ্রয় ৳৫০০', chip: '' },
      { text: '১,৫০০ টাকার স্যাম্পল — সাশ্রয় ৳৫০০', chip: '' },
      { text: 'সারাদেশে ক্যাশ অন ডেলিভারি', chip: '' },
      { text: 'ঢাকার ভেতরে ডেলিভারি ৳৬০ • ঢাকার বাইরে ৳১২০', chip: '' },
      { text: 'গোপনীয়তা ১০০% সুরক্ষিত', chip: '' },
    ]),
  },
  faq: {
    eyebrow: 'সচরাচর জিজ্ঞাসা',
    title: 'সাধারণ কিছু প্রশ্ন ও উত্তর',
    text:
      'অর্ডার করার আগে আপনার মনে থাকা প্রশ্নগুলোর উত্তর দেখে নিন। আরও কিছু জানতে চাইলে সরাসরি কল বা WhatsApp করুন।',
    callLabel: 'কল করুন',
    items: keyed('faq', [
      {
        question: 'এই স্যাম্পল প্যাকেজের দাম কত?',
        answer:
          'স্যাম্পল প্যাকেজ ৫০০ টাকা, ১,০০০ টাকা এবং ১,৫০০ টাকা—এই তিনটি ভ্যারিয়েন্টে পাওয়া যাচ্ছে। উপরের অর্ডার বক্স থেকে পছন্দের প্যাকটি বেছে নিন।',
      },
      {
        question: '৫০০ টাকার স্যাম্পলে কী কী থাকছে?',
        answer: '৫০০ টাকার স্যাম্পলে ৫টি টাইমিং প্যাকেট এবং সাথে একটি ছোট শিলাজিত হালুয়া ফ্রি থাকছে।',
      },
      {
        question: 'বড় কোর্স না নিয়ে আগে স্যাম্পল কেন নেব?',
        answer:
          'এখনই হাজার হাজার টাকা খরচ না করে আগে ৫০০ / ১,০০০ / ১,৫০০ টাকার স্যাম্পল নিয়ে ব্যবহার করে দেখুন—আগে শরীর সাক্ষী দিক, তারপর বড় কোর্স।',
      },
      {
        question: 'ডেলিভারির ক্ষেত্রে গোপনীয়তা কি বজায় থাকবে?',
        answer:
          'জি, গোপন সমস্যা গোপনেই সমাধান করা হয়। আপনার নাম, ঠিকানা ও পার্সেলের তথ্য সম্পূর্ণ গোপনীয়তার সাথে পৌঁছে দেওয়া হয়।',
      },
      {
        question: 'সারাদেশে ক্যাশ অন ডেলিভারি সুবিধা আছে?',
        answer:
          'জি, সারাদেশে ক্যাশ অন ডেলিভারি সুবিধা রয়েছে। পণ্য হাতে বুঝে পাওয়ার পর ডেলিভারি চার্জসহ মূল্য পরিশোধ করতে পারবেন।',
      },
      {
        question: 'ডেলিভারি চার্জ কত?',
        answer:
          'ঢাকার ভেতরে ডেলিভারি চার্জ ৬০ টাকা এবং ঢাকার বাইরে ১২০ টাকা। অর্ডার বক্সে এলাকা নির্বাচন করলেই সর্বমোট বিল দেখতে পাবেন।',
      },
      {
        question: 'কীভাবে অর্ডার করব বা বিস্তারিত কথা বলব?',
        answer:
          'উপরের ফর্মে প্যাক ও ঠিকানা দিয়ে “অর্ডার নিশ্চিত করুন” বাটনে ক্লিক করুন, অথবা সরাসরি কল সেন্টার / WhatsApp নম্বরে ({phone}) যোগাযোগ করুন।',
      },
    ]),
  },
  cta: {
    kicker: 'সীমিত স্টক • আজই শুরু করুন',
    title: 'আগে শরীর সাক্ষী দিক, তারপর বড় কোর্স।',
    text:
      'এখনই হাজার হাজার টাকা খরচ করবেন না। মাত্র ৫০০ টাকার স্যাম্পল দিয়ে নিজেই ফলাফল যাচাই করুন।',
    buttonLabel: 'এখনই অর্ডার করুন',
    phoneNote: 'WhatsApp-এও যোগাযোগ করতে পারেন',
  },
  footer: {
    tagline:
      'হাকিম মাওলানা আশরাফ আলী — মুক্তাগাছা ও ফুলবাড়িয়া থানা প্রতিনিধি। কম টাকায় সর্বোত্তম ভেষজ সেবা।',
    copyright: '© ২০২৬ শিলাজিত হালুয়া — সর্বস্বত্ব সংরক্ষিত।',
    credit: 'মুক্তাগাছা ও ফুলবাড়িয়া থানা প্রতিনিধি — হাকিম মাওলানা আশরাফ আলী',
  },
};

const orderSettings = {
  _id: 'orderSettings',
  _type: 'orderSettings',
  packs: [
    {
      _key: 'pack-500',
      title: '৫০০ টাকার স্যাম্পল',
      sub: '৫টি টাইমিং প্যাকেট + ছোট শিলাজিত হালুয়া ফ্রি',
      badge: 'সবচেয়ে জনপ্রিয়',
      price: 500,
      oldPrice: 700,
      isDefault: true,
    },
    {
      _key: 'pack-1000',
      title: '১,০০০ টাকার স্যাম্পল',
      sub: 'টাইমিং প্যাকেট + শিলাজিত হালুয়া — বড় স্যাম্পল প্যাক',
      badge: 'সাশ্রয় ৳৫০০',
      price: 1000,
      oldPrice: 1500,
      isDefault: false,
    },
    {
      _key: 'pack-1500',
      title: '১,৫০০ টাকার স্যাম্পল',
      sub: 'সর্বোচ্চ সাশ্রয়ের পূর্ণাঙ্গ স্যাম্পল প্যাক',
      badge: 'সাশ্রয় ৳৫০০',
      price: 1500,
      oldPrice: 2000,
      isDefault: false,
    },
  ],
  deliveryAreas: [
    { _key: 'delivery-inside', label: 'ঢাকার ভেতরে', charge: 60, isDefault: true },
    { _key: 'delivery-outside', label: 'ঢাকার বাইরে', charge: 120, isDefault: false },
  ],
  coupons: [
    { _key: 'coupon-haluwa50', code: 'HALUWA50', amount: 50, active: true },
    { _key: 'coupon-haluwa100', code: 'HALUWA100', amount: 100, active: true },
    { _key: 'coupon-sample50', code: 'SAMPLE50', amount: 50, active: true },
  ],
  offer: {
    timerHours: 72,
    stockNote: 'মাত্র ২৩টি স্যাম্পল প্যাক বাকি',
    stockPercent: 72,
  },
  productImage: {
    _type: 'image',
    asset: { _type: 'reference', _ref: productAssetRef },
    alt: 'শিলাজিত হালুয়া স্যাম্পল প্যাক',
  },
  packThumb: {
    _type: 'image',
    asset: { _type: 'reference', _ref: packThumbAssetRef },
  },
};

console.log('Seeding singletons into Sanity...');
await client.createOrReplace(siteSettings);
await client.createOrReplace(homePage);
await client.createOrReplace(orderSettings);

const summary = await client.fetch(
  `{
    "docs": count(*[_type in ["siteSettings", "homePage", "orderSettings"]]),
    "orders": count(*[_type == "order"]),
    "packs": *[_id == "orderSettings"][0].packs[]{ _key, title, price, isDefault }
  }`,
);
console.log(JSON.stringify({ ...summary, assets: { founderAssetRef, productAssetRef, packThumbAssetRef } }, null, 2));
