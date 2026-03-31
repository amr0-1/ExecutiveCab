// ═══════════════════════════════════════════════════════════════════════════
//  validationSchemas.js — Centralized Zod Schema Matrix
//
//  Every user & admin input in the system is governed by a schema here.
//  Strict formatting · Sanitization (trim) · Coercion (string → number)
// ═══════════════════════════════════════════════════════════════════════════
import { z } from 'zod';

// ─── Shared field primitives ──────────────────────────────────────────────

const trimmed = z.string().trim();

const emailField = trimmed
  .min(1, 'Email is required')
  .email('Invalid email format');

const passwordField = trimmed
  .min(8, 'Minimum 8 characters')
  .regex(/[A-Z]/, 'Requires at least one uppercase letter')
  .regex(/[0-9]/, 'Requires at least one digit')
  .regex(/[^A-Za-z0-9]/, 'Requires at least one special character');

const nameField = trimmed
  .min(2, 'Name must be at least 2 characters')
  .max(60, 'Name must not exceed 60 characters')
  .regex(/^[A-Za-z\s'-]+$/, 'Name may only contain letters, spaces, hyphens, or apostrophes');

const phoneField = trimmed
  .min(1, 'Phone number is required')
  .regex(
    /^\+?[0-9\s\-()]{7,18}$/,
    'Invalid phone number format',
  );

// Indian license plate: XX 00 XX 0000 (state code, district, series, number)
const licensePlateField = trimmed
  .min(1, 'License plate is required')
  .regex(
    /^[A-Z]{2}\s?\d{1,2}\s?[A-Z]{1,3}\s?\d{1,4}$/i,
    'Invalid plate format — expected: GJ 03 AB 1234',
  );

// Allowed file formats: images (JPG, PNG) and PDFs only
export const ALLOWED_FILE_EXTENSIONS = ['.pdf', '.jpg', '.jpeg', '.png'];
export const ALLOWED_FILE_TYPES = 'image/jpeg,image/png,application/pdf';
const FILE_FORMAT_ERROR = 'Only images (JPG, PNG) and PDF files are allowed';

const documentField = (fieldName) =>
  trimmed
    .min(1, `${fieldName} is required`)
    .refine(
      (filename) => {
        const ext = filename.toLowerCase().slice(filename.lastIndexOf('.'));
        return ALLOWED_FILE_EXTENSIONS.includes(ext);
      },
      FILE_FORMAT_ERROR,
    );

// ─── Auth Schemas ─────────────────────────────────────────────────────────

export const loginSchema = z.object({
  email:    emailField,
  password: trimmed.min(1, 'Password is required'),
});

export const forgotPasswordSchema = z.object({
  email: emailField,
});

export const registerSchema = z
  .object({
    name:     nameField,
    email:    emailField,
    password: passwordField,
    confirm:  trimmed.min(1, 'Please confirm your password'),
  })
  .refine((d) => d.password === d.confirm, {
    message: 'Passwords do not match',
    path: ['confirm'],
  });

export const resetPasswordSchema = z
  .object({
    password: passwordField,
    confirm:  trimmed.min(1, 'Please confirm your password'),
  })
  .refine((d) => d.password === d.confirm, {
    message: 'Passwords do not match',
    path:    ['confirm'],
  });

// ─── User Profile Schemas ─────────────────────────────────────────────────

export const editProfileSchema = z.object({
  name:  nameField,
  email: emailField,
  phone: phoneField,
});

// ─── Ride Booking / Command Center ────────────────────────────────────────

export const rideBookingSchema = z.object({
  pickup:  trimmed.min(1, 'Pickup location is required'),
  dropoff: trimmed.min(1, 'Destination is required'),
});

// ─── Driver Onboarding Schemas ────────────────────────────────────────────

export const vehicleInfoSchema = z.object({
  vehicleModel: trimmed
    .min(2, 'Vehicle model is required')
    .max(60, 'Model name too long'),
  vehicleType: trimmed
    .min(2, 'Vehicle type is required')
    .max(30, 'Type name too long'),
  plate: licensePlateField,
});

export const documentUploadSchema = z.object({
  license:      documentField('Driving license'),
  registration: documentField('Vehicle registration'),
  insurance:    documentField('Insurance certificate'),
});

// Step 0 of Driver Onboarding — personal details
export const driverPersonalInfoSchema = z.object({
  name:  nameField,
  email: emailField,
});

// ─── Admin — Surge Control Center ─────────────────────────────────────────

export const surgeControlSchema = z.object({
  baseFare: z.coerce
    .number()
    .min(50, 'Minimum base fare is ₹50')
    .max(500, 'Maximum base fare is ₹500'),
  perKm: z.coerce
    .number()
    .min(8, 'Minimum per-km rate is ₹8')
    .max(80, 'Maximum per-km rate is ₹80'),
  surgeMultiplier: z.coerce
    .number()
    .min(1.0, 'Minimum surge is 1.0×')
    .max(5.0, 'Surge must not exceed 5.0×'),
  peakHours:      z.boolean(),
  dynamicPricing: z.boolean(),
});

// ─── Admin — Broadcast Console ────────────────────────────────────────────

export const broadcastSchema = z.object({
  target:  z.enum(['all-drivers', 'surge-zone', 'clients'], {
    required_error: 'Select a target audience',
  }),
  message: trimmed
    .min(1, 'Message body cannot be empty')
    .max(500, 'Message must not exceed 500 characters'),
});

// ─── Payment / Credit Card (future-proof) ──────────────────────────────────

function luhnCheck(num) {
  let sum = 0;
  let alt = false;
  for (let i = num.length - 1; i >= 0; i--) {
    let n = parseInt(num[i], 10);
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}

export const creditCardSchema = z.object({
  cardNumber: trimmed
    .min(1, 'Card number is required')
    .regex(/^\d{13,19}$/, 'Card number must be 13–19 digits')
    .refine(luhnCheck, 'Invalid card number (Luhn check failed)'),
  expiryMonth: z.coerce
    .number()
    .min(1, 'Invalid month')
    .max(12, 'Invalid month'),
  expiryYear: z.coerce
    .number()
    .min(2026, 'Card is expired')
    .max(2040, 'Invalid year'),
  cvv: trimmed
    .regex(/^\d{3,4}$/, 'CVV must be 3 or 4 digits'),
  holderName: nameField,
});
