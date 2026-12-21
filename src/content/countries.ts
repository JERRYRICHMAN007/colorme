export const COUNTRIES = [
  "Ghana", "Nigeria", "Côte d'Ivoire", "Togo", "Kenya", "South Africa", "Uganda", "Tanzania", "Rwanda", "Cameroon", "Senegal", "Zambia", "Zimbabwe", "Botswana", "Egypt",
  "United Kingdom", "Ireland", "United States", "Canada", "Germany", "Netherlands", "France", "Italy", "Spain", "Belgium", "Sweden", "Norway", "Switzerland",
  "United Arab Emirates", "Saudi Arabia", "Qatar", "India", "China", "Japan", "Australia", "New Zealand", "Jamaica", "Trinidad and Tobago", "Brazil",
  "Other",
];

export const currencyFor = (country: string | null | undefined): "GHS" | "USD" => (country === "Ghana" ? "GHS" : "USD");

export const money = (n: number, cur: "GHS" | "USD") => (cur === "GHS" ? `GH₵${n.toLocaleString("en-GH")}` : `$${n.toLocaleString("en-US")}`);
