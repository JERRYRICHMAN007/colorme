/**
 * DEFAULT SITE CONTENT
 * --------------------
 * Everything the founder may want to change (prices, editions, features, survey
 * questions, FAQ, contact details, experiments) lives here as data.
 *
 * At runtime these defaults are overridden by whatever is saved from the admin
 * "Content" screen (stored in the `settings` table), so changes do NOT need a rebuild.
 */

export type Status = "confirmed" | "in-development" | "concept";

export type SiteSettings = {
  brandName: string;
  tagline: string;
  philosophy: string;
  journalYear: number;
  contactEmail: string;
  whatsapp: string;
  location: string;
  socials: { label: string; url: string }[];
  launchIncentive: string;
  siteUrl: string;
};

export type Feature = {
  id: string;
  title: string;
  description: string;
  status: Status;
};

export type Edition = {
  id: string;
  name: string;
  summary: string;
  includes: string[];
  status: Status;
  /** Price points for willingness-to-pay testing. One is shown at random per visitor. */
  pricePoints: { GHS: number[]; USD: number[] };
  /** Confirmed price, once decided. Leave null while still researching. */
  confirmedPrice: { GHS: number | null; USD: number | null };
};

export type QuestionType = "single" | "multi" | "scale" | "text" | "price-test" | "price-range";

export type Question = {
  id: string;
  type: QuestionType;
  prompt: string;
  help?: string;
  options?: string[];
  /** For price-range: ranges per currency */
  ranges?: { GHS: string[]; USD: string[] };
  /** For price-test: which edition's pricePoints to sample */
  edition?: string;
  required?: boolean;
  allowOther?: boolean;
  scaleLabels?: [string, string];
};

export type FaqItem = { q: string; a: string };

export type Experiment = {
  id: string;
  description: string;
  active: boolean;
  variants: { id: string; label: string }[];
};

export type ContentMap = {
  site: SiteSettings;
  features: Feature[];
  editions: Edition[];
  survey: Question[];
  faq: FaqItem[];
  experiments: Experiment[];
};

export const DEFAULT_CONTENT: ContentMap = {
  site: {
    brandName: "Color Me",
    tagline: "Your life is a story. Plan it, live it, colour it and remember it.",
    philosophy: "Your life is a story. Plan it, live it, colour it and remember it.",
    journalYear: 2027,
    contactEmail: "hello@your-domain.com",
    whatsapp: "+233 XX XXX XXXX",
    location: "Accra, Ghana",
    socials: [
      { label: "Instagram", url: "https://instagram.com/" },
      { label: "TikTok", url: "https://tiktok.com/" },
      { label: "Pinterest", url: "https://pinterest.com/" },
      { label: "Facebook", url: "https://facebook.com/" },
    ],
    launchIncentive:
      "Early-access members get first notice when orders open, a founding-member launch discount, and a vote on what goes into the first edition.",
    siteUrl: "http://localhost:3000",
  },

  features: [
    { id: "monthly-pages", title: "Twelve illustrated monthly pages", description: "A full page for every month with a colourable portrait, vision, affirmations, goals, weekly plans, gratitude and a calendar.", status: "confirmed" },
    { id: "life-goals", title: "Goals for every part of life", description: "Financial, academic, career, business, relationships and spiritual goals, tracked month by month.", status: "confirmed" },
    { id: "savings-calendar", title: "Monthly savings calendar", description: "Mark each day you make a deposit, at an amount you choose.", status: "confirmed" },
    { id: "year-review", title: "Year-end review with % trackers", description: "Six life areas reviewed: what you planned, what went right and wrong, and your real completion percentage.", status: "confirmed" },
    { id: "reflection", title: "Reflection, letter & memories", description: "Biggest achievement, lessons, a letter to your January self, and a page for your favourite moments.", status: "confirmed" },
    { id: "portrait-sketches", title: "Your photos as colouring sketches", description: "Your own photographs turned into clean black-and-white line art, printed in your journal for you to colour.", status: "in-development" },
    { id: "personalised-cover", title: "Personalised cover", description: "Your name, your portrait and your word for the year on the cover.", status: "in-development" },
    { id: "about-me", title: "About Me & intentions pages", description: "An introduction to you, your vision for the year and your personal intentions.", status: "in-development" },
    { id: "digital-edition", title: "Digital printable edition", description: "A downloadable version you print at home or use on a tablet.", status: "concept" },
    { id: "gift-edition", title: "Gift & couples editions", description: "Special editions for gifting, couples and special occasions.", status: "concept" },
  ],

  editions: [
    {
      id: "standard-printed",
      name: "Standard Printed Journal",
      summary: "The full 2027 journal with illustrated monthly pages, printed and bound.",
      includes: ["12 illustrated monthly pages", "Savings calendars", "Year-end review & trackers", "Reflection & memories pages"],
      status: "concept",
      pricePoints: { GHS: [150, 200, 250, 300], USD: [18, 24, 30, 36] },
      confirmedPrice: { GHS: null, USD: null },
    },
    {
      id: "personalised-printed",
      name: "Personalised Portrait Journal",
      summary: "Everything in Standard, with your own photos turned into colouring sketches on every monthly page.",
      includes: ["Everything in Standard", "Up to 12 portrait sketches from your photos", "Personalised cover with your name"],
      status: "concept",
      pricePoints: { GHS: [300, 400, 500, 650], USD: [35, 45, 55, 70] },
      confirmedPrice: { GHS: null, USD: null },
    },
    {
      id: "digital-printable",
      name: "Digital Printable Journal",
      summary: "A high-quality PDF you can print at home or fill in on a tablet.",
      includes: ["Full journal as PDF", "Print as many copies as you need", "Instant download"],
      status: "concept",
      pricePoints: { GHS: [50, 80, 120, 150], USD: [7, 10, 14, 18] },
      confirmedPrice: { GHS: null, USD: null },
    },
    {
      id: "premium",
      name: "Premium Keepsake Edition",
      summary: "Premium paper and binding, extra personalisation and a memories pocket.",
      includes: ["Everything in Personalised", "Premium hardcover & paper", "Extra memory pages & pocket", "Gift box"],
      status: "concept",
      pricePoints: { GHS: [600, 800, 1000, 1200], USD: [65, 85, 105, 130] },
      confirmedPrice: { GHS: null, USD: null },
    },
    {
      id: "gift",
      name: "Gift Edition",
      summary: "A personalised journal prepared as a gift, for a partner, friend, graduate or loved one.",
      includes: ["Personalised journal", "Gift wrapping", "Handwritten-style dedication page"],
      status: "concept",
      pricePoints: { GHS: [350, 450, 550, 700], USD: [40, 50, 60, 75] },
      confirmedPrice: { GHS: null, USD: null },
    },
  ],

  survey: [
    { id: "used_before", type: "single", prompt: "Have you ever used a planner, journal or diary?", options: ["Yes, regularly", "Yes, now and then", "I tried but stopped", "Never"], required: true },
    { id: "frequency", type: "single", prompt: "How often do (or did) you use one?", options: ["Daily", "A few times a week", "Weekly", "Monthly", "Rarely"] },
    { id: "use_for", type: "multi", prompt: "What do you use it for?", help: "Choose all that apply.", options: ["Goal setting", "Daily planning", "Gratitude", "Prayer & spiritual notes", "Money & budgeting", "Memories", "Colouring & creativity", "Work or study"], allowOther: true },
    { id: "features", type: "multi", prompt: "Which Color Me features interest you most?", help: "Choose up to as many as you like.", options: ["Illustrated monthly pages", "My photos as colouring sketches", "Monthly goals across life areas", "Savings calendar", "Year-end % review", "Gratitude corner", "Letter to myself", "Memories pages"], required: true },
    { id: "format", type: "single", prompt: "Would you prefer a printed journal, a digital journal or both?", options: ["Printed", "Digital", "Both"], required: true },
    { id: "portrait", type: "single", prompt: "Would you like your own photographs turned into colouring sketches?", options: ["Yes, that's what excites me", "Maybe, depends on the price", "No, not for me"] },
    { id: "monthly_trackers", type: "single", prompt: "Would you use monthly goal trackers?", options: ["Yes", "Maybe", "No"] },
    { id: "annual_review", type: "scale", prompt: "How useful would a percentage-based year-end review be for you?", scaleLabels: ["Not useful", "Extremely useful"] },
    { id: "dated", type: "single", prompt: "Dated (2027) or undated journal?", options: ["Dated 2027", "Undated, I start anytime", "No preference"] },
    { id: "price_test", type: "price-test", edition: "personalised-printed", prompt: "Imagine the Personalised Portrait Journal is ready today. Would you buy it at this price?", options: ["Definitely", "Probably", "Not sure", "Probably not", "Definitely not"] },
    { id: "price_range", type: "price-range", prompt: "Realistically, how much would you pay for a personalised printed journal like this?", ranges: { GHS: ["Under GH₵150", "GH₵150–250", "GH₵250–400", "GH₵400–600", "Over GH₵600"], USD: ["Under $20", "$20–35", "$35–50", "$50–75", "Over $75"] } },
    { id: "buyer", type: "single", prompt: "Would you buy it for yourself or as a gift?", options: ["For myself", "As a gift", "Both"] },
    { id: "objections", type: "multi", prompt: "What would stop you from buying it?", help: "Be honest, this helps most.", options: ["Price", "Delivery time or cost", "Not sure I'd keep using it", "Sharing my photos", "I prefer phone apps", "Too much writing", "Nothing, I'd buy it"], allowOther: true },
    { id: "extra_features", type: "text", prompt: "What additional features would you like?" },
    { id: "dream_journal", type: "text", prompt: "If you could design your perfect personal journal, what would it include?" },
  ],

  faq: [
    { q: "Can I order a journal now?", a: "Very soon. We're finishing the ordering system and testing it carefully first. Join early access and we'll tell you the moment it opens. When it does, you'll choose an individual or couple journal, upload your photos, tell us your story and preview every page. We review every order and confirm the price with you before you pay." },
    { q: "How do my photos become colouring sketches?", a: "You'll see a sketch preview of every photo while you create your order. After we accept it, our designers turn your photos into clean black-and-white portraits for colouring and place them on your cover and monthly pages." },
    { q: "Do I get a PDF or digital copy?", a: "No. Color Me is a printed journal. The preview on the website shows you how your design will look, and once you're happy and we accept your order, we print your journal and deliver it to you (or you pick it up). We don't send downloadable files." },
    { q: "What happens to my photos?", a: "They're stored privately and used only to make your journal. Only our team can see them, and we delete them after your order is complete, as described in our Photo & Data Policy." },
    { q: "How many photos can I upload?", a: "Up to 12 photos of one person for an individual journal, or up to 6 photos of the two of you for a couple journal. Fewer photos is fine: the months share them." },
    { q: "Do you deliver outside Ghana?", a: "We're based in Ghana and are exploring international delivery. Tell us your country when you join early access so we can plan for it." },
    { q: "Is the journal dated or undated?", a: "Your choice. Pick a year and a starting month, or choose undated so you can start any time." },
    { q: "How much does it cost?", a: "Printing starts from GH₵35 per journal without colour pencils (GH₵30 during our launch promo). See the Pricing page for every option. Delivery is confirmed with you separately." },
  ],

  experiments: [
    {
      id: "hero_visual",
      description: "Does showing a personalised portrait (vs. a monthly planning page) in the hero increase early-access sign-ups? Only the hero image changes.",
      active: true,
      variants: [
        { id: "A", label: "Monthly planning page" },
        { id: "B", label: "Personalised portrait cover" },
      ],
    },
    {
      id: "hero_headline",
      description: "Headline test. Keep inactive while hero_visual is running so only one variable changes at a time.",
      active: false,
      variants: [
        { id: "A", label: "Your Life Deserves More Than Ordinary Pages." },
        { id: "B", label: "Plan It. Live It. Colour It. Remember It." },
      ],
    },
  ],
};

export const CONTENT_KEYS = Object.keys(DEFAULT_CONTENT) as (keyof ContentMap)[];
