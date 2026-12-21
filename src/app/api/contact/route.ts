import { run } from "@/lib/db";
import { fail, ok, publicForm } from "@/lib/api";
import { email as cleanEmail, spammyText, str } from "@/lib/security";

export async function POST(req: Request) {
  const g = await publicForm(req, "contact", 4);
  if (g instanceof Response) return g;
  const { body } = g;
  const email = cleanEmail(body.email);
  const message = str(body.message, 4000);
  if (!email) return fail("Please enter a valid email address so we can reply.");
  if (!message || message.length < 5) return fail("Please write a message.");
  await run(
    "INSERT INTO contact_messages(name, email, topic, message, status) VALUES(?,?,?,?,?)",
    str(body.name, 80),
    email,
    str(body.topic, 60),
    message,
    spammyText(message) ? "spam" : "new",
  );
  return ok();
}
