"use client";

import Link from "next/link";
import { FormEvent, useMemo, useState } from "react";
import { updateRoomStatus } from "@/mock-setup/mock-war-room-services";
import type { Message, MockUser, WarRoom, WarRoomStatus } from "@/mock-setup/war-room-types";

const statusOptions: WarRoomStatus[] = ["investigating", "mitigating", "monitoring", "resolved"];

export default function WarRoomDetailClient({
  initialRoom,
  currentUser,
}: {
  initialRoom: WarRoom;
  currentUser: MockUser;
}) {
  const [room, setRoom] = useState(initialRoom);
  const [draft, setDraft] = useState("");

  const activeActions = useMemo(
    () => room.actionItems.filter((item) => item.status !== "done").length,
    [room.actionItems],
  );

  function handleMessageSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = draft.trim();

    if (!body) {
      return;
    }

    const message: Message = {
      id: `msg-local-${Date.now()}`,
      authorId: currentUser.id,
      authorName: currentUser.name,
      body,
      createdAt: "now",
    };

    setRoom((current) => ({
      ...current,
      lastUpdated: "just now",
      messages: [...current.messages, message],
    }));
    setDraft("");
  }

  function handleStatusChange(status: WarRoomStatus) {
    setRoom((current) => updateRoomStatus(current, status));
  }

  return (
    <main className="appShell">
      <nav className="topbar appTopbar" aria-label="War room navigation">
        <Link href="/" className="brand">
          <span className="brandMark" aria-hidden="true" />
          <span>TeamPulse</span>
        </Link>
        <div className="navPills">
          <Link href="/">Dashboard</Link>
          <Link href="/architecture">Architecture</Link>
        </div>
      </nav>

      <section className="detailHero">
        <div>
          <p className="eyebrow">War room detail</p>
          <h1>{room.title}</h1>
          <p className="lede">{room.summary}</p>
        </div>
        <div className="detailMeta">
          <span className={`severity severity-${room.severity.toLowerCase()}`}>{room.severity}</span>
          <span className={`status status-${room.status}`}>{room.status.replace("_", " ")}</span>
          <span>{activeActions} open actions</span>
        </div>
      </section>

      <section className="detailGrid">
        <article className="panel panelLarge">
          <div className="panelHeader">
            <div>
              <p className="eyebrow">Live feed</p>
              <h2>Incident messages</h2>
            </div>
            <span>{room.messages.length} updates</span>
          </div>
          <div className="messageList">
            {room.messages.map((message) => (
              <div className="messageItem" key={message.id}>
                <div>
                  <strong>{message.authorName}</strong>
                  <span>{message.createdAt}</span>
                </div>
                <p>{message.body}</p>
              </div>
            ))}
          </div>
          <form className="messageForm" onSubmit={handleMessageSubmit}>
            <input
              aria-label="Add message"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Add a mock incident update..."
            />
            <button type="submit">Send</button>
          </form>
        </article>

        <aside className="panel">
          <div className="panelHeader">
            <div>
              <p className="eyebrow">Control</p>
              <h2>Status</h2>
            </div>
          </div>
          <div className="statusControls">
            {statusOptions.map((status) => (
              <button
                className={room.status === status ? "selected" : ""}
                key={status}
                type="button"
                onClick={() => handleStatusChange(status)}
              >
                {status.replace("_", " ")}
              </button>
            ))}
          </div>
        </aside>

        <aside className="panel">
          <div className="panelHeader">
            <div>
              <p className="eyebrow">People</p>
              <h2>Participants</h2>
            </div>
          </div>
          <div className="participantList">
            {room.participants.map((participant) => (
              <div className="participant" key={participant.id}>
                <span>{participant.initials}</span>
                <div>
                  <strong>{participant.name}</strong>
                  <p>{participant.focus}</p>
                </div>
              </div>
            ))}
          </div>
        </aside>

        <article className="panel">
          <div className="panelHeader">
            <div>
              <p className="eyebrow">Execution</p>
              <h2>Action items</h2>
            </div>
          </div>
          <div className="actionList">
            {room.actionItems.map((item) => (
              <div className="actionItem" key={item.id}>
                <span className={`miniStatus mini-${item.status}`}>{item.status.replace("_", " ")}</span>
                <strong>{item.title}</strong>
                <p>{item.owner}</p>
              </div>
            ))}
          </div>
        </article>

        <article className="panel">
          <div className="panelHeader">
            <div>
              <p className="eyebrow">History</p>
              <h2>Timeline</h2>
            </div>
          </div>
          <div className="timelineList">
            {room.timeline.map((event) => (
              <div className="timelineItem" key={event.id}>
                <span>{event.createdAt}</span>
                <strong>{event.label}</strong>
                <p>{event.detail}</p>
              </div>
            ))}
          </div>
        </article>
      </section>
    </main>
  );
}
