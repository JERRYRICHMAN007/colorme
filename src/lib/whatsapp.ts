import "server-only";

/**
 * Free WhatsApp alerts to the team through CallMeBot (callmebot.com), meant for messages to yourself.
 * Each person activates it once from their own WhatsApp and gets a personal key.
 * Env: WHATSAPP_ALERTS = "233XXXXXXXXX=key;233YYYYYYYYY=key"  (number in international form, no +).
 * Messages hold only the order reference, type, price and admin link: no customer details,
 * because they pass through CallMeBot's servers.
 */
function recipients(): { phone: string; key: string }[] {
  return (process.env.WHATSAPP_ALERTS || "")
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      const i = s.indexOf("=");
      return { phone: s.slice(0, i).replace(/\D/g, ""), key: s.slice(i + 1).trim() };
    })
    .filter((r) => r.phone && r.key);
}

/** Sends to everyone set up; returns a short status such as "2/2 sent". */
export async function whatsappTeam(text: string): Promise<string> {
  const list = recipients();
  if (!list.length) return "not set up";
  const results = await Promise.all(
    list.map(async (r) => {
      try {
        const url = `https://api.callmebot.com/whatsapp.php?phone=${r.phone}&text=${encodeURIComponent(text)}&apikey=${encodeURIComponent(r.key)}`;
        const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
        const body = await res.text();
        const sent = res.ok && !/error|not\s+valid|invalid/i.test(body.slice(0, 400));
        if (!sent) console.error("WhatsApp alert failed", r.phone.slice(-4), res.status, body.slice(0, 200));
        return sent;
      } catch (e) {
        console.error("WhatsApp alert failed", r.phone.slice(-4), e);
        return false;
      }
    }),
  );
  return `${results.filter(Boolean).length}/${list.length} sent`;
}
