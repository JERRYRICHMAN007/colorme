/** Journal designs offered in the "Create your journal" builder. */

export type Ornament = "hibiscus" | "hearts" | "stars" | "sun" | "leaves" | "waves" | "sparkle";
export type Frame = "rounded" | "rainbow" | "ornate" | "double" | "dashed" | "wave";

export type JournalTheme = {
  id: string;
  name: string;
  best: string;
  description: string;
  paper: string;
  ink: string;
  primary: string;
  secondary: string;
  accent: string;
  soft: string;
  titleFont: "display" | "script" | "body";
  frame: Frame;
  ornament: Ornament;
  /** Rainbow title text (Rainbow Pop) */
  rainbowTitle?: boolean;
  /** Colours used when previewing the pages "coloured in" */
  wash: string;
};

export const THEMES: JournalTheme[] = [
  {
    id: "bloom",
    name: "Hibiscus Bloom",
    best: "Bright, joyful and feminine",
    description: "Hibiscus flowers, leaves and pink accents, inspired by the Color Me logo.",
    paper: "#ffffff", ink: "#2b1736", primary: "#e8197d", secondary: "#3f9b37", accent: "#fbbf0a", soft: "#ffe3f0",
    titleFont: "script", frame: "rounded", ornament: "hibiscus",
    wash: "linear-gradient(150deg, #ff9cc8 0%, #ffd36b 45%, #a6e07a 100%)",
  },
  {
    id: "rainbow",
    name: "Rainbow Pop",
    best: "Kids, teens and fun gifts",
    description: "Every colour of the Color Me logo, with stars and playful rainbow frames.",
    paper: "#ffffff", ink: "#22122b", primary: "#8e2aa8", secondary: "#1e96e6", accent: "#fbbf0a", soft: "#f3ecff",
    titleFont: "display", frame: "rainbow", ornament: "stars", rainbowTitle: true,
    wash: "linear-gradient(135deg, #ff8fc1, #ffe066 30%, #b8ec6a 55%, #7cc8ff 80%, #c99cff)",
  },
  {
    id: "classic",
    name: "Classic Colouring",
    best: "Colour every detail yourself",
    description: "Black-and-white line art like our 2027 sample journal. Every page is ready for your pencils.",
    paper: "#ffffff", ink: "#111111", primary: "#111111", secondary: "#444444", accent: "#111111", soft: "#f4f4f4",
    titleFont: "display", frame: "ornate", ornament: "sparkle",
    wash: "linear-gradient(160deg, #f6b4c9 0%, #f9d98b 50%, #9fd3f0 100%)",
  },
  {
    id: "love",
    name: "Love Story",
    best: "Couples, anniversaries and weddings",
    description: "Hearts, roses and romantic script for two people writing their year together.",
    paper: "#fffafb", ink: "#3a0f1f", primary: "#d1124a", secondary: "#e8197d", accent: "#f7a8c4", soft: "#ffe4ec",
    titleFont: "script", frame: "double", ornament: "hearts",
    wash: "linear-gradient(150deg, #ff9fb8 0%, #ffc2d6 50%, #f8d7a8 100%)",
  },
  {
    id: "sunshine",
    name: "Sunshine Family",
    best: "Families, children and schools",
    description: "Sunny yellows and sky blues with friendly rounded type and suns.",
    paper: "#fffdf5", ink: "#2a2112", primary: "#f08a00", secondary: "#1e96e6", accent: "#fbbf0a", soft: "#fff3c4",
    titleFont: "body", frame: "dashed", ornament: "sun",
    wash: "linear-gradient(150deg, #ffe066 0%, #ffb35c 45%, #8fd0ff 100%)",
  },
  {
    id: "ocean",
    name: "Ocean Calm",
    best: "Calm, simple and for everyone",
    description: "Soft blues and greens, gentle waves and lots of writing space.",
    paper: "#fbfeff", ink: "#0e2a3a", primary: "#1e7fc2", secondary: "#18a99a", accent: "#7cc8ff", soft: "#e3f4ff",
    titleFont: "display", frame: "wave", ornament: "waves",
    wash: "linear-gradient(160deg, #9fdcff 0%, #8ee3d0 55%, #d6f3a6 100%)",
  },
  {
    id: "royal",
    name: "Royal Violet",
    best: "Premium keepsakes and faith journals",
    description: "Deep violet and gold with elegant sparkles, for a journal that feels like a treasure.",
    paper: "#fffdf7", ink: "#2b1736", primary: "#8e2aa8", secondary: "#c99a2e", accent: "#e7c46a", soft: "#f4eafa",
    titleFont: "display", frame: "double", ornament: "sparkle",
    wash: "linear-gradient(150deg, #d4a6ff 0%, #f3d27a 60%, #ffb8d9 100%)",
  },
];

export const themeById = (id: string) => THEMES.find((t) => t.id === id) || THEMES[0];

export const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export const MONTH_THEMES: { title: string; affirmations: [string, string] }[] = [
  { title: "New Beginnings", affirmations: ["I welcome this new year with an open heart.", "Every small step moves me forward."] },
  { title: "Love & Connection", affirmations: ["I give and receive love freely.", "I nurture the relationships that matter."] },
  { title: "Growth & Discipline", affirmations: ["I am disciplined, and I finish what I start.", "Every day I grow wiser and stronger."] },
  { title: "Renewal & Purpose", affirmations: ["I am becoming who I was created to be.", "My purpose guides my choices."] },
  { title: "Joy & Gratitude", affirmations: ["I find joy in ordinary days.", "Gratitude opens the door to more."] },
  { title: "Strength & Courage", affirmations: ["I am brave enough to begin.", "Challenges make me stronger."] },
  { title: "Rest & Reflection", affirmations: ["Rest is part of my progress.", "I am proud of how far I have come."] },
  { title: "Focus & Faith", affirmations: ["I focus on what I can control.", "I trust the process and keep going."] },
  { title: "Harvest & Progress", affirmations: ["I celebrate my progress, big and small.", "What I planted is growing."] },
  { title: "Confidence & Creativity", affirmations: ["I believe in my ideas.", "I express myself with confidence."] },
  { title: "Thankfulness & Giving", affirmations: ["I have more than enough to share.", "Generosity fills my heart."] },
  { title: "Celebration & Peace", affirmations: ["I end this year in peace.", "I am ready for everything ahead."] },
];

export const LIFE_AREAS = ["Spiritual", "Financial", "Career", "Health", "Relationships", "Personal growth"];
