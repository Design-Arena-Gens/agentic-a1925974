"use client";

import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import useSWR from "swr";
import { Bot, PhoneCall, Sparkles, Loader2, CheckCircle } from "lucide-react";
import type { CallRecord } from "@/lib/call-store";
import type { z } from "zod";
import { CallRequest, callRequestSchema } from "@/lib/validation";
import { buildScript } from "@/lib/script";

type FormValues = z.input<typeof callRequestSchema>;

const fetcher = (url: string) =>
  fetch(url, { cache: "no-store" }).then((res) => res.json());

const statusStyles: Record<string, string> = {
  queued: "bg-slate-500/10 text-slate-200 ring-1 ring-slate-500/30",
  initiated: "bg-blue-500/10 text-blue-200 ring-1 ring-blue-500/30",
  ringing: "bg-amber-500/10 text-amber-200 ring-1 ring-amber-500/30",
  "in-progress": "bg-sky-500/10 text-sky-200 ring-1 ring-sky-500/30",
  completed: "bg-emerald-500/15 text-emerald-100 ring-1 ring-emerald-500/40",
  busy: "bg-rose-500/15 text-rose-100 ring-1 ring-rose-500/40",
  failed: "bg-rose-500/15 text-rose-100 ring-1 ring-rose-500/40",
  "no-answer": "bg-orange-500/15 text-orange-100 ring-1 ring-orange-500/40",
  canceled: "bg-zinc-500/15 text-zinc-200 ring-1 ring-zinc-500/40",
  unknown: "bg-zinc-500/15 text-zinc-200 ring-1 ring-zinc-500/40",
};

const statusCopy: Record<string, string> = {
  queued: "Queued",
  initiated: "Initiated",
  ringing: "Ringing",
  "in-progress": "In Progress",
  completed: "Completed",
  busy: "Busy",
  failed: "Failed",
  "no-answer": "No Answer",
  canceled: "Canceled",
  unknown: "Unknown",
};

const defaultDate = new Date(Date.now() + 24 * 60 * 60 * 1000)
  .toISOString()
  .slice(0, 10);

export default function Home() {
  const [apiError, setApiError] = useState<string | null>(null);
  const [apiSuccess, setApiSuccess] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    watch,
  } = useForm<FormValues>({
    resolver: zodResolver(callRequestSchema),
    defaultValues: {
      agentName: "Aura",
      clientName: "Alex Morgan",
      clientPhone: "+15551234567",
      clientEmail: "",
      restaurantName: "Lumina Bistro",
      restaurantPhone: "+15557654321",
      restaurantContact: "Front Desk",
      bookingDate: defaultDate,
      bookingTime: "19:00",
      partySize: 2,
      occasion: "Anniversary dinner",
      specialRequests:
        "Quiet corner table. Vegan-friendly menu options appreciated.",
      seatingPreference: "Window seating if available",
      followUpChannel: "sms",
      followUpDeadline: "",
      fallbackNotes: "",
      dryRun: true,
      voiceStyle: "warm_concierge",
      timezone: "America/New_York",
    },
  });

  const watchedValues = watch();

  const scriptSteps = useMemo(() => {
    const parsed = callRequestSchema.safeParse({
      ...watchedValues,
      partySize: Number(watchedValues.partySize),
    });

    if (!parsed.success) {
      return [];
    }

    return buildScript(parsed.data);
  }, [watchedValues]);

  const { data, isLoading, mutate } = useSWR<{ calls: CallRecord[] }>(
    "/api/calls",
    fetcher,
    { refreshInterval: 5000 },
  );

  const calls = data?.calls ?? [];

  const onSubmit = async (values: FormValues) => {
    setApiError(null);
    setApiSuccess(null);
    try {
      const response = await fetch("/api/calls", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...values,
          partySize: Number(values.partySize),
        }),
      });

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error ?? "Unable to trigger voice agent.");
      }
      setApiSuccess(
        payload.dryRun
          ? `Dry run recorded under reference ${payload.sid}.`
          : `Call dispatched with SID ${payload.sid}.`,
      );
      mutate();
    } catch (error) {
      setApiError(
        error instanceof Error
          ? error.message
          : "Something went wrong while triggering the agent.",
      );
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 pb-24">
      <div className="mx-auto w-full max-w-6xl px-4 pt-12 sm:px-6 lg:px-8">
        <header className="space-y-6 rounded-3xl border border-white/10 bg-gradient-to-br from-slate-900 via-slate-900/70 to-slate-800 px-6 py-10 shadow-2xl shadow-black/50 lg:px-12">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-4 py-1 text-sm font-medium text-emerald-200">
              <Sparkles className="h-4 w-4 text-emerald-300" /> AI Concierge
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-500/10 px-4 py-1 text-sm font-medium text-sky-200">
              <PhoneCall className="h-4 w-4 text-sky-300" /> Automated Calls
            </span>
          </div>
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-3">
              <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl lg:text-5xl">
                Table Booking Calling Agent
              </h1>
              <p className="max-w-2xl text-lg text-slate-300">
                Configure a concierge-style agent that calls restaurants, shares
                reservation details, and collects a confirmation outcome without
                human intervention.
              </p>
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-5 py-4 text-sm text-slate-200">
              <Bot className="h-10 w-10 text-emerald-300" />
              <div>
                <p className="font-semibold text-white">Autonomous voice agent</p>
                <p className="text-slate-300">
                  Uses Twilio voice or dry-run simulations.
                </p>
              </div>
            </div>
          </div>
        </header>

        <div className="mt-10 grid gap-8 lg:grid-cols-3">
          <section className="lg:col-span-2">
            <div className="space-y-6 rounded-3xl border border-white/10 bg-slate-900/70 p-8 shadow-lg shadow-black/40">
              <div>
                <h2 className="text-xl font-semibold text-white">
                  Agent Playbook
                </h2>
                <p className="text-sm text-slate-300">
                  Supply the reservation details and the agent will craft a live
                  script and dispatch a call.
                </p>
              </div>

              {apiError && (
                <div className="rounded-xl border border-rose-400/40 bg-rose-500/10 p-4 text-rose-100">
                  {apiError}
                </div>
              )}

              {apiSuccess && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/10 p-4 text-emerald-100">
                  <CheckCircle className="h-5 w-5 text-emerald-200" />
                  {apiSuccess}
                </div>
              )}

              <form
                onSubmit={handleSubmit(onSubmit)}
                className="grid gap-y-6 md:grid-cols-2 md:gap-6"
              >
                <div className="md:col-span-2">
                  <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-300">
                    Guest & Agent
                  </h3>
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium text-slate-200">
                    Agent name
                  </label>
                  <input
                    {...register("agentName")}
                    className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none ring-0 transition focus:border-emerald-400/50 focus:bg-slate-900/80"
                    placeholder="Aurora"
                  />
                  {errors.agentName && (
                    <p className="text-xs text-rose-300">
                      {errors.agentName.message}
                    </p>
                  )}
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium text-slate-200">
                    Guest name
                  </label>
                  <input
                    {...register("clientName")}
                    className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none transition focus:border-emerald-400/50 focus:bg-slate-900/80"
                    placeholder="Alex Morgan"
                  />
                  {errors.clientName && (
                    <p className="text-xs text-rose-300">
                      {errors.clientName.message}
                    </p>
                  )}
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium text-slate-200">
                    Guest phone (for confirmations)
                  </label>
                  <input
                    {...register("clientPhone")}
                    className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none transition focus:border-emerald-400/50 focus:bg-slate-900/80"
                    placeholder="+15551234567"
                  />
                  {errors.clientPhone && (
                    <p className="text-xs text-rose-300">
                      {errors.clientPhone.message}
                    </p>
                  )}
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium text-slate-200">
                    Guest email (optional)
                  </label>
                  <input
                    {...register("clientEmail")}
                    className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none transition focus:border-emerald-400/50 focus:bg-slate-900/80"
                    placeholder="guest@email.com"
                  />
                  {errors.clientEmail && (
                    <p className="text-xs text-rose-300">
                      {errors.clientEmail.message}
                    </p>
                  )}
                </div>

                <div className="md:col-span-2 mt-2">
                  <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-300">
                    Restaurant Details
                  </h3>
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium text-slate-200">
                    Restaurant name
                  </label>
                  <input
                    {...register("restaurantName")}
                    className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none transition focus:border-emerald-400/50 focus:bg-slate-900/80"
                    placeholder="Lumina Bistro"
                  />
                  {errors.restaurantName && (
                    <p className="text-xs text-rose-300">
                      {errors.restaurantName.message}
                    </p>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium text-slate-200">
                    Restaurant phone
                  </label>
                  <input
                    {...register("restaurantPhone")}
                    className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none transition focus:border-emerald-400/50 focus:bg-slate-900/80"
                    placeholder="+15557654321"
                  />
                  {errors.restaurantPhone && (
                    <p className="text-xs text-rose-300">
                      {errors.restaurantPhone.message}
                    </p>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium text-slate-200">
                    Contact person (optional)
                  </label>
                  <input
                    {...register("restaurantContact")}
                    className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none transition focus:border-emerald-400/50 focus:bg-slate-900/80"
                    placeholder="Host stand"
                  />
                </div>

                <div className="md:col-span-2 mt-2">
                  <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-300">
                    Reservation Specs
                  </h3>
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium text-slate-200">
                    Date
                  </label>
                  <input
                    type="date"
                    {...register("bookingDate")}
                    className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none transition focus:border-emerald-400/50 focus:bg-slate-900/80"
                  />
                  {errors.bookingDate && (
                    <p className="text-xs text-rose-300">
                      {errors.bookingDate.message}
                    </p>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium text-slate-200">
                    Time
                  </label>
                  <input
                    type="time"
                    {...register("bookingTime")}
                    className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none transition focus:border-emerald-400/50 focus:bg-slate-900/80"
                  />
                  {errors.bookingTime && (
                    <p className="text-xs text-rose-300">
                      {errors.bookingTime.message}
                    </p>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium text-slate-200">
                    Party size
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    {...register("partySize")}
                    className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none transition focus:border-emerald-400/50 focus:bg-slate-900/80"
                  />
                  {errors.partySize && (
                    <p className="text-xs text-rose-300">
                      {errors.partySize.message}
                    </p>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium text-slate-200">
                    Occasion (optional)
                  </label>
                  <input
                    {...register("occasion")}
                    className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none transition focus:border-emerald-400/50 focus:bg-slate-900/80"
                    placeholder="Anniversary"
                  />
                </div>

                <div className="md:col-span-2 flex flex-col gap-2">
                  <label className="text-sm font-medium text-slate-200">
                    Special requests
                  </label>
                  <textarea
                    {...register("specialRequests")}
                    rows={3}
                    className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none transition focus:border-emerald-400/50 focus:bg-slate-900/80"
                    placeholder="Allergies, celebrations, dietary notes..."
                  />
                </div>

                <div className="md:col-span-2 flex flex-col gap-2">
                  <label className="text-sm font-medium text-slate-200">
                    Seating preference
                  </label>
                  <textarea
                    {...register("seatingPreference")}
                    rows={2}
                    className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none transition focus:border-emerald-400/50 focus:bg-slate-900/80"
                    placeholder="Window, patio, bar, etc."
                  />
                </div>

                <div className="md:col-span-2 mt-2">
                  <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-300">
                    Follow-up Preferences
                  </h3>
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium text-slate-200">
                    Preferred confirmation channel
                  </label>
                  <select
                    {...register("followUpChannel")}
                    className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none transition focus:border-emerald-400/50 focus:bg-slate-900/80"
                  >
                    <option value="sms">SMS / Text</option>
                    <option value="call">Phone call</option>
                    <option value="email">Email</option>
                  </select>
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium text-slate-200">
                    Optional deadline to hear back
                  </label>
                  <input
                    {...register("followUpDeadline")}
                    className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none transition focus:border-emerald-400/50 focus:bg-slate-900/80"
                    placeholder="Today by 5pm"
                  />
                </div>

                <div className="md:col-span-2 flex flex-col gap-2">
                  <label className="text-sm font-medium text-slate-200">
                    Fallback notes for human agents
                  </label>
                  <textarea
                    {...register("fallbackNotes")}
                    rows={3}
                    className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none transition focus:border-emerald-400/50 focus:bg-slate-900/80"
                    placeholder="Add any manual steps if the agent fails to confirm."
                  />
                </div>

                <div className="md:col-span-2 mt-2">
                  <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-300">
                    Voice & Dispatch
                  </h3>
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium text-slate-200">
                    Voice personality
                  </label>
                  <select
                    {...register("voiceStyle")}
                    className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white outline-none transition focus:border-emerald-400/50 focus:bg-slate-900/80"
                  >
                    <option value="warm_concierge">Warm concierge</option>
                    <option value="energetic_host">Energetic host</option>
                    <option value="calm_professional">Calm professional</option>
                    <option value="friendly_peer">Friendly peer</option>
                  </select>
                </div>

                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    {...register("dryRun")}
                    className="h-5 w-5 rounded border border-white/20 bg-white/10 accent-emerald-500 transition"
                  />
                  <div>
                    <p className="text-sm font-medium text-slate-200">
                      Dry run (no live call)
                    </p>
                    <p className="text-xs text-slate-400">
                      Stores the call plan without dialing. Disable when Twilio
                      credentials are configured.
                    </p>
                  </div>
                </div>

                <div className="md:col-span-2 flex justify-end pt-4">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex items-center gap-2 rounded-2xl bg-emerald-500 px-6 py-3 font-semibold text-emerald-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-emerald-500/70"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Dispatching…
                      </>
                    ) : (
                      <>
                        <PhoneCall className="h-4 w-4" />
                        Launch call
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </section>

          <aside className="space-y-8">
            <section className="space-y-4 rounded-3xl border border-white/10 bg-slate-900/70 p-6 shadow-lg shadow-black/40">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-white">
                  Script Preview
                </h2>
                <span className="text-xs uppercase tracking-wide text-slate-400">
                  live generated
                </span>
              </div>
              <div className="space-y-4">
                {scriptSteps.length === 0 ? (
                  <p className="rounded-xl border border-white/5 bg-white/5 px-4 py-3 text-sm text-slate-300">
                    Fill out the reservation details to see the automated call
                    script.
                  </p>
                ) : (
                  scriptSteps.map((step) => (
                    <div
                      key={step.title}
                      className="rounded-xl border border-white/10 bg-white/5 px-4 py-3"
                    >
                      <p className="text-xs uppercase tracking-wide text-slate-400">
                        {step.title}
                      </p>
                      <p className="mt-1 text-sm text-slate-200">{step.body}</p>
                    </div>
                  ))
                )}
              </div>
              <p className="text-xs text-slate-400">
                Voices map to Amazon Polly characters inside Twilio. Modify the
                playbook to customise agent behaviour.
              </p>
            </section>

            <section className="space-y-4 rounded-3xl border border-white/10 bg-slate-900/70 p-6 shadow-lg shadow-black/40">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-white">
                  Call Dispatch Log
                </h2>
                <span className="text-xs uppercase tracking-wide text-slate-400">
                  refreshes automatically
                </span>
              </div>
              {isLoading ? (
                <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-300">
                  <Loader2 className="h-4 w-4 animate-spin text-slate-200" />
                  Loading recent calls…
                </div>
              ) : calls.length === 0 ? (
                <p className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-300">
                  No calls yet. Launch the agent to populate this feed.
                </p>
              ) : (
                <div className="space-y-3">
                  {calls.map((call) => (
                    <div
                      key={call.sid}
                      className="space-y-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex flex-col">
                          <span className="text-xs uppercase tracking-wide text-slate-400">
                            Call SID
                          </span>
                          <span className="font-mono text-sm text-slate-100">
                            {call.sid}
                          </span>
                        </div>
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide ${statusStyles[call.status] ?? statusStyles.unknown}`}
                        >
                          {statusCopy[call.status] ?? statusCopy.unknown}
                        </span>
                      </div>
                      <div className="rounded-lg border border-white/10 bg-slate-900/60 p-3 text-xs text-slate-300">
                        <p>
                          {call.payload.partySize} guests •{" "}
                          {call.payload.bookingDate} at{" "}
                          {call.payload.bookingTime}
                        </p>
                        <p className="mt-1">
                          {call.payload.restaurantName} →{" "}
                          {call.payload.restaurantPhone}
                        </p>
                        {call.isDryRun && (
                          <p className="mt-1 text-amber-300">
                            Dry run (no live call)
                          </p>
                        )}
                      </div>
                      <div className="space-y-2 text-xs text-slate-400">
                        <p className="font-semibold text-slate-300">
                          Timeline
                        </p>
                        <div className="space-y-1">
                          {call.timeline.map((item) => (
                            <div
                              key={item.at + item.status}
                              className="flex items-center justify-between rounded-lg border border-white/5 bg-white/5 px-3 py-1.5"
                            >
                              <span className="text-slate-200">
                                {statusCopy[item.status] ?? item.status}
                              </span>
                              <span className="font-mono text-[10px] text-slate-400">
                                {new Date(item.at).toLocaleTimeString()}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                      {call.gather && (
                        <div className="rounded-lg border border-emerald-400/30 bg-emerald-500/10 p-3 text-xs text-emerald-100">
                          <p className="font-semibold text-emerald-50">
                            Restaurant response
                          </p>
                          {call.gather.digits && (
                            <p>Digits: {call.gather.digits}</p>
                          )}
                          {call.gather.speechResult && (
                            <p>Transcript: {call.gather.speechResult}</p>
                          )}
                          {call.gather.confidence && (
                            <p>Confidence: {call.gather.confidence}</p>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}
