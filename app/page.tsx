import Link from "next/link";
import { mockAuthService, mockWarRoomRepository } from "@/mock-setup/mock-war-room-services";

function severityClass(severity: string) {
  return `severity severity-${severity.toLowerCase()}`;
}

function statusClass(status: string) {
  return `status status-${status}`;
}

export default async function WarRoomDashboard() {
  const [currentUser, rooms] = await Promise.all([
    mockAuthService.getCurrentUser(),
    mockWarRoomRepository.listRooms(),
  ]);

  return (
    <main className="appShell">
      <section className="hero dashboardHero">
        <nav className="topbar" aria-label="Product">
          <Link href="/" className="brand">
            <span className="brandMark" aria-hidden="true" />
            <span>TeamPulse</span>
          </Link>
          <div className="navPills" aria-label="Navigation">
            <Link href="/architecture">Architecture</Link>
            <span>Mock services only</span>
          </div>
        </nav>

        <div className="dashboardHeroGrid">
          <div className="heroCopy">
            <p className="eyebrow">War Room Dashboard</p>
            <h1>Incident command, mocked end to end.</h1>
            <p className="lede">
              A working visual scaffold for active war rooms, participant
              coordination, message flow, action items, and the future
              Clerk-DynamoDB-Pusher architecture.
            </p>
          </div>

          <aside className="userPanel" aria-label="Current mock user">
            <span className="avatar">{currentUser.initials}</span>
            <div>
              <p>Current mock user</p>
              <h2>{currentUser.name}</h2>
              <span>{currentUser.role}</span>
            </div>
          </aside>
        </div>
      </section>

      <section className="dashboardContent" aria-labelledby="rooms-title">
        <div className="sectionIntro">
          <div>
            <p className="eyebrow">Active incidents</p>
            <h2 id="rooms-title">War rooms</h2>
          </div>
          <p className="lede compactLede">
            Data comes from mockWarRoomRepository. No credentials or external
            service calls are required.
          </p>
        </div>

        <div className="roomList">
          {rooms.map((room) => (
            <Link className="roomCard" href={`/war-rooms/${room.id}`} key={room.id}>
              <div className="roomCardTop">
                <span className={severityClass(room.severity)}>{room.severity}</span>
                <span className={statusClass(room.status)}>{room.status.replace("_", " ")}</span>
              </div>
              <h3>{room.title}</h3>
              <p>{room.summary}</p>
              <div className="roomStats">
                <span>Owner: {room.owner}</span>
                <span>{room.participants.length} participants</span>
                <span>{room.lastUpdated}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
