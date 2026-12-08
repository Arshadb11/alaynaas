/**
 * Order status wording for customers (account + tracking pages). One place for labels and tones.
 * Statuses mirror the backend (shared/order-constants.js).
 */
export const ORDER_STATUS = {
  pending_payment: { en: 'Awaiting payment', ar: 'بانتظار الدفع', tone: 'wait', hint: { en: 'We are waiting for your payment to go through.', ar: 'ننتظر إتمام الدفع.' } },
  processing: { en: 'Processing', ar: 'قيد المعالجة', tone: 'wait', hint: { en: 'We have your order and are checking the details.', ar: 'استلمنا طلبك ونراجع التفاصيل.' } },
  confirmed: { en: 'Confirmed', ar: 'مؤكد', tone: 'go', hint: { en: 'Your order is confirmed and being prepared.', ar: 'تم تأكيد طلبك ويجري تجهيزه.' } },
  packed: { en: 'Packed', ar: 'تم التغليف', tone: 'go', hint: { en: 'Your order is packed and will be handed to the courier shortly.', ar: 'تم تغليف طلبك وسيُسلَّم لشركة التوصيل قريباً.' } },
  shipped: { en: 'On its way', ar: 'في الطريق', tone: 'ship', hint: { en: 'Your order is with the courier and on its way to you.', ar: 'طلبك مع شركة التوصيل وفي الطريق إليك.' } },
  delivered: { en: 'Delivered', ar: 'تم التسليم', tone: 'done', hint: { en: 'Your order has been delivered. We hope you love it.', ar: 'تم تسليم طلبك. نتمنى أن ينال إعجابك.' } },
  cancelled: { en: 'Cancelled', ar: 'ملغى', tone: 'stop', hint: { en: 'This order was cancelled.', ar: 'تم إلغاء هذا الطلب.' } },
  refunded: { en: 'Refunded', ar: 'تم الاسترداد', tone: 'stop', hint: { en: 'Your refund has been issued.', ar: 'تم إصدار المبلغ المسترد.' } },
  returned: { en: 'Returned', ar: 'مُرتجع', tone: 'stop', hint: { en: 'We have received your return.', ar: 'استلمنا المرتجع.' } },
  on_hold: { en: 'On hold', ar: 'معلّق', tone: 'wait', hint: { en: 'Your order is briefly on hold. We will be in touch.', ar: 'طلبك معلّق مؤقتاً. سنتواصل معك.' } },
  failed: { en: 'Not completed', ar: 'لم يكتمل', tone: 'stop', hint: { en: 'This order could not be completed.', ar: 'تعذّر إتمام هذا الطلب.' } },
};

/** The normal journey shown as a progress bar. */
export const ORDER_STEPS = ['confirmed', 'packed', 'shipped', 'delivered'];

/** Statuses that end the journey early (shown as a banner instead of progress). */
export const ORDER_STOPPED = ['cancelled', 'refunded', 'returned', 'failed'];

export const statusOf = (s) => ORDER_STATUS[s] || ORDER_STATUS.processing;
export const statusLabel = (s, ar) => (ar ? statusOf(s).ar : statusOf(s).en);

/** Index in ORDER_STEPS reached by this status (-1 before confirmation). */
export function stepIndex(status) {
  if (status === 'delivered') return 3;
  if (status === 'shipped') return 2;
  if (status === 'packed') return 1;
  if (['confirmed', 'on_hold'].includes(status)) return 0;
  return -1;
}

export const PAYMENT_METHOD = {
  cash_on_delivery: { en: 'Cash on delivery', ar: 'الدفع عند الاستلام' },
  credit_card: { en: 'Card', ar: 'بطاقة' },
  apple_pay: { en: 'Apple Pay', ar: 'Apple Pay' },
  tabby: { en: 'Tabby', ar: 'تابي' },
  tamara: { en: 'Tamara', ar: 'تمارا' },
  bank_transfer: { en: 'Bank transfer', ar: 'تحويل بنكي' },
};
export const PAYMENT_STATUS = {
  paid: { en: 'Paid', ar: 'مدفوع' },
  unpaid: { en: 'To pay', ar: 'غير مدفوع' },
  authorized: { en: 'Authorised', ar: 'مُعتمد' },
  partially_refunded: { en: 'Partly refunded', ar: 'مسترد جزئياً' },
  refunded: { en: 'Refunded', ar: 'مسترد' },
  failed: { en: 'Failed', ar: 'فشل' },
};
