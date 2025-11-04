import { NextResponse } from "next/server";
import { callStore } from "@/lib/call-store";

const xmlResponse = (message: string) => {
  return new NextResponse(
    `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="Polly.Joanna" language="en-US">${message}</Say>
</Response>`,
    {
      headers: {
        "Content-Type": "text/xml",
      },
    },
  );
};

export async function POST(request: Request) {
  const formData = await request.formData();
  const sid = formData.get("CallSid")?.toString();

  if (!sid) {
    return xmlResponse(
      "Thank you. We were unable to capture the call information.",
    );
  }

  const digits = formData.get("Digits")?.toString();
  const speech = formData.get("SpeechResult")?.toString();
  const confidence = formData.get("Confidence")?.toString();

  callStore.recordGather(sid, {
    digits: digits || undefined,
    speechResult: speech || undefined,
    confidence: confidence || undefined,
  });

  if (digits === "1" || /yes|confirm/i.test(speech ?? "")) {
    return xmlResponse(
      "Great, thank you for confirming. The guest will be notified right away.",
    );
  }
  if (digits === "2" || /call back|different/i.test(speech ?? "")) {
    return xmlResponse(
      "Thanks for letting us know. A human agent will follow up with the guest for alternate options.",
    );
  }
  if (digits === "3" || /cannot|no availability/i.test(speech ?? "")) {
    return xmlResponse(
      "Understood. We appreciate your time and will let the guest know.",
    );
  }

  return xmlResponse(
    "Thank you. Your response has been recorded and our team will follow up if needed.",
  );
}
