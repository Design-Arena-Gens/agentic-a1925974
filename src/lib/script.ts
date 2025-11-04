import { CallRequest, ScriptStep } from "./validation";

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
});

const timeFormatter = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
});

export const summarizeCallDetails = (payload: CallRequest) => {
  const targetDate = new Date(`${payload.bookingDate}T${payload.bookingTime}`);

  const dateText = Number.isNaN(targetDate.getTime())
    ? `${payload.bookingDate} at ${payload.bookingTime}`
    : `${dateFormatter.format(targetDate)} at ${timeFormatter.format(
        targetDate,
      )}`;

  return {
    dateText,
    summary: `${payload.partySize} guests for ${
      payload.clientName
    } on ${dateText}${
      payload.occasion ? ` for ${payload.occasion}` : ""
    }. Special requests: ${
      payload.specialRequests?.trim() || "none noted"
    }. Seating: ${payload.seatingPreference?.trim() || "no preference"}.`,
  };
};

export const buildScript = (payload: CallRequest): ScriptStep[] => {
  const { dateText } = summarizeCallDetails(payload);
  const contactName =
    payload.restaurantContact?.trim() ||
    `${payload.restaurantName} team`.trim();

  return [
    {
      title: "Introduction",
      body: `Hello ${contactName}, this is ${payload.agentName} calling on behalf of ${payload.clientName}.`,
    },
    {
      title: "Booking Request",
      body: `We would like to reserve a table for ${payload.partySize} guests on ${dateText}.`,
    },
    {
      title: "Occasion & Requests",
      body: [
        payload.occasion
          ? `It's for ${payload.occasion.toLowerCase()}.`
          : null,
        payload.specialRequests?.trim()
          ? `Could you accommodate: ${payload.specialRequests}.`
          : null,
        payload.seatingPreference?.trim()
          ? `Preferred seating: ${payload.seatingPreference}.`
          : null,
      ]
        .filter(Boolean)
        .join(" ")
        .trim() || "No additional requests were specified.",
    },
    {
      title: "Follow-up",
      body: `Please ${
        payload.followUpChannel === "sms"
          ? "text"
          : payload.followUpChannel === "email"
            ? "email"
            : "call"
      } ${payload.clientName} at ${payload.clientPhone}${
        payload.clientEmail && payload.followUpChannel === "email"
          ? ` or ${payload.clientEmail}`
          : ""
      } to confirm.`,
    },
    {
      title: "Closing",
      body: `Thank you for your help! If you need anything else, feel free to reach out to ${payload.agentName}.`,
    },
  ];
};
