// Phone numbers: learners write them their own way (+250 788 123 456, 0788123456 ...).
// Keep +, digits and spaces; a number needs at least 9 digits.
export const cleanPhone = (text) => (text ?? '').replace(/[^\d+ ]/g, '').replace(/\s+/g, ' ').trim().slice(0, 30)
export const isPhone = (text) => (cleanPhone(text).match(/\d/g) ?? []).length >= 9
export const PHONE_ERROR = 'Write your phone number, for example +250 788 123 456.'
