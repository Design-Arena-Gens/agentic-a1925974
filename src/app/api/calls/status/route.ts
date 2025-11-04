import { NextResponse } from "next/server";
import { callStore, CallStatus } from "@/lib/call-store";

const toCallStatus = (status?: string): CallStatus => {
  switch (status) {
    case "queued":
    case "initiated":
    case "ringing":
    case "in-progress":
    case "completed":
    case "busy":
    case "failed":
    case "no-answer":
    case "canceled":
      return status;
    default:
      return "unknown";
  }
};

export async function POST(request: Request) {
  const formData = await request.formData();
  const sid = formData.get("CallSid")?.toString();
  const status = formData.get("CallStatus")?.toString();

  if (!sid || !status) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const raw: Record<string, string> = {};
  formData.forEach((value, key) => {
    raw[key] = value.toString();
  });

  const mappedStatus = toCallStatus(status);
  callStore.recordStatus(sid, mappedStatus, undefined, raw);

  return NextResponse.json({ ok: true });
}
