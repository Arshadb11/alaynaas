/**
 * Search text for the category pages and /shop, in English and Arabic.
 * Title and description go to Google; h1 + intro are shown at the top of the page;
 * faq is shown under the products and sent to Google as FAQPage data.
 *
 * Delivery facts come from Admin > Settings (shipping fee, free-over amount, delivery days),
 * so the answers stay right when those change. `d` = { fee, freeOver, days }.
 */

const delivery = (d) => ({
  q: { en: 'How much is delivery?', ar: 'كم تكلفة التوصيل؟' },
  a: {
    en: `Delivery is AED ${d.fee} anywhere in the UAE and free on orders over AED ${d.freeOver}. Orders usually arrive in ${d.days} working days.`,
    ar: `التوصيل بـ ${d.fee} درهم لكل الإمارات، ومجاني للطلبات فوق ${d.freeOver} درهم. يصلك الطلب عادة خلال ${d.daysAr} أيام عمل.`,
  },
});

export const CATEGORY_SEO = {
  perfumes: {
    title: { en: 'Luxury Perfumes in the UAE', ar: 'عطور فاخرة في الإمارات' },
    description: {
      en: 'Eau de parfum for men and women, blended in the UAE. Oud, amber, vanilla and fresh scents in 100ml from AED 100 and 10ml from AED 25, delivered across the UAE.',
      ar: 'ماء عطر للرجال والنساء مُركّب في الإمارات. عود وعنبر وفانيليا وروائح منعشة، بحجم 100 مل من 100 درهم و10 مل من 25 درهم، مع التوصيل لكل الإمارات.',
    },
    h1: { en: 'Luxury perfumes, blended in the UAE', ar: 'عطور فاخرة، مُركّبة في الإمارات' },
    intro: {
      en: [
        'Each of our perfumes starts from one clear idea. Smoky oud, warm amber, soft vanilla, bright fruit. We make them to be worn every day, not kept on a shelf for special occasions.',
        'Every bottle comes in 100ml (AED 100) or a 10ml travel size (AED 25), so you can try one properly before you choose. Not sure where to begin? Play the Scent Game and we will pick five 2ml samples for you.',
      ],
      ar: [
        'كل عطر من عطورنا يبدأ من فكرة واحدة واضحة: عود مدخّن، عنبر دافئ، فانيليا ناعمة، أو فاكهة مشرقة. نصنعها لتُلبس كل يوم، لا لتبقى على الرف للمناسبات.',
        'يتوفر كل عطر بحجم 100 مل (100 درهم) أو بحجم سفر 10 مل (25 درهم)، لتجرّبه جيدًا قبل أن تختار. لا تعرف من أين تبدأ؟ العب لعبة العطور ونختار لك خمس عينات بحجم 2 مل.',
      ],
    },
    faq: (d) => [
      {
        q: { en: 'Are your perfumes for men or women?', ar: 'هل عطوركم للرجال أم للنساء؟' },
        a: {
          en: 'Most of them are unisex, so wear whatever you like. Oud Heritage is the one we made with men in mind.',
          ar: 'معظمها للجنسين، فاختر ما يعجبك. عطر Oud Heritage هو الوحيد الذي صنعناه للرجال تحديدًا.',
        },
      },
      {
        q: { en: 'How long do they last?', ar: 'كم يدوم العطر؟' },
        a: {
          en: 'Around 6 to 8 hours on most skin, and longer on clothes. Heat, skin type and how many sprays you use all make a difference.',
          ar: 'حوالي 6 إلى 8 ساعات على معظم أنواع البشرة، وأطول على الملابس. الحرارة ونوع البشرة وعدد الرشات كلها تؤثر.',
        },
      },
      {
        q: { en: 'Can I try a perfume before buying the full bottle?', ar: 'هل أستطيع تجربة العطر قبل شراء الزجاجة الكاملة؟' },
        a: {
          en: 'Yes. Every perfume has a 10ml size for AED 25. You can also play the Scent Game and get five 2ml samples, on us.',
          ar: 'نعم. لكل عطر حجم 10 مل بسعر 25 درهم. ويمكنك أيضًا أن تلعب لعبة العطور وتحصل على خمس عينات بحجم 2 مل هدية منا.',
        },
      },
      {
        q: { en: 'Which of your perfumes have oud?', ar: 'أي عطوركم فيها عود؟' },
        a: {
          en: 'Oud Smoke, Ember Noir and Oud Heritage. If you want something warm but softer, try Velvet Ember or Royal Incense.',
          ar: 'Oud Smoke وEmber Noir وOud Heritage. وإن كنت تبحث عن عطر دافئ لكن أنعم، جرّب Velvet Ember أو Royal Incense.',
        },
      },
      delivery(d),
    ],
  },

  bakhoor: {
    title: { en: 'Bakhoor in the UAE, Hand-Finished', ar: 'بخور فاخر في الإمارات' },
    description: {
      en: 'Hand-finished bakhoor that fills your home or majlis with warm incense for hours. Made in the UAE, from AED 40, with delivery across the Emirates.',
      ar: 'بخور مشغول يدويًا يملأ بيتك أو مجلسك برائحة دافئة لساعات. صُنع في الإمارات، من 40 درهم، مع التوصيل لكل الإمارات.',
    },
    h1: { en: 'Hand-finished bakhoor for your home', ar: 'بخور مشغول يدويًا لبيتك' },
    intro: {
      en: [
        'In the Gulf, bakhoor is how a home says welcome. Fragrant wood and resin warm slowly and give off a soft smoke that settles into the room, the majlis and your clothes, and stays there for hours.',
        'Ours is hand-finished in the UAE. Use it on charcoal or an electric mabkhara.',
      ],
      ar: [
        'في الخليج، البخور هو أول ما يرحّب بالضيف. يسخن الخشب العطري والراتنج على مهل، ويطلق دخانًا ناعمًا يستقر في الغرفة والمجلس وعلى ملابسك، ويبقى لساعات.',
        'بخورنا مشغول يدويًا في الإمارات، ويُستخدم على الفحم أو على المبخرة الكهربائية.',
      ],
    },
    faq: (d) => [
      {
        q: { en: 'How do I use bakhoor?', ar: 'كيف أستخدم البخور؟' },
        a: {
          en: 'Put one small piece on hot charcoal or an electric mabkhara and let it smoulder. To scent clothes or hair, hold them over the smoke, not too close.',
          ar: 'ضع قطعة صغيرة على فحم ساخن أو على مبخرة كهربائية واتركها تتبخّر. ولتعطير الملابس أو الشعر، مرّرها فوق الدخان دون أن تقربها كثيرًا.',
        },
      },
      {
        q: { en: 'Can I use an electric burner?', ar: 'هل أستطيع استخدام مبخرة كهربائية؟' },
        a: {
          en: 'Yes. It is cleaner than charcoal and easier to control, and the scent comes out a little softer.',
          ar: 'نعم. هي أنظف من الفحم وأسهل في التحكم، وتخرج الرائحة أنعم قليلًا.',
        },
      },
      {
        q: { en: 'How long does the scent stay in the room?', ar: 'كم تبقى رائحة البخور في المكان؟' },
        a: {
          en: 'Usually a few hours. A smaller room with the doors closed holds it longer.',
          ar: 'عادة بضع ساعات. وتبقى أطول في الغرف الصغيرة إذا كانت الأبواب مغلقة.',
        },
      },
      {
        q: { en: 'Is bakhoor safe to burn at home?', ar: 'هل البخور آمن في البيت؟' },
        a: {
          en: 'Yes, with a little care. Keep the room aired, never leave a burner on when nobody is around, and keep it out of reach of children.',
          ar: 'نعم، مع قليل من الانتباه. احرص على تهوية المكان، ولا تترك المبخرة مشتعلة دون أحد، وأبعدها عن متناول الأطفال.',
        },
      },
      delivery(d),
    ],
  },

  'oud-maattar': {
    title: { en: "Oud Ma'attar (Muattar) in the UAE", ar: 'معطّر العود في الإمارات' },
    description: {
      en: "Oud ma'attar: agarwood chips soaked in perfume oils for a richer, layered smoke than plain bakhoor. For your home, majlis and clothes. Delivery across the UAE.",
      ar: 'معطّر العود: قطع من خشب العود مشبعة بالزيوت العطرية، دخانه أغنى وأعمق من البخور العادي. لتعطير البيت والمجلس والملابس، مع التوصيل لكل الإمارات.',
    },
    h1: { en: "Oud ma'attar, agarwood soaked in perfume oils", ar: 'معطّر العود، عود مشبع بالزيوت العطرية' },
    intro: {
      en: [
        "Oud ma'attar is made from agarwood chips soaked in perfume oils. When you heat them, the oud and the oils come out together, so the smoke is richer and more layered than plain bakhoor.",
        'One piece on the mabkhara is enough to scent the majlis, your abaya or kandura, and your hair before you go out.',
      ],
      ar: [
        'معطّر العود قطع من خشب العود تُنقع في الزيوت العطرية. وعندما تسخن، تخرج رائحة العود والزيوت معًا، فيكون الدخان أغنى وأعمق من البخور العادي.',
        'قطعة واحدة على المبخرة تكفي لتعطير المجلس والعباية أو الكندورة والشعر قبل الخروج.',
      ],
    },
    faq: (d) => [
      {
        q: { en: "What is the difference between oud ma'attar and bakhoor?", ar: 'ما الفرق بين معطّر العود والبخور؟' },
        a: {
          en: "Oud ma'attar is real agarwood soaked in perfume oils, so you smell the oud itself under the perfume. Bakhoor is a blend of wood, resin and fragrance pressed together. Ma'attar is usually deeper and richer.",
          ar: 'معطّر العود خشب عود حقيقي منقوع في الزيوت العطرية، فتشمّ رائحة العود نفسه تحت العطر. أما البخور فخليط من الخشب والراتنج والعطر مضغوط معًا. والمعطّر عادة أعمق وأغنى.',
        },
      },
      {
        q: { en: "How do I use oud ma'attar?", ar: 'كيف أستخدم معطّر العود؟' },
        a: {
          en: 'Place one piece on hot charcoal or an electric mabkhara and let it heat slowly. Pass your clothes and hair over the smoke, keeping a little distance.',
          ar: 'ضع قطعة واحدة على فحم ساخن أو على مبخرة كهربائية واتركها تسخن على مهل. مرّر ملابسك وشعرك فوق الدخان مع ترك مسافة بسيطة.',
        },
      },
      {
        q: { en: 'How many uses do I get from one piece?', ar: 'كم مرة أستخدم القطعة الواحدة؟' },
        a: {
          en: 'A piece usually gives one long session. On an electric burner on low heat you can often use it twice.',
          ar: 'القطعة تكفي عادة لجلسة واحدة طويلة. وعلى المبخرة الكهربائية بحرارة منخفضة يمكن استخدامها مرتين في الغالب.',
        },
      },
      delivery(d),
    ],
  },

  'concentrated-oils': {
    title: { en: 'Concentrated Perfume Oils, Alcohol-Free', ar: 'زيوت عطرية مركّزة بدون كحول' },
    description: {
      en: 'Alcohol-free concentrated perfume oils that sit close to the skin and last. Musky, woody and rose blends from AED 60, delivered across the UAE.',
      ar: 'زيوت عطرية مركّزة خالية من الكحول، تبقى قريبة من البشرة وتدوم. خلطات مسك وخشب وورد من 60 درهم، مع التوصيل لكل الإمارات.',
    },
    h1: { en: 'Concentrated perfume oils, alcohol-free', ar: 'زيوت عطرية مركّزة، خالية من الكحول' },
    intro: {
      en: [
        'A perfume oil behaves differently from a spray. With no alcohol in it, the scent stays close to your skin, warms up with you and lasts longer.',
        'One drop on the wrist or behind the ear is enough. Wear it on its own, or under your eau de parfum to give it more depth.',
      ],
      ar: [
        'الزيت العطري يختلف عن البخاخ. لأنه خالٍ من الكحول، تبقى الرائحة قريبة من بشرتك، وتدفأ معك، وتدوم أطول.',
        'تكفي قطرة واحدة على المعصم أو خلف الأذن. استخدمه وحده، أو تحت ماء العطر ليعطيه عمقًا أكثر.',
      ],
    },
    faq: (d) => [
      {
        q: { en: 'What is the difference between a perfume oil and an eau de parfum?', ar: 'ما الفرق بين الزيت العطري وماء العطر؟' },
        a: {
          en: 'An oil has no alcohol. It is more concentrated, stays closer to the skin and lasts longer. An eau de parfum spreads further, so people around you notice it more.',
          ar: 'الزيت لا يحتوي على كحول، وهو أكثر تركيزًا، ويبقى أقرب إلى البشرة ويدوم أطول. أما ماء العطر فينتشر أكثر، فيلاحظه من حولك أكثر.',
        },
      },
      {
        q: { en: 'How do I apply a perfume oil?', ar: 'كيف أضع الزيت العطري؟' },
        a: {
          en: 'Dab a small drop on your wrists, neck or behind your ears. Do not rub it in, just let it settle.',
          ar: 'ضع قطرة صغيرة على المعصمين أو الرقبة أو خلف الأذنين. لا تفركها، اتركها تستقر وحدها.',
        },
      },
      {
        q: { en: 'Can I wear it with my perfume?', ar: 'هل أستطيع وضعه مع عطري؟' },
        a: {
          en: 'Yes, and it works well. Put the oil on first, then spray your eau de parfum over it.',
          ar: 'نعم، والنتيجة جميلة. ضع الزيت أولًا، ثم رشّ ماء العطر فوقه.',
        },
      },
      delivery(d),
    ],
  },

  'discovery-sets': {
    title: { en: 'Perfume Discovery Sets & Samples UAE', ar: 'مجموعات استكشاف وعينات عطور' },
    description: {
      en: 'Try ALAYNAA’S at home before you choose a full bottle. Discovery sets with 2ml eau de parfum samples, bakhoor and oud ma’attar, from AED 50. UAE delivery.',
      ar: 'جرّب عطورنا في البيت قبل أن تختار الزجاجة الكاملة. مجموعات استكشاف فيها عينات عطر 2 مل وبخور ومعطّر عود، من 50 درهم، مع التوصيل لكل الإمارات.',
    },
    h1: { en: 'Perfume discovery sets and samples', ar: 'مجموعات استكشاف وعينات عطور' },
    intro: {
      en: [
        'It is hard to choose a perfume from a description. A discovery set lets you wear our fragrances on your own skin for a few days before you decide on a full bottle.',
        'Build your own Discovery Set: choose any four of our perfumes in 10ml and a white or black box. Or start with the Crown Discovery Set: five 2ml eaux de parfum, a bakhoor tab and two pieces of oud ma’attar, the whole house in one small box.',
      ],
      ar: [
        'من الصعب أن تختار عطرًا من وصفه فقط. مجموعة الاستكشاف تتيح لك أن تجرّب عطورنا على بشرتك لعدة أيام قبل أن تقرر الزجاجة الكاملة.',
        'كوّن مجموعة الاكتشاف بنفسك: اختر أي أربعة من عطورنا بحجم 10 مل، ثم علبة بيضاء أو سوداء. أو ابدأ بمجموعة التاج: خمسة عطور بحجم 2 مل، وقطعة بخور، وقطعتان من معطّر العود، لتتعرف على كل ما نصنعه في علبة صغيرة واحدة.',
      ],
    },
    faq: (d) => [
      {
        q: { en: 'What is inside the Crown Discovery Set?', ar: 'ماذا تحتوي مجموعة التاج؟' },
        a: {
          en: 'Five 2ml eaux de parfum, one bakhoor tab and two pieces of oud ma’attar.',
          ar: 'خمسة عطور بحجم 2 مل، وقطعة بخور واحدة، وقطعتان من معطّر العود.',
        },
      },
      {
        q: { en: 'Can I choose the perfumes in the Discovery Set?', ar: 'هل أستطيع اختيار العطور في مجموعة الاكتشاف؟' },
        a: {
          en: 'Yes. Pick any four of our perfumes in 10ml, the same one twice if you like, and choose a white or black box.',
          ar: 'نعم. اختر أي أربعة من عطورنا بحجم 10 مل، ويمكنك اختيار العطر نفسه مرتين، ثم اختر علبة بيضاء أو سوداء.',
        },
      },
      {
        q: { en: 'How many sprays are in a 2ml sample?', ar: 'كم رشة في عينة 2 مل؟' },
        a: {
          en: 'About 20 to 30 sprays. That is enough to wear a perfume for several days and really know it.',
          ar: 'حوالي 20 إلى 30 رشة، وهذا يكفي لتلبس العطر عدة أيام وتعرفه جيدًا.',
        },
      },
      {
        q: { en: 'Can I get free samples?', ar: 'هل أستطيع الحصول على عينات مجانية؟' },
        a: {
          en: 'Yes. Play the Scent Game, answer six quick questions, and we will choose five 2ml perfume samples for you as a gift.',
          ar: 'نعم. العب لعبة العطور، وأجب عن ست أسئلة سريعة، ونختار لك خمس عينات عطر بحجم 2 مل هدية منا.',
        },
      },
      {
        q: { en: 'Is a discovery set a good gift?', ar: 'هل مجموعة الاستكشاف هدية مناسبة؟' },
        a: {
          en: 'It is one of the easiest gifts to get right, especially when you are not sure what someone likes.',
          ar: 'هي من أسهل الهدايا التي لا تخطئ، خاصة عندما لا تعرف ذوق الشخص تمامًا.',
        },
      },
      delivery(d),
    ],
  },
};

export const SHOP_SEO = {
  title: { en: 'Shop Perfume, Bakhoor & Oud Online in the UAE', ar: 'تسوّق العطور والبخور والعود أونلاين في الإمارات' },
  description: {
    en: 'All ALAYNAA’S fragrances in one place: eau de parfum, bakhoor, oud ma’attar, perfume oils and discovery sets. Filter by scent family and size. UAE delivery.',
    ar: 'كل عطورنا في مكان واحد: ماء العطر والبخور ومعطّر العود والزيوت العطرية ومجموعات الاستكشاف. صفِّ حسب العائلة العطرية والحجم، مع التوصيل لكل الإمارات.',
  },
  h1: { en: 'Shop perfume, bakhoor and oud', ar: 'تسوّق العطور والبخور والعود' },
};

/** Delivery facts from the store settings (same defaults as the cart). */
export const deliveryFacts = (s = {}) => ({
  fee: Number(s.shipping_fee ?? 15),
  freeOver: Number(s.shipping_free_over ?? 200),
  days: String(s.delivery_days || '2 - 5').replace(/\s*-\s*/, ' to '),
  daysAr: String(s.delivery_days || '2 - 5').replace(/\s*-\s*/, ' إلى '),
});

/** The category's search text in one language, with the FAQ filled in. */
export function categorySeo(slug, lang, settings) {
  const c = CATEGORY_SEO[slug];
  if (!c) return null;
  const pick = (o) => (o ? o[lang] || o.en : '');
  return {
    title: pick(c.title),
    description: pick(c.description),
    h1: pick(c.h1),
    intro: c.intro[lang] || c.intro.en,
    faq: c.faq(deliveryFacts(settings)).map((x) => ({ q: pick(x.q), a: pick(x.a) })),
  };
}
