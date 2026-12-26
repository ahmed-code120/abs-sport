import { cookies } from "next/headers";
import { getRequestConfig } from "next-intl/server";

import arabicMessages from "../../messages/ar.json";
import frenchMessages from "../../messages/fr.json";

export default getRequestConfig(async () => {
  const savedLocale = (await cookies()).get("NEXT_LOCALE")?.value;
  const locale = savedLocale === "ar" ? "ar" : "fr";

  return {
    locale,
    messages: locale === "ar" ? arabicMessages : frenchMessages,
  };
});
