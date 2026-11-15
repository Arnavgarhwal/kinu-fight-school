/**
 * Single source of truth for Keeayo Academy business details.
 * Values wrapped in [BRACKETS] are placeholders still waiting on the owner.
 */
export const PLACEHOLDER_PATTERN = /^\[.*\]$/;
export const isPlaceholder = (value: string) => PLACEHOLDER_PATTERN.test(value.trim());

export const business = {
  name: "Keeayo Academy",
  owner: "Kashyap Bhanushali",
  ownerTitle: "Owner",
  tagline: "Train with purpose. Grow together.",
  address: {
    street: "Balkum Pada No 2",
    locality: "Thane",
    region: "Maharashtra",
    country: "India",
    countryCode: "IN",
    pincode: "[PINCODE]",
  },
  email: "[EMAIL]",
  phone: "[NUMBER]",
  /** WhatsApp number in international format, digits only (e.g. 9198xxxxxxx). Empty = scroll to the form instead. */
  whatsappNumber: "",
  whatsappMessage: "Hi Keeayo Academy, I would like to know more about a free trial class.",
  /** Only real links are shown. Leave empty to hide. */
  social: {
    instagram: "",
    youtube: "",
    facebook: "",
  },
  legal: {
    governingLaw: "India",
    jurisdiction: "courts at Thane, Maharashtra",
    policyVersion: "1.0",
    lastUpdated: "[DATE]",
  },
} as const;

export const fullAddress = `${business.name}, ${business.address.street}, ${business.address.locality}, ${business.address.region}, ${business.address.country} - ${business.address.pincode}`;

export function mapsSearchUrl(query: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function whatsappLink(number: string, message: string = business.whatsappMessage) {
  const digits = number.replace(/\D/g, "");
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
