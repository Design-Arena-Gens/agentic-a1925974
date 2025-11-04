import { z } from "zod";

const phoneRegex =
  /^(\+?\d{1,2}\s?)?(\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?\d{4,}$/;

export const voiceStyles = [
  "warm_concierge",
  "energetic_host",
  "calm_professional",
  "friendly_peer",
] as const;

export type VoiceStyle = (typeof voiceStyles)[number];

export const callRequestSchema = z.object({
  agentName: z.string().min(2, "Agent name must be at least 2 characters."),
  clientName: z.string().min(2, "Client name must be at least 2 characters."),
  clientPhone: z
    .string()
    .min(7, "Client phone is required.")
    .regex(phoneRegex, "Enter a valid phone number."),
  clientEmail: z
    .string()
    .email("Enter a valid email address.")
    .optional()
    .or(z.literal("")),
  restaurantName: z
    .string()
    .min(2, "Restaurant name must be at least 2 characters."),
  restaurantPhone: z
    .string()
    .min(7, "Restaurant phone is required.")
    .regex(phoneRegex, "Enter a valid phone number."),
  restaurantContact: z.string().optional(),
  bookingDate: z.string().min(4, "Select a booking date."),
  bookingTime: z.string().min(4, "Select a booking time."),
  partySize: z.coerce
    .number()
    .min(1, "Party size must be at least 1.")
    .max(20, "Party size cannot exceed 20."),
  occasion: z.string().optional(),
  specialRequests: z.string().optional(),
  seatingPreference: z.string().optional(),
  followUpChannel: z.enum(["sms", "call", "email"]).default("sms"),
  followUpDeadline: z.string().optional(),
  fallbackNotes: z.string().optional(),
  timezone: z.string().default("America/New_York"),
  dryRun: z.boolean().optional(),
  voiceStyle: z.enum(voiceStyles).default("warm_concierge"),
});

export type CallRequest = z.infer<typeof callRequestSchema>;

export interface ScriptStep {
  title: string;
  body: string;
}
