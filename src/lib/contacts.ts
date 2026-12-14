import type { Settings } from "@/lib/types";

const DEFAULT_EMAIL = "info@misericordiadigello.it";
const ADDRESS_SEPARATOR = /\s*[—–-]\s*/;

export interface FooterContacts {
  addressLines: string[];
  phone?: string;
  email: string;
  taxCode?: string;
}

// Values come from the CMS only: a missing phone, address or tax code is
// hidden, never replaced with a made-up one.
export function footerContacts(
  settings: Partial<Settings> | null,
): FooterContacts {
  return {
    addressLines: settings?.address
      ? settings.address.split(ADDRESS_SEPARATOR).map((line) => line.trim())
      : [],
    phone: settings?.phone || undefined,
    email: settings?.email || DEFAULT_EMAIL,
    taxCode: settings?.codiceFiscale || undefined,
  };
}
