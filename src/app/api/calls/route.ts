import { NextRequest, NextResponse } from "next/server";
import twilio from "twilio";
import {
  CallRequest,
  callRequestSchema,
  voiceStyles,
} from "@/lib/validation";
import { buildBookingTwiml } from "@/lib/twiml";
import { callStore } from "@/lib/call-store";

const statusCallbackEvents = [
  "queued",
  "initiated",
  "ringing",
  "answered",
  "completed",
  "busy",
  "failed",
  "no-answer",
  "canceled",
];

const resolveBaseUrl = (request: NextRequest) => {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL;
  }

  const forwardedProto =
    request.headers.get("x-forwarded-proto") ??
    (request.nextUrl.hostname === "localhost" ? "http" : "https");
  const forwardedHost =
    request.headers.get("x-forwarded-host") ??
    request.headers.get("host") ??
    request.nextUrl.host ??
    "localhost:3000";

  return `${forwardedProto}://${forwardedHost}`;
};

export async function GET() {
  const records = callStore.list();
  return NextResponse.json({ calls: records });
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);

  const parsed = callRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { errors: parsed.error.flatten() },
      { status: 422 },
    );
  }

  const payload = parsed.data as CallRequest;
  const baseUrl = resolveBaseUrl(request);
  const gatherActionUrl = `${baseUrl}/api/calls/gather`;

  const twiml = buildBookingTwiml(payload, gatherActionUrl);

  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const callerId = process.env.TWILIO_CALLER_ID;

  const hasTwilioCredentials = Boolean(accountSid && authToken && callerId);
  const dryRun = payload.dryRun ?? !hasTwilioCredentials;

  let sid = `SIM-${crypto.randomUUID()}`;
  let providerResponse:
    | { sid: string; status: string | null | undefined; to?: string | null; from?: string | null }
    | null = null;

  if (!dryRun) {
    try {
      const client = twilio(accountSid!, authToken!);
      const call = await client.calls.create({
        twiml,
        to: payload.restaurantPhone,
        from: callerId!,
        method: "POST",
        statusCallback: `${baseUrl}/api/calls/status`,
        statusCallbackMethod: "POST",
        statusCallbackEvent: statusCallbackEvents,
      });
      sid = call.sid;
      providerResponse = {
        sid: call.sid,
        status: call.status,
        to: call.to,
        from: call.from,
      };
    } catch (error) {
      return NextResponse.json(
        {
          error:
            error instanceof Error
              ? error.message
              : "Unable to create voice call.",
        },
        { status: 500 },
      );
    }
  }

  const record = callStore.createRecord({
    sid,
    payload,
    isDryRun: dryRun,
  });

  return NextResponse.json({
    sid,
    dryRun,
    voiceStyle:
      payload.voiceStyle && voiceStyles.includes(payload.voiceStyle)
        ? payload.voiceStyle
        : undefined,
    call: providerResponse,
    record,
  });
}
