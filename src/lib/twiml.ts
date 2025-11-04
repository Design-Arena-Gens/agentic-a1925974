import twilio from "twilio";
import { CallRequest, VoiceStyle } from "./validation";
import { summarizeCallDetails } from "./script";

const { VoiceResponse } = twilio.twiml;

const voiceMap: Record<VoiceStyle, { name: string; rate: string }> = {
  warm_concierge: { name: "Polly.Joanna", rate: "+0%" },
  energetic_host: { name: "Polly.Kevin", rate: "+5%" },
  calm_professional: { name: "Polly.Matthew", rate: "-4%" },
  friendly_peer: { name: "Polly.Ivy", rate: "+2%" },
};

export const buildBookingTwiml = (
  payload: CallRequest,
  gatherActionUrl?: string,
) => {
  const response = new VoiceResponse();
  const voiceConfig = voiceMap[payload.voiceStyle];
  const say = (text: string) =>
    response.say(
      {
        voice: voiceConfig.name as any,
        language: "en-US",
      },
      text,
    );

  const contactName =
    payload.restaurantContact?.trim() ||
    `${payload.restaurantName} team`.trim();
  const { dateText } = summarizeCallDetails(payload);

  response.pause({ length: 1 });
  say(
    `Hello ${contactName}, this is ${payload.agentName} calling on behalf of ${payload.clientName}.`,
  );
  response.pause({ length: 0.4 });
  say(
    `I'm calling to book a table for ${
      payload.partySize
    } guests on ${dateText}.`,
  );

  if (payload.occasion) {
    response.pause({ length: 0.4 });
    say(`It's for ${payload.occasion}.`);
  }
  if (payload.specialRequests?.trim()) {
    response.pause({ length: 0.4 });
    say(
      `The party has a special request: ${payload.specialRequests.trim()}.`,
    );
  }
  if (payload.seatingPreference?.trim()) {
    response.pause({ length: 0.4 });
    say(
      `If possible, they prefer seating described as: ${payload.seatingPreference.trim()}.`,
    );
  }

  say(
    `Could you please confirm if you can accommodate this reservation? If so, please ${
      payload.followUpChannel === "sms"
        ? "text"
        : payload.followUpChannel === "email"
          ? "email"
          : "call"
    } ${payload.clientName} at ${payload.clientPhone}${
      payload.clientEmail && payload.followUpChannel === "email"
        ? ` at ${payload.clientEmail}`
        : ""
    }.`,
  );

  if (gatherActionUrl) {
    const gather = response.gather({
      input: ["speech", "dtmf"],
      numDigits: 1,
      timeout: 5,
      action: gatherActionUrl,
      method: "POST",
      speechTimeout: "auto",
    });
    gather.say(
      {
        voice: voiceConfig.name as any,
        language: "en-US",
      },
      "Press 1 or say yes if you can confirm the reservation. Press 2 or say call back if you need to suggest a different time. Press 3 if you cannot accommodate.",
    );
    response.pause({ length: 1 });
    say(
      "If I don't hear from you, please call or text the guest directly at the number provided. Thank you so much and have a wonderful day.",
    );
  } else {
    response.pause({ length: 1 });
    say(
      "Please return this call or text the guest to confirm. Thank you and have a wonderful day.",
    );
  }

  response.hangup();
  return response.toString();
};
