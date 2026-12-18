import { defineField, defineType } from 'sanity';
import { ORDER_STATUS_LABELS, ORDER_STATUS_OPTIONS, type OrderStatus } from '../orderStatus';

export const order = defineType({
  name: 'order',
  title: 'অর্ডার',
  type: 'document',
  fields: [
    defineField({
      name: 'orderNumber',
      title: 'অর্ডার নম্বর',
      type: 'string',
      readOnly: true,
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'status',
      title: 'অর্ডারের অবস্থা',
      type: 'string',
      options: { list: [...ORDER_STATUS_OPTIONS], layout: 'dropdown' },
      initialValue: 'new',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'createdAt',
      title: 'অর্ডারের সময়',
      type: 'datetime',
      readOnly: true,
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'packTitle',
      title: 'প্যাক',
      type: 'string',
      readOnly: true,
    }),
    defineField({
      name: 'packKey',
      title: 'প্যাক আইডি',
      type: 'string',
      readOnly: true,
      hidden: true,
    }),
    defineField({
      name: 'qty',
      title: 'পরিমাণ',
      type: 'number',
      readOnly: true,
    }),
    defineField({
      name: 'unitPrice',
      title: 'প্রতি প্যাকের দাম',
      type: 'number',
      readOnly: true,
    }),
    defineField({
      name: 'productTotal',
      title: 'পণ্যের মোট',
      type: 'number',
      readOnly: true,
    }),
    defineField({
      name: 'deliveryArea',
      title: 'ডেলিভারি এলাকা',
      type: 'string',
      readOnly: true,
    }),
    defineField({
      name: 'deliveryCharge',
      title: 'ডেলিভারি চার্জ',
      type: 'number',
      readOnly: true,
    }),
    defineField({
      name: 'couponCode',
      title: 'কুপন কোড',
      type: 'string',
      readOnly: true,
    }),
    defineField({
      name: 'discount',
      title: 'কুপন ছাড়',
      type: 'number',
      readOnly: true,
    }),
    defineField({
      name: 'total',
      title: 'সর্বমোট বিল',
      type: 'number',
      readOnly: true,
      validation: (Rule) => Rule.required().min(0),
    }),
    defineField({
      name: 'source',
      title: 'সোর্স',
      type: 'string',
      readOnly: true,
      hidden: true,
    }),
    defineField({
      name: 'encryptedPayload',
      title: 'এনক্রিপ্টেড গ্রাহক তথ্য',
      type: 'text',
      readOnly: true,
      hidden: true,
      description: 'AES-256-GCM এনক্রিপ্টেড গ্রাহকের নাম, ফোন, ঠিকানা ও নোট।',
      validation: (Rule) => Rule.required(),
    }),
  ],
  preview: {
    select: {
      orderNumber: 'orderNumber',
      status: 'status',
      total: 'total',
      packTitle: 'packTitle',
    },
    prepare: ({ orderNumber, status, total, packTitle }) => {
      const label = ORDER_STATUS_LABELS[status as OrderStatus] ?? status ?? '';
      return {
        title: orderNumber ? `অর্ডার ${orderNumber}` : 'অর্ডার',
        subtitle: [packTitle, total != null ? `৳${total}` : '', label].filter(Boolean).join(' • '),
      };
    },
  },
});
