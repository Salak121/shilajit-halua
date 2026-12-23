import { createClient } from '@sanity/client';

const client = createClient({
  projectId: '4dl4ku3d',
  dataset: 'production',
  apiVersion: '2024-10-01',
  useCdn: true,
});

const SITE_QUERY = `*[_id == "siteSettings"][0]{
  _id,
  brandName,
  phone,
  waDefaultMsg,
  productName,
  productDescription,
  seoTitle,
  seoDescription
}`;

const HOME_QUERY = `*[_id == "homePage"][0]{
  hero {
    eyebrow,
    titleLine1,
    titleLine2,
    highlight,
    lead,
    primaryCtaLabel,
    secondaryCtaLabel,
    trust[] | {icon,label},
    badgeText,
    videoUrl,
    videoPoster
  },
  stats {
    intro,
    items[] | {count,suffix,label}
  },
  tickerItems[],
  founder {
    eyebrow,
    name,
    role,
    image {alt,asset},
    stats[] | {value,text},
    text,
    ctaLabel
  },
  productsSection {eyebrow,title,lead},
  benefits {
    eyebrow,title,lead,textLinkLabel,
    items[] | {icon,title,text}
  },
  detailsSection {
    eyebrow,title,lead,
    items[] | {kicker,title,rowTitle,chips[],foot}
  },
  audience {
    forTitle,forItems[],notForTitle,notForItems[]
  },
  orderSection {
    eyebrow,title,text,
    perks[] | {text,chip}
  },
  faq {
    eyebrow,title,text,callLabel,
    items[] | {question,answer}
  },
  cta {kicker,title,text,buttonLabel,phoneNote},
  footer {tagline,copyright,credit}
}`;

const ORDER_QUERY = `*[_id == "orderSettings"][0]{
  packs[] | {_key,title,sub,badge,price,oldPrice,isDefault,image {alt,asset}},
  deliveryAreas[] | {_key,label,charge,isDefault},
  coupons[] | {_key,code,amount,active},
  offer {timerHours,stockNote,stockPercent},
  productImage {alt,asset},
  packThumb {asset}
}`;

export interface SiteSettingsData {
  brandName: string;
  phone: string;
  waDefaultMsg: string;
  productName: string;
  productDescription: string;
  seoTitle: string;
  seoDescription: string;
}

export interface TrustItem {
  icon: string;
  label: string;
}

export interface StatItem {
  count: number;
  suffix: string;
  label: string;
}

export interface FounderStat {
  value: string;
  text: string;
}

export interface BenefitItem {
  icon: string;
  title: string;
  text: string;
}

export interface DetailItem {
  kicker: string;
  title: string;
  rowTitle: string;
  chips: string[];
  foot: string;
}

export interface FAQItem {
  question: string;
  answer: string;
}

export interface PackData {
  _key: string;
  title: string;
  sub: string;
  badge?: string;
  price: number;
  oldPrice?: number;
  isDefault?: boolean;
  image?: unknown;
}

export interface DeliveryAreaData {
  _key: string;
  label: string;
  charge: number;
  isDefault?: boolean;
}

export interface CouponData {
  _key: string;
  code: string;
  amount: number;
  active?: boolean;
}

export interface OrderConfigData {
  packs: PackData[];
  deliveryAreas: DeliveryAreaData[];
  coupons: CouponData[];
  offer: {
    timerHours: number;
    stockNote: string;
    stockPercent: number;
  };
  productImage?: unknown;
  packThumb?: unknown;
}

export interface LandingData {
  site: SiteSettingsData;
  home: {
    hero: {
      eyebrow: string;
      titleLine1: string;
      titleLine2: string;
      highlight: string;
      lead: string;
      primaryCtaLabel: string;
      secondaryCtaLabel: string;
      trust: TrustItem[];
      badgeText: string;
      videoUrl: string;
      videoPoster: string;
    };
    stats: {
      intro: string;
      items: StatItem[];
    };
    tickerItems: string[];
    founder: {
      eyebrow: string;
      name: string;
      role: string;
      image?: unknown;
      stats: FounderStat[];
      text: string;
      ctaLabel: string;
    };
    productsSection: {
      eyebrow: string;
      title: string;
      lead: string;
    };
    benefits: {
      eyebrow: string;
      title: string;
      lead: string;
      textLinkLabel: string;
      items: BenefitItem[];
    };
    detailsSection: {
      eyebrow: string;
      title: string;
      lead: string;
      items: DetailItem[];
    };
    audience: {
      forTitle: string;
      forItems: string[];
      notForTitle: string;
      notForItems: string[];
    };
    orderSection: {
      eyebrow: string;
      title: string;
      text: string;
      perks: { text: string; chip?: string }[];
    };
    faq: {
      eyebrow: string;
      title: string;
      text: string;
      callLabel: string;
      items: FAQItem[];
    };
    cta: {
      kicker: string;
      title: string;
      text: string;
      buttonLabel: string;
      phoneNote: string;
    };
    footer: {
      tagline: string;
      copyright: string;
      credit: string;
    };
  };
  order: OrderConfigData;
}

const replacePhonePlaceholders = (value: unknown, phoneDisplay: string): unknown => {
  if (typeof value === 'string') return value.replaceAll('{phone}', phoneDisplay);
  if (Array.isArray(value)) return value.map((item) => replacePhonePlaceholders(item, phoneDisplay));
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, replacePhonePlaceholders(item, phoneDisplay)]),
    );
  }
  return value;
};

export async function getLandingData(): Promise<LandingData> {
  const [siteResult, homeResult, orderResult] = await Promise.all([
    client.fetch<SiteSettingsData | null>(SITE_QUERY),
    client.fetch<unknown>(HOME_QUERY),
    client.fetch<unknown>(ORDER_QUERY),
  ]);

  if (!siteResult) throw new Error('siteSettings document is missing');
  if (!homeResult || !orderResult) throw new Error('homePage or orderSettings document is missing');

  const phoneDigits = siteResult.phone.replace(/\D/g, '');
  const phoneDisplay = phoneDigits.replace(/(\d{5})(\d{6})/, '$1-$2');
  const site = replacePhonePlaceholders(siteResult, phoneDisplay) as SiteSettingsData;
  const home = replacePhonePlaceholders(homeResult, phoneDisplay) as unknown as LandingData['home'];

  return { site, home, order: orderResult as unknown as OrderConfigData };
}
