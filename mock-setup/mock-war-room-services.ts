import type { MockUser, WarRoom, WarRoomStatus } from "./war-room-types";

const currentUser: MockUser = {
  id: "user-krish",
  name: "Krish Patel",
  role: "Incident Commander",
  initials: "KP",
};

const rooms: WarRoom[] = [
  {
    id: "checkout-latency",
    title: "Checkout latency spike",
    summary: "Payment confirmation is slower than normal for US-East customers.",
    severity: "SEV1",
    status: "mitigating",
    owner: "Krish Patel",
    lastUpdated: "4 min ago",
    participants: [
      { ...currentUser, focus: "Coordination" },
      { id: "user-ana", name: "Ana Gomez", role: "Backend", initials: "AG", focus: "API tracing" },
      { id: "user-mia", name: "Mia Chen", role: "Frontend", initials: "MC", focus: "Client metrics" },
      { id: "user-omar", name: "Omar Reed", role: "SRE", initials: "OR", focus: "Database load" },
    ],
    messages: [
      {
        id: "msg-1",
        authorId: "user-ana",
        authorName: "Ana Gomez",
        body: "API p95 jumped after the deploy. Rolling back the payment route now.",
        createdAt: "09:42",
      },
      {
        id: "msg-2",
        authorId: "user-omar",
        authorName: "Omar Reed",
        body: "DynamoDB throttling is not visible. I am checking downstream provider latency.",
        createdAt: "09:46",
      },
    ],
    timeline: [
      { id: "tl-1", label: "Incident opened", detail: "SEV1 declared by support escalation.", createdAt: "09:31" },
      { id: "tl-2", label: "Owner assigned", detail: "Krish took incident command.", createdAt: "09:35" },
      { id: "tl-3", label: "Mitigation started", detail: "Payment route rollback initiated.", createdAt: "09:47" },
    ],
    actionItems: [
      { id: "act-1", title: "Rollback payment route", owner: "Ana", status: "in_progress" },
      { id: "act-2", title: "Confirm provider latency", owner: "Omar", status: "open" },
      { id: "act-3", title: "Draft customer status update", owner: "Mia", status: "open" },
    ],
  },
  {
    id: "deploy-freeze",
    title: "Release deploy freeze",
    summary: "Frontend release is paused while QA validates stale cache reports.",
    severity: "SEV2",
    status: "investigating",
    owner: "Mia Chen",
    lastUpdated: "18 min ago",
    participants: [
      { id: "user-mia", name: "Mia Chen", role: "Frontend", initials: "MC", focus: "Release owner" },
      { id: "user-ana", name: "Ana Gomez", role: "Backend", initials: "AG", focus: "API compatibility" },
      { ...currentUser, focus: "Stakeholder updates" },
    ],
    messages: [
      {
        id: "msg-3",
        authorId: "user-mia",
        authorName: "Mia Chen",
        body: "Holding deploy until cache invalidation is verified in staging.",
        createdAt: "08:58",
      },
    ],
    timeline: [
      { id: "tl-4", label: "Deploy paused", detail: "QA reproduced stale asset load.", createdAt: "08:44" },
      { id: "tl-5", label: "Staging check", detail: "New cache headers under review.", createdAt: "09:05" },
    ],
    actionItems: [
      { id: "act-4", title: "Verify cache headers", owner: "Mia", status: "in_progress" },
      { id: "act-5", title: "Prepare release note", owner: "Krish", status: "open" },
    ],
  },
  {
    id: "analytics-delay",
    title: "Analytics event delay",
    summary: "Internal reporting events are delayed, but customer workflows are healthy.",
    severity: "SEV3",
    status: "monitoring",
    owner: "Omar Reed",
    lastUpdated: "31 min ago",
    participants: [
      { id: "user-omar", name: "Omar Reed", role: "SRE", initials: "OR", focus: "Pipeline health" },
      { ...currentUser, focus: "Triage" },
    ],
    messages: [
      {
        id: "msg-4",
        authorId: "user-omar",
        authorName: "Omar Reed",
        body: "Backlog is draining. Keeping this in monitoring until the queue is clear.",
        createdAt: "08:21",
      },
    ],
    timeline: [
      { id: "tl-6", label: "Delay detected", detail: "Analytics dashboard lag exceeded threshold.", createdAt: "07:52" },
      { id: "tl-7", label: "Monitoring", detail: "No user-facing impact found.", createdAt: "08:18" },
    ],
    actionItems: [
      { id: "act-6", title: "Watch backlog drain", owner: "Omar", status: "in_progress" },
    ],
  },
];

export interface AuthService {
  getCurrentUser(): Promise<MockUser>;
}

export interface WarRoomRepository {
  listRooms(): Promise<WarRoom[]>;
  getRoom(roomId: string): Promise<WarRoom | undefined>;
}

export interface RealtimeService {
  subscribe(roomId: string, onEvent: (eventName: string) => void): () => void;
}

export const mockAuthService: AuthService = {
  async getCurrentUser() {
    // TODO: Replace with Clerk user identity when auth is configured.
    return currentUser;
  },
};

export const mockWarRoomRepository: WarRoomRepository = {
  async listRooms() {
    // TODO: Replace with DynamoDB queries behind the same repository interface.
    return rooms;
  },
  async getRoom(roomId: string) {
    return rooms.find((room) => room.id === roomId);
  },
};

export const mockRealtimeService: RealtimeService = {
  subscribe(_roomId, _onEvent) {
    // TODO: Replace with Pusher channel subscription when realtime credentials exist.
    return () => undefined;
  },
};

export const mockPermissionLayer = {
  canUpdateStatus(_userId: string, _roomId: string) {
    // TODO: Enforce IAM-backed backend permissions before DynamoDB writes.
    return true;
  },
};

export const mockQueueService = {
  enqueueBackgroundJob(_name: string, _payload: unknown) {
    // TODO: Add a real queue for post-incident summaries and async notifications.
    return { queued: false, mode: "mock" };
  },
};

export function updateRoomStatus(room: WarRoom, status: WarRoomStatus): WarRoom {
  return {
    ...room,
    status,
    lastUpdated: "just now",
    timeline: [
      {
        id: `tl-status-${Date.now()}`,
        label: "Status updated",
        detail: `Incident moved to ${status.replace("_", " ")}.`,
        createdAt: "now",
      },
      ...room.timeline,
    ],
  };
}
