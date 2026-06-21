export type Severity = "SEV1" | "SEV2" | "SEV3";
export type WarRoomStatus = "investigating" | "mitigating" | "monitoring" | "resolved";
export type ActionItemStatus = "open" | "in_progress" | "done";

export interface MockUser {
  id: string;
  name: string;
  role: string;
  initials: string;
}

export interface Participant extends MockUser {
  focus: string;
}

export interface Message {
  id: string;
  authorId: string;
  authorName: string;
  body: string;
  createdAt: string;
}

export interface TimelineEvent {
  id: string;
  label: string;
  detail: string;
  createdAt: string;
}

export interface ActionItem {
  id: string;
  title: string;
  owner: string;
  status: ActionItemStatus;
}

export interface WarRoom {
  id: string;
  title: string;
  summary: string;
  severity: Severity;
  status: WarRoomStatus;
  owner: string;
  lastUpdated: string;
  participants: Participant[];
  messages: Message[];
  timeline: TimelineEvent[];
  actionItems: ActionItem[];
}
