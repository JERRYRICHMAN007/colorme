"use client";

import { resetConsent } from "@/lib/track";

/** Footer link that shows the cookie banner again, so visitors can change their choice. */
export default function CookieSettingsLink() {
  return (
    <button type="button" className="link-btn" onClick={resetConsent}>
      Cookie settings
    </button>
  );
}
