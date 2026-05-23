import type { Channel, Region } from "@prisma/client";

export type { Channel, Region };

export type Decision = "allow" | "deny";

export type DenyReason =
  | "allowed"
  | "blocked_by_user_preference"
  | "blocked_by_default"
  | "blocked_by_global_policy"
  | "blocked_by_quiet_hours";

export interface PreferenceEntry {
  notificationType: string;
  channel: Channel;
  enabled: boolean;
  source: "default" | "user";
}

export interface QuietHours {
  start: string;
  end: string;
  timezone: string;
}

export interface EvaluateInput {
  userId: string;
  notificationType: string;
  channel: Channel;
  region: Region;
  datetime: string;
}

export interface EvaluateResult {
  decision: Decision;
  reason: DenyReason;
}

export interface PreferenceChangeInput {
  action: "set_enabled";
  notificationType: string;
  channel: Channel;
  enabled: boolean;
}

export interface UpdatePreferencesInput {
  changes?: PreferenceChangeInput[];
  quietHours?: QuietHours | null;
}

export interface UserPreferencesResponse {
  userId: string;
  timezone: string;
  quietHours: QuietHours | null;
  preferences: PreferenceEntry[];
}
