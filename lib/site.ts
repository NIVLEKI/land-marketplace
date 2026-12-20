// Change your contact details here, in one place.
// Used by the contact page and the WhatsApp buttons.
// These are PLACEHOLDERS until the real numbers are chosen.
export const CONTACT = {
  whatsappNumber: "254717328354", // international format, digits only, no plus sign
  phoneDisplay: "0717328354",
  phoneLink: "+254717328354",
  email: "landlink@gmail.com",
  workArea: "Kenya, Nyeri and Embu, Laikipia County",
};

export function whatsappLink(message: string) {
  return `https://wa.me/${CONTACT.whatsappNumber}?text=${encodeURIComponent(message)}`;
}