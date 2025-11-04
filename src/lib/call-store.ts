import { CallRequest, ScriptStep } from "./validation";
import { buildScript } from "./script";

export type CallStatus =
  | "queued"
  | "initiated"
  | "ringing"
  | "in-progress"
  | "completed"
  | "busy"
  | "failed"
  | "no-answer"
  | "canceled"
  | "unknown";

export interface CallHistoryItem {
  at: string;
  status: CallStatus;
  note?: string;
  raw?: Record<string, string>;
}

export interface GatherResult {
  digits?: string;
  speechResult?: string;
  confidence?: string;
  completedAt?: string;
}

export interface CallRecord {
  sid: string;
  createdAt: string;
  isDryRun: boolean;
  status: CallStatus;
  timeline: CallHistoryItem[];
  payload: CallRequest;
  script: ScriptStep[];
  gather?: GatherResult;
  lastUpdatedAt: string;
}

class CallStore {
  #calls = new Map<string, CallRecord>();

  upsert(record: CallRecord) {
    this.#calls.set(record.sid, record);
  }

  list(): CallRecord[] {
    return Array.from(this.#calls.values()).sort(
      (a, b) => b.createdAt.localeCompare(a.createdAt),
    );
  }

  get(sid: string) {
    return this.#calls.get(sid);
  }

  recordStatus(
    sid: string,
    status: CallStatus,
    note?: string,
    raw?: Record<string, string>,
  ) {
    const current = this.#calls.get(sid);
    if (!current) {
      return;
    }

    const historyItem: CallHistoryItem = {
      at: new Date().toISOString(),
      status,
      note,
      raw,
    };

    current.status = status;
    current.lastUpdatedAt = historyItem.at;
    current.timeline = [...current.timeline, historyItem];
    this.#calls.set(sid, current);
  }

  recordGather(sid: string, gather: GatherResult) {
    const current = this.#calls.get(sid);
    if (!current) {
      return;
    }
    const completedAt = new Date().toISOString();
    current.gather = {
      ...gather,
      completedAt,
    };
    current.lastUpdatedAt = completedAt;
    this.#calls.set(sid, current);
  }

  createRecord(params: {
    sid: string;
    payload: CallRequest;
    isDryRun: boolean;
  }) {
    const createdAt = new Date().toISOString();
    const record: CallRecord = {
      sid: params.sid,
      payload: params.payload,
      createdAt,
      lastUpdatedAt: createdAt,
      isDryRun: params.isDryRun,
      status: params.isDryRun ? "completed" : "queued",
      timeline: [
        {
          at: createdAt,
          status: params.isDryRun ? "completed" : "queued",
          note: params.isDryRun
            ? "Dry run - no external call was placed."
            : "Call request queued with provider.",
        },
      ],
      script: buildScript(params.payload),
    };
    this.#calls.set(params.sid, record);
    return record;
  }
}

const globalForCallStore = globalThis as unknown as {
  __callStore?: CallStore;
};

export const callStore =
  globalForCallStore.__callStore ?? (globalForCallStore.__callStore = new CallStore());
