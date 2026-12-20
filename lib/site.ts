// Change your contact details here, in one place.
// Used by the contact page and the WhatsApp buttons.
// These are PLACEHOLDERS until the real numbers are chosen.
export const CONTACT = {
  whatsappNumber: "254700000000", // international format, digits only, no plus sign
  phoneDisplay: "0700 000 000",
  phoneLink: "+254700000000",
  email: "hello@example.com",
  workArea: "Othaya, Chinga and Muirungi, Nyeri County",
};

export function whatsappLink(message: string) {
  return `https://wa.me/${CONTACT.whatsappNumber}?text=${encodeURIComponent(message)}`;
}