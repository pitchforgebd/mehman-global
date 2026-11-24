import { settingsSchema, type PublicSettings } from "@/content/contract";

/**
 * Site settings — docs/03 section 4.
 *
 * The identity is real: Mehman Global Services, Government of Bangladesh
 * recruiting licence RL-2337 (D-025). Everything else here — the phone number,
 * the addresses, the office list — is a **placeholder the client must confirm**,
 * and the QA checklist in docs/16 checks that none survive to launch.
 *
 * Offices live in settings rather than in a section, because the `offices`
 * section and the footer both read the same list; duplicating them is how a
 * phone number ends up changed in one place and not the other.
 */
const raw = {
  siteName: "Mehman Global Services",
  legalName: "Mehman Global Services Ltd.",
  licenceNumber: "RL-2337",
  associations: ["BAIRA"],
  tagline: "Recruitment, trade testing and deployment from Dhaka",

  contact: {
    phone: "+880 1700 000000",
    whatsapp: "+880 1700 000000",
    email: "info@mehmanglobal.com",
    hours: "Sun to Thu, 9:00 to 18:00",
  },

  offices: [
    {
      id: "dhaka",
      city: "Dhaka",
      country: "Bangladesh",
      countryCode: "BD",
      address: "House 42, Road 11, Banani, Dhaka 1213, Bangladesh",
      phones: ["+880 1700 000000", "+880 2 0000 0000"],
      email: "info@mehmanglobal.com",
      mapQuery: "Banani, Dhaka, Bangladesh",
      isHeadOffice: true,
    },
    {
      id: "riyadh",
      city: "Riyadh",
      country: "Saudi Arabia",
      countryCode: "SA",
      address: "Office address to be confirmed, Riyadh, Saudi Arabia",
      phones: ["+966 50 000 0000"],
      mapQuery: "Riyadh, Saudi Arabia",
      isHeadOffice: false,
    },
    {
      id: "dammam",
      city: "Dammam",
      country: "Saudi Arabia",
      countryCode: "SA",
      address: "Office address to be confirmed, Dammam, Saudi Arabia",
      phones: ["+966 50 000 0000"],
      mapQuery: "Dammam, Saudi Arabia",
      isHeadOffice: false,
    },
    {
      id: "jeddah",
      city: "Jeddah",
      country: "Saudi Arabia",
      countryCode: "SA",
      address: "Office address to be confirmed, Jeddah, Saudi Arabia",
      phones: ["+966 50 000 0000"],
      mapQuery: "Jeddah, Saudi Arabia",
      isHeadOffice: false,
    },
    {
      id: "dubai",
      city: "Dubai",
      country: "United Arab Emirates",
      countryCode: "AE",
      address: "Office address to be confirmed, Dubai, United Arab Emirates",
      phones: ["+971 50 000 0000"],
      mapQuery: "Dubai, United Arab Emirates",
      isHeadOffice: false,
    },
    {
      id: "doha",
      city: "Doha",
      country: "Qatar",
      countryCode: "QA",
      address: "Office address to be confirmed, Doha, Qatar",
      phones: ["+974 0000 0000"],
      mapQuery: "Doha, Qatar",
      isHeadOffice: false,
    },
  ],

  social: [],

  seo: {
    titleTemplate: "%s | Mehman Global Services",
    defaultDescription:
      "Mehman Global Services recruits, trade-tests and documents workers in Dhaka and mobilises them to employers across the Gulf and Malaysia. Government licence RL-2337.",
  },
} satisfies Parameters<typeof settingsSchema.parse>[0];

export const settings: PublicSettings = settingsSchema.parse(raw);

/** The head office, which the map and the footer both single out. */
export const headOffice =
  settings.offices.find((office) => office.isHeadOffice) ?? settings.offices[0]!;
