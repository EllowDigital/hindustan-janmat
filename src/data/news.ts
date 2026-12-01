/**
 * DEMONSTRATION CONTENT ONLY — sample stories, not verified reporting.
 * Shape mirrors a future database record so this file can be swapped for a query layer.
 */
import parliament from "@/assets/news-parliament.jpg";
import lucknow from "@/assets/news-lucknow.jpg";
import cricket from "@/assets/news-cricket.jpg";
import education from "@/assets/news-education.jpg";
import business from "@/assets/news-business.jpg";
import rally from "@/assets/news-rally.jpg";
import kanpur from "@/assets/news-kanpur.jpg";
import film from "@/assets/news-film.jpg";
import tech from "@/assets/news-tech.jpg";
import type { Lang, TranslationKey } from "@/lib/translations";
import type { ArticleNode } from "@/lib/cms/content";

export type CategorySlug =
  | "national"
  | "politics"
  | "uttar-pradesh"
  | "lucknow"
  | "kanpur"
  | "business"
  | "technology"
  | "education"
  | "sports"
  | "entertainment";

export type Category = { slug: CategorySlug; label: Record<Lang, string> };

export const categories: Record<CategorySlug, Category> = {
  national: { slug: "national", label: { hi: "देश", en: "National" } },
  politics: { slug: "politics", label: { hi: "राजनीति", en: "Politics" } },
  "uttar-pradesh": { slug: "uttar-pradesh", label: { hi: "उत्तर प्रदेश", en: "Uttar Pradesh" } },
  lucknow: { slug: "lucknow", label: { hi: "लखनऊ", en: "Lucknow" } },
  kanpur: { slug: "kanpur", label: { hi: "कानपुर", en: "Kanpur" } },
  business: { slug: "business", label: { hi: "व्यापार", en: "Business" } },
  technology: { slug: "technology", label: { hi: "तकनीक", en: "Technology" } },
  education: { slug: "education", label: { hi: "शिक्षा", en: "Education" } },
  sports: { slug: "sports", label: { hi: "खेल", en: "Sports" } },
  entertainment: { slug: "entertainment", label: { hi: "मनोरंजन", en: "Entertainment" } },
};

export type NavItem = { key: TranslationKey; slug: CategorySlug | "latest" | null };
export const navItems: NavItem[] = [
  { key: "nav_home", slug: null },
  { key: "nav_latest", slug: "latest" },
  { key: "nav_national", slug: "national" },
  { key: "nav_politics", slug: "politics" },
  { key: "nav_uttar_pradesh", slug: "uttar-pradesh" },
  { key: "nav_lucknow", slug: "lucknow" },
  { key: "nav_kanpur", slug: "kanpur" },
  { key: "nav_business", slug: "business" },
  { key: "nav_education", slug: "education" },
  { key: "nav_sports", slug: "sports" },
  { key: "nav_entertainment", slug: "entertainment" },
];

/**
 * Article content language is independent of interface language.
 * `translations` is reserved for future bilingual records.
 */
export type ArticleContent = {
  slug?: string;
  title: string;
  excerpt: string;
  body: string[];
  structuredBody?: ArticleNode[];
};
export type Article = ArticleContent & {
  translationGroup?: string;
  seoTitle?: string;
  seoDescription?: string;
  id: string;
  slug: string;
  lang: Lang;
  translations?: Partial<Record<Lang, ArticleContent>>;
  category: string;
  tags: string[];
  image: string;
  imageAlt: string;
  imageCaption?: string;
  imageCredit?: string;
  author: string;
  location: string;
  publishedAt: string; // ISO
  readMins: number;
  isBreaking?: boolean;
  isFeatured?: boolean;
  isVideo?: boolean;
  videoDuration?: string;
  views: number;
};

/** Return content in the preferred language when a translation exists, else the original. */
export function getContent(a: Article, preferred: Lang): ArticleContent & { lang: Lang } {
  if (a.lang === preferred) return { ...a, lang: a.lang };
  const tr = a.translations?.[preferred];
  return tr
    ? { ...tr, lang: preferred }
    : {
        title: a.title,
        excerpt: a.excerpt,
        body: a.body,
        ...(a.structuredBody ? { structuredBody: a.structuredBody } : {}),
        lang: a.lang,
      };
}

const body = (lead: string): string[] => [
  lead,
  "अधिकारियों के अनुसार इस विषय पर आने वाले दिनों में और जानकारी साझा की जाएगी। स्थानीय नागरिकों और विशेषज्ञों ने इस घटनाक्रम पर अपनी-अपनी प्रतिक्रियाएँ दी हैं।",
  "यह लेख डेमो सामग्री है और केवल वेबसाइट के डिज़ाइन को प्रदर्शित करने के लिए लिखा गया है। इसे सत्यापित समाचार न माना जाए।",
];

let n = 0;
const a = (
  p: Omit<Article, "id" | "body" | "lang" | "tags"> & {
    lang?: Lang;
    tags?: CategorySlug[];
    body?: string[];
  },
): Article => {
  n += 1;
  return {
    id: String(n),
    lang: p.lang ?? "hi",
    tags: p.tags ?? [p.category],
    body: p.body ?? body(p.excerpt),
    ...p,
  } as Article;
};

export const articles: Article[] = [
  a({
    slug: "sansad-sheetkalin-satra-arthvyavastha-bahas",
    title: "संसद के शीतकालीन सत्र में अर्थव्यवस्था पर लंबी बहस, विपक्ष ने महँगाई का मुद्दा उठाया",
    excerpt:
      "सत्र के पहले दिन सरकार और विपक्ष के बीच विकास दर, रोज़गार और महँगाई को लेकर तीखी चर्चा हुई; कई विधेयक इस सप्ताह पेश होने की संभावना।",
    category: "national",
    tags: ["national", "politics"],
    image: parliament,
    imageAlt: "संसद भवन के बाहर मीडियाकर्मी",
    author: "रोहित मिश्रा",
    location: "नई दिल्ली",
    publishedAt: "2026-11-08T03:10:00Z",
    readMins: 6,
    isBreaking: true,
    isFeatured: true,
    views: 98200,
  }),
  a({
    slug: "lucknow-metro-doosra-charan",
    title: "लखनऊ मेट्रो के दूसरे चरण को मंज़ूरी, चारबाग से वसंत कुंज तक बनेगा नया कॉरिडोर",
    excerpt: "नए कॉरिडोर से पुराने लखनऊ के घनी आबादी वाले इलाकों को सीधी मेट्रो सुविधा मिलेगी।",
    category: "lucknow",
    tags: ["lucknow", "uttar-pradesh"],
    image: lucknow,
    imageAlt: "लखनऊ का बड़ा इमामबाड़ा और व्यस्त सड़क",
    author: "शालिनी वर्मा",
    location: "लखनऊ",
    publishedAt: "2026-11-08T02:40:00Z",
    readMins: 4,
    isBreaking: true,
    isFeatured: true,
    views: 64100,
  }),
  a({
    slug: "bharat-t20-shrinkhla-jeet",
    title: "रोमांचक मुक़ाबले में भारत ने आख़िरी ओवर में जीती टी20 शृंखला",
    excerpt:
      "मध्यक्रम की शानदार साझेदारी और डेथ ओवरों में कसी हुई गेंदबाज़ी ने भारत को 3-2 से शृंखला दिलाई।",
    category: "sports",
    image: cricket,
    imageAlt: "स्टेडियम में शॉट खेलता बल्लेबाज़",
    author: "अमन सिंह",
    location: "अहमदाबाद",
    publishedAt: "2026-11-08T01:55:00Z",
    readMins: 3,
    isBreaking: true,
    isFeatured: true,
    views: 120400,
  }),
  a({
    slug: "up-board-pariksha-samay-sarini",
    title:
      "यूपी बोर्ड परीक्षा 2027 की समय-सारिणी जारी, फ़रवरी के दूसरे सप्ताह से शुरू होंगी परीक्षाएँ",
    excerpt: "हाईस्कूल और इंटरमीडिएट के लगभग 55 लाख परीक्षार्थी इस बार परीक्षा में शामिल होंगे।",
    category: "education",
    tags: ["education", "uttar-pradesh"],
    image: education,
    imageAlt: "परीक्षा देते छात्र",
    author: "नेहा त्रिपाठी",
    location: "प्रयागराज",
    publishedAt: "2026-11-08T01:20:00Z",
    readMins: 3,
    isFeatured: true,
    views: 87300,
  }),
  a({
    slug: "sensex-record-unchai",
    title: "सेंसेक्स नई रिकॉर्ड ऊँचाई पर, बैंकिंग और आईटी शेयरों में ज़ोरदार ख़रीदारी",
    excerpt: "विदेशी निवेशकों की वापसी और बेहतर तिमाही नतीजों से बाज़ार में उत्साह बना रहा।",
    category: "business",
    image: business,
    imageAlt: "शेयर बाज़ार की स्क्रीन",
    author: "विकास अग्रवाल",
    location: "मुंबई",
    publishedAt: "2026-11-08T00:45:00Z",
    readMins: 4,
    isBreaking: true,
    views: 45200,
  }),
  a({
    slug: "vidhan-sabha-chunav-taiyari",
    title: "विधानसभा चुनाव से पहले दलों ने तेज़ की तैयारियाँ, गठबंधन पर मंथन जारी",
    excerpt:
      "प्रमुख दलों ने ज़िला स्तर पर बैठकों का दौर शुरू किया; सीट बँटवारे पर अगले महीने फ़ैसला संभव।",
    category: "politics",
    tags: ["politics", "uttar-pradesh"],
    image: rally,
    imageAlt: "तिरंगे झंडों के साथ जनसभा में भीड़",
    author: "रोहित मिश्रा",
    location: "लखनऊ",
    publishedAt: "2026-11-07T23:30:00Z",
    readMins: 5,
    isFeatured: true,
    views: 73900,
  }),
  a({
    slug: "kanpur-ganga-ghat-saundaryikaran",
    title: "कानपुर में गंगा घाटों का सौंदर्यीकरण, सुबह की आरती के लिए उमड़ रहे श्रद्धालु",
    excerpt: "नगर निगम ने घाटों पर नई रोशनी, बैठने की व्यवस्था और सफ़ाई अभियान शुरू किया है।",
    category: "kanpur",
    tags: ["kanpur", "uttar-pradesh"],
    image: kanpur,
    imageAlt: "सूर्योदय के समय गंगा घाट",
    author: "प्रवीण कटियार",
    location: "कानपुर",
    publishedAt: "2026-11-07T22:50:00Z",
    readMins: 3,
    views: 31800,
  }),
  a({
    slug: "bengaluru-startup-funding",
    title: "Indian startups see funding revival as AI ventures attract early-stage capital",
    excerpt:
      "Investors say seed and Series A rounds picked up this quarter, led by enterprise software and AI tooling firms.",
    lang: "en",
    category: "technology",
    tags: ["technology", "business"],
    image: tech,
    imageAlt: "Engineers working in a Bengaluru office",
    author: "Ananya Rao",
    location: "Bengaluru",
    publishedAt: "2026-11-07T21:15:00Z",
    readMins: 5,
    body: [
      "Investors say seed and Series A rounds picked up this quarter, led by enterprise software and AI tooling firms.",
      "Founders report longer due-diligence cycles but healthier valuations compared with the previous year.",
      "This article is demonstration content written to showcase the website design and is not verified reporting.",
    ],
    views: 28700,
  }),
  a({
    slug: "film-mahotsav-mumbai",
    title: "मुंबई फ़िल्म महोत्सव का भव्य आग़ाज़, क्षेत्रीय सिनेमा को मिला ख़ास मंच",
    excerpt: "इस बार महोत्सव में 40 से अधिक भारतीय भाषाओं की फ़िल्में प्रदर्शित की जाएँगी।",
    category: "entertainment",
    image: film,
    imageAlt: "रेड कार्पेट पर फ़ोटोग्राफ़र",
    author: "सना ख़ान",
    location: "मुंबई",
    publishedAt: "2026-11-07T20:40:00Z",
    readMins: 3,
    isFeatured: true,
    views: 56400,
  }),
  a({
    slug: "rail-network-vande-bharat",
    title: "उत्तर भारत में चार नई वंदे भारत ट्रेनें, यात्रा समय में दो घंटे तक की बचत",
    excerpt: "रेल मंत्रालय के अनुसार नई ट्रेनें दिसंबर के पहले सप्ताह से नियमित रूप से चलेंगी।",
    category: "national",
    image: parliament,
    imageAlt: "नई दिल्ली का दृश्य",
    author: "दीपक शर्मा",
    location: "नई दिल्ली",
    publishedAt: "2026-11-07T19:10:00Z",
    readMins: 3,
    views: 41200,
  }),
  a({
    slug: "kisan-msp-ghoshna",
    title: "रबी फ़सलों के समर्थन मूल्य में बढ़ोतरी, गेहूँ पर ₹150 प्रति क्विंटल का इज़ाफ़ा",
    excerpt: "किसान संगठनों ने फ़ैसले का स्वागत किया, पर लागत के हिसाब से इसे अपर्याप्त बताया।",
    category: "national",
    tags: ["national", "business"],
    image: rally,
    imageAlt: "जनसभा",
    author: "दीपक शर्मा",
    location: "नई दिल्ली",
    publishedAt: "2026-11-07T18:30:00Z",
    readMins: 4,
    views: 52300,
  }),
  a({
    slug: "up-expressway-nirman",
    title: "गंगा एक्सप्रेसवे का 80% काम पूरा, अगले वर्ष तक यातायात शुरू होने की उम्मीद",
    excerpt: "मेरठ से प्रयागराज तक बनने वाला एक्सप्रेसवे प्रदेश के 12 ज़िलों से होकर गुज़रेगा।",
    category: "uttar-pradesh",
    image: lucknow,
    imageAlt: "उत्तर प्रदेश की सड़क",
    author: "शालिनी वर्मा",
    location: "मेरठ",
    publishedAt: "2026-11-07T17:45:00Z",
    readMins: 4,
    views: 38800,
  }),
  a({
    slug: "lucknow-sardi-pradushan",
    title: "लखनऊ में सर्दी की दस्तक के साथ बढ़ा प्रदूषण, एक्यूआई 'ख़राब' श्रेणी में",
    excerpt:
      "प्रशासन ने निर्माण स्थलों पर पानी के छिड़काव और कूड़ा जलाने पर सख़्ती के निर्देश दिए।",
    category: "lucknow",
    tags: ["lucknow", "uttar-pradesh"],
    image: lucknow,
    imageAlt: "लखनऊ शहर",
    author: "शालिनी वर्मा",
    location: "लखनऊ",
    publishedAt: "2026-11-07T16:20:00Z",
    readMins: 2,
    views: 27400,
  }),
  a({
    slug: "kanpur-udyog-nivesh",
    title: "कानपुर में चमड़ा उद्योग को नई निर्यात नीति से राहत की उम्मीद",
    excerpt: "उद्यमियों का कहना है कि शुल्क में छूट से यूरोपीय बाज़ारों में प्रतिस्पर्धा बढ़ेगी।",
    category: "kanpur",
    tags: ["kanpur", "business", "uttar-pradesh"],
    image: business,
    imageAlt: "व्यापार",
    author: "प्रवीण कटियार",
    location: "कानपुर",
    publishedAt: "2026-11-07T15:00:00Z",
    readMins: 4,
    views: 19900,
  }),
  a({
    slug: "sansad-mahila-aarakshan-charcha",
    title: "राज्यसभा में डिजिटल डेटा संरक्षण संशोधन पर चर्चा, कई सदस्यों ने सुझाव दिए",
    excerpt:
      "सरकार ने कहा कि नागरिकों की निजता सर्वोच्च प्राथमिकता है; विधेयक प्रवर समिति को भेजा जा सकता है।",
    category: "politics",
    tags: ["politics", "national"],
    image: parliament,
    imageAlt: "संसद भवन",
    author: "रोहित मिश्रा",
    location: "नई दिल्ली",
    publishedAt: "2026-11-07T14:10:00Z",
    readMins: 5,
    views: 33600,
  }),
  a({
    slug: "neta-padyatra-purvanchal",
    title: "पूर्वांचल में विपक्ष की पदयात्रा, बेरोज़गारी और पलायन को बनाया मुद्दा",
    excerpt: "यात्रा 15 ज़िलों से होकर गुज़रेगी और दिसंबर में वाराणसी में समाप्त होगी।",
    category: "politics",
    tags: ["politics", "uttar-pradesh"],
    image: rally,
    imageAlt: "जनसभा में भीड़",
    author: "अंकित पांडेय",
    location: "गोरखपुर",
    publishedAt: "2026-11-07T12:30:00Z",
    readMins: 4,
    views: 29100,
  }),
  a({
    slug: "sarkari-bharti-shikshak",
    title: "प्रदेश में 25,000 शिक्षक पदों पर भर्ती का विज्ञापन जल्द, आवेदन ऑनलाइन होंगे",
    excerpt:
      "शिक्षा विभाग ने चयन प्रक्रिया को पारदर्शी बनाने के लिए नई डिजिटल व्यवस्था लागू करने की बात कही।",
    category: "education",
    tags: ["education", "uttar-pradesh"],
    image: education,
    imageAlt: "कक्षा में छात्र",
    author: "नेहा त्रिपाठी",
    location: "लखनऊ",
    publishedAt: "2026-11-07T11:15:00Z",
    readMins: 3,
    views: 91200,
  }),
  a({
    slug: "neet-counselling-badlav",
    title: "Medical counselling to move to a single national portal from next session",
    excerpt:
      "Students will be able to track seat allotment rounds and document verification in one place.",
    lang: "en",
    category: "education",
    image: education,
    imageAlt: "Students in an exam hall",
    author: "Ananya Rao",
    location: "New Delhi",
    publishedAt: "2026-11-07T10:00:00Z",
    readMins: 3,
    body: [
      "Students will be able to track seat allotment rounds and document verification in one place.",
      "Officials said the change is intended to reduce duplicate registrations across states.",
      "This article is demonstration content and is not verified reporting.",
    ],
    views: 22800,
  }),
  a({
    slug: "upi-lenden-record",
    title: "यूपीआई लेनदेन ने अक्टूबर में बनाया नया रिकॉर्ड, छोटे शहरों की हिस्सेदारी बढ़ी",
    excerpt: "टियर-2 और टियर-3 शहरों से डिजिटल भुगतान में सालाना 40% की वृद्धि दर्ज की गई।",
    category: "technology",
    tags: ["technology", "business"],
    image: tech,
    imageAlt: "दफ़्तर में काम करते युवा",
    author: "विकास अग्रवाल",
    location: "मुंबई",
    publishedAt: "2026-11-07T09:20:00Z",
    readMins: 3,
    views: 36700,
  }),
  a({
    slug: "hockey-junior-world-cup",
    title: "जूनियर हॉकी विश्व कप: भारत सेमीफ़ाइनल में, नीदरलैंड से होगा मुक़ाबला",
    excerpt: "क्वार्टर फ़ाइनल में भारत ने बेल्जियम को 4-2 से हराया; कप्तान ने दो गोल दागे।",
    category: "sports",
    image: cricket,
    imageAlt: "स्टेडियम",
    author: "अमन सिंह",
    location: "भुवनेश्वर",
    publishedAt: "2026-11-07T08:00:00Z",
    readMins: 2,
    views: 25400,
  }),
  a({
    slug: "web-series-hindi-trend",
    title: "छोटे शहरों की कहानियों वाली वेब सीरीज़ दर्शकों की पहली पसंद",
    excerpt:
      "स्ट्रीमिंग मंचों के आँकड़ों के अनुसार हिंदी क्षेत्रीय कहानियों की दर्शक संख्या दोगुनी हुई।",
    category: "entertainment",
    image: film,
    imageAlt: "रेड कार्पेट",
    author: "सना ख़ान",
    location: "मुंबई",
    publishedAt: "2026-11-07T07:10:00Z",
    readMins: 3,
    views: 18300,
  }),
  a({
    slug: "video-lucknow-heritage-walk",
    title: "वीडियो: लखनऊ की हेरिटेज वॉक — नवाबी विरासत की सैर",
    excerpt: "पुराने लखनऊ की गलियों, इमारतों और ज़ायकों की एक झलक।",
    category: "lucknow",
    tags: ["lucknow", "uttar-pradesh"],
    image: lucknow,
    imageAlt: "बड़ा इमामबाड़ा",
    author: "वीडियो डेस्क",
    location: "लखनऊ",
    publishedAt: "2026-11-07T06:00:00Z",
    readMins: 1,
    isVideo: true,
    videoDuration: "4:12",
    views: 15200,
  }),
  a({
    slug: "video-sansad-bahas-mukhya-ansh",
    title: "वीडियो: संसद की बहस के मुख्य अंश",
    excerpt: "शीतकालीन सत्र के पहले दिन के प्रमुख भाषणों का सारांश।",
    category: "national",
    tags: ["national", "politics"],
    image: parliament,
    imageAlt: "संसद भवन",
    author: "वीडियो डेस्क",
    location: "नई दिल्ली",
    publishedAt: "2026-11-07T05:00:00Z",
    readMins: 1,
    isVideo: true,
    videoDuration: "6:48",
    views: 22100,
  }),
  a({
    slug: "video-ganga-aarti-kanpur",
    title: "वीडियो: कानपुर की गंगा आरती का मनमोहक दृश्य",
    excerpt: "सुबह की आरती और घाटों की नई रौनक़।",
    category: "kanpur",
    tags: ["kanpur", "uttar-pradesh"],
    image: kanpur,
    imageAlt: "गंगा घाट",
    author: "वीडियो डेस्क",
    location: "कानपुर",
    publishedAt: "2026-11-07T04:00:00Z",
    readMins: 1,
    isVideo: true,
    videoDuration: "3:05",
    views: 12800,
  }),
  a({
    slug: "video-match-highlights",
    title: "वीडियो: आख़िरी ओवर का रोमांच — मैच हाइलाइट्स",
    excerpt: "निर्णायक मुक़ाबले के सबसे यादगार पल।",
    category: "sports",
    image: cricket,
    imageAlt: "क्रिकेट मैच",
    author: "वीडियो डेस्क",
    location: "अहमदाबाद",
    publishedAt: "2026-11-07T03:00:00Z",
    readMins: 1,
    isVideo: true,
    videoDuration: "8:30",
    views: 40500,
  }),
];

export const photoGallery = [
  {
    id: "p1",
    image: parliament,
    caption: { hi: "संसद भवन पर सूर्यास्त", en: "Sunset over Parliament" },
  },
  {
    id: "p2",
    image: kanpur,
    caption: { hi: "कानपुर के गंगा घाट पर सुबह", en: "Morning at Kanpur's Ganga ghat" },
  },
  {
    id: "p3",
    image: lucknow,
    caption: { hi: "लखनऊ का बड़ा इमामबाड़ा", en: "Lucknow's Bara Imambara" },
  },
  {
    id: "p4",
    image: rally,
    caption: { hi: "जनसभा में उमड़ी भीड़", en: "Crowds at a public rally" },
  },
  { id: "p5", image: cricket, caption: { hi: "स्टेडियम में रोमांच", en: "Stadium thrills" } },
];

/* ---------- Query helpers (replace with database queries later) ---------- */
const demoEnabled = import.meta.env.DEV && import.meta.env["VITE_DEMO_CONTENT"] === "true";
const sorted = (source: Article[] = demoEnabled ? articles : []) =>
  [...source].sort((x, y) => y.publishedAt.localeCompare(x.publishedAt));
export const getLatest = (limit = 8, source?: Article[]) =>
  sorted(source)
    .filter((x) => !x.isVideo)
    .slice(0, limit);
export const getBreaking = (source?: Article[]) => sorted(source).filter((x) => x.isBreaking);
export const getFeatured = (source?: Article[]) => sorted(source).filter((x) => x.isFeatured);
export const getVideos = (source?: Article[]) => sorted(source).filter((x) => x.isVideo);
export const getTrending = (limit = 6, source?: Article[]) =>
  sorted(source)
    .filter((x) => !x.isVideo)
    .sort((x, y) => y.views - x.views)
    .slice(0, limit);
export const getByCategory = (slug: string, limit?: number, source?: Article[]) => {
  const list = sorted(source).filter((x) => !x.isVideo && x.tags.includes(slug));
  return limit ? list.slice(0, limit) : list;
};
export const getBySlug = (slug: string, source?: Article[], language?: Lang) =>
  sorted(source).find((x) => x.slug === slug && (!language || x.lang === language));
export const isCategorySlug = (s: string): s is CategorySlug => s in categories;
export const searchArticles = (q: string, source?: Article[]) => {
  const term = q.trim().toLowerCase();
  if (!term) return [];
  return sorted(source).filter((x) =>
    [
      x.title,
      x.excerpt,
      x.location,
      x.author,
      isCategorySlug(x.category) ? categories[x.category].label.hi : x.category,
      isCategorySlug(x.category) ? categories[x.category].label.en : x.category,
    ].some((f) => f.toLowerCase().includes(term)),
  );
};

export function formatDate(iso: string, lang: Lang) {
  return new Intl.DateTimeFormat(lang === "hi" ? "hi-IN" : "en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso));
}
