import { run } from "@/lib/db";
import { fail, ok, publicForm } from "@/lib/api";
import { spammyText, str } from "@/lib/security";

export async function POST(req: Request) {
  const g = await publicForm(req, "feedback", 4);
  if (g instanceof Response) return g;
  const { body, info } = g;

  const love = str(body.love, 1500);
  const improve = str(body.improve, 1500);
  const addFeatures = str(body.addFeatures, 1500);
  const impression = str(body.impression, 60);
  const suggestions = str(body.suggestions, 1500);
  const likelihood = Number.isInteger(body.likelihood) ? Math.max(0, Math.min(10, Number(body.likelihood))) : null;

  if (!love && !improve && !addFeatures && !suggestions && !impression) return fail("Please share at least one thought.");

  // Public submissions are always "concept" feedback. "verified" reviews are only created by
  // the founder from the dashboard once a real order can be matched.
  const status = spammyText(love, improve, addFeatures, suggestions) ? "spam" : "pending";

  await run(
    `INSERT INTO feedback(kind, display_name, country, love, improve, add_features, impression, likelihood, suggestions, public_consent, status)
     VALUES('concept',?,?,?,?,?,?,?,?,?,?)`,
    str(body.displayName, 40),
    str(body.country, 60) || info.country,
    love,
    improve,
    addFeatures,
    impression,
    likelihood,
    suggestions,
    body.publicConsent === true ? 1 : 0,
    status,
  );
  return ok();
}
