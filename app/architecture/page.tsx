import Link from "next/link";
import type { ReactNode } from "react";

type IconName =
  | "user"
  | "shield"
  | "server"
  | "database"
  | "broadcast"
  | "queue"
  | "worker"
  | "code"
  | "github"
  | "cloud"
  | "lock"
  | "monitor";

const architectureNodes = [
  { title: "User / UI", detail: "TeamPulse live channel views running in Next.js.", icon: "user" },
  { title: "Clerk / Auth", detail: "Authentication and user identity. Mocked by mockAuthService for now.", icon: "shield" },
  { title: "Backend API", detail: "Future business logic boundary for validation, permissions, and writes.", icon: "server" },
  { title: "DynamoDB", detail: "Persistent source of truth for channels, messages, actions, and timeline.", icon: "database" },
  { title: "Pusher", detail: "Realtime frontend delivery to connected clients.", icon: "broadcast" },
  { title: "Optional Queue", detail: "Future background processing for summaries and notifications.", icon: "queue" },
  { title: "Worker", detail: "Future async processor for queue jobs.", icon: "worker" },
  { title: "IAM", detail: "AWS IAM secures backend access to DynamoDB, SQS, and logs.", icon: "lock" },
] satisfies Array<{ title: string; detail: string; icon: IconName }>;

const architectureFlows = [
  [
    { title: "User / UI", icon: "user" },
    { title: "Clerk / Auth", icon: "shield" },
    { title: "Backend API", icon: "server" },
    { title: "DynamoDB", icon: "database" },
  ],
  [
    { title: "Backend API", icon: "server" },
    { title: "Pusher", icon: "broadcast" },
    { title: "Connected Clients", icon: "monitor" },
  ],
  [
    { title: "Backend API", icon: "server" },
    { title: "Optional Queue", icon: "queue" },
    { title: "Background Worker", icon: "worker" },
  ],
  [
    { title: "Backend API", icon: "server" },
    { title: "AWS IAM", icon: "lock" },
    { title: "DynamoDB / SQS", icon: "database" },
  ],
] satisfies Array<Array<{ title: string; icon: IconName }>>;

const iconPaths: Record<IconName, ReactNode> = {
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 21a7.5 7.5 0 0 1 15 0" />
    </>
  ),
  shield: <path d="M12 3 5 6v5c0 4.5 2.9 8.4 7 10 4.1-1.6 7-5.5 7-10V6l-7-3Z" />,
  server: (
    <>
      <rect x="4" y="4" width="16" height="6" rx="2" />
      <rect x="4" y="14" width="16" height="6" rx="2" />
      <path d="M8 7h.01M8 17h.01M12 7h4M12 17h4" />
    </>
  ),
  database: (
    <>
      <ellipse cx="12" cy="5" rx="7" ry="3" />
      <path d="M5 5v7c0 1.7 3.1 3 7 3s7-1.3 7-3V5" />
      <path d="M5 12v7c0 1.7 3.1 3 7 3s7-1.3 7-3v-7" />
    </>
  ),
  broadcast: (
    <>
      <path d="M8.5 16a5 5 0 0 1 0-8M5.5 19a9 9 0 0 1 0-14M15.5 8a5 5 0 0 1 0 8M18.5 5a9 9 0 0 1 0 14" />
      <circle cx="12" cy="12" r="2" />
    </>
  ),
  queue: (
    <>
      <rect x="5" y="5" width="14" height="4" rx="1.5" />
      <rect x="5" y="10" width="14" height="4" rx="1.5" />
      <rect x="5" y="15" width="14" height="4" rx="1.5" />
    </>
  ),
  worker: (
    <>
      <rect x="7" y="8" width="10" height="9" rx="2" />
      <path d="M9 8V6a3 3 0 0 1 6 0v2M8 17l-2 4M16 17l2 4M9 12h.01M15 12h.01" />
    </>
  ),
  code: <path d="m9 18-6-6 6-6M15 6l6 6-6 6" />,
  github: (
    <>
      <path d="M9 19c-5 1.5-5-2.5-7-3" />
      <path d="M15 22v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6A4.6 4.6 0 0 0 18.8 7c.1-.4.5-1.9-.1-3.2 0 0-1-.3-3.4 1.2A11.7 11.7 0 0 0 9 5C6.6 3.5 5.6 3.8 5.6 3.8 5 5.1 5.4 6.6 5.5 7A4.6 4.6 0 0 0 4.3 10.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V22" />
    </>
  ),
  cloud: <path d="M17.5 18H8a5 5 0 1 1 .9-9.9A6 6 0 0 1 20 11.5 3.5 3.5 0 0 1 17.5 18Z" />,
  lock: (
    <>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>
  ),
  monitor: (
    <>
      <rect x="4" y="5" width="16" height="11" rx="2" />
      <path d="M8 21h8M12 16v5" />
    </>
  ),
};

function ArchitectureIcon({ name }: { name: IconName }) {
  return (
    <span className="architectureIcon" aria-hidden="true">
      <svg viewBox="0 0 24 24" role="img">
        {iconPaths[name]}
      </svg>
    </span>
  );
}

function FlowArrow() {
  return (
    <span className="flowArrow" aria-hidden="true">
      <svg viewBox="0 0 24 24">
        <path d="M5 12h14M13 6l6 6-6 6" />
      </svg>
    </span>
  );
}

function IconFlowNode({ title, icon }: { title: string; icon: IconName }) {
  return (
    <span className="iconFlowNode">
      <ArchitectureIcon name={icon} />
      <strong>{title}</strong>
    </span>
  );
}

function IconFlowLane({ nodes }: { nodes: Array<{ title: string; icon: IconName }> }) {
  return (
    <div className="iconFlowLane">
      {nodes.map((node, index) => (
        <div className="iconFlowStep" key={`${node.title}-${index}`}>
          <IconFlowNode title={node.title} icon={node.icon} />
          {index < nodes.length - 1 ? <FlowArrow /> : null}
        </div>
      ))}
    </div>
  );
}

const awsPipeline = [
  {
    title: "Developer",
    detail: "Pushes the Next.js app, API routes, and service adapters to the repository.",
    icon: "code",
  },
  {
    title: "GitHub Actions",
    detail: "Runs lint, type checks, tests, and production builds before deployment.",
    icon: "github",
  },
  {
    title: "AWS Hosting",
    detail: "Deploys the Next.js frontend and API runtime. Amplify, ECS, or Lambda can fit here.",
    icon: "cloud",
  },
  {
    title: "AWS IAM",
    detail: "Grants the backend narrowly scoped access to DynamoDB, SQS, and logs.",
    icon: "lock",
  },
  {
    title: "DynamoDB",
    detail: "Stores channels, users, messages, blockers, action items, and timeline records.",
    icon: "database",
  },
  {
    title: "SQS Queue",
    detail: "Buffers future background work such as digests, summaries, and notifications.",
    icon: "queue",
  },
  {
    title: "Worker",
    detail: "Consumes queued jobs and writes derived records back through the backend boundary.",
    icon: "worker",
  },
  {
    title: "CloudWatch",
    detail: "Captures logs, metrics, alarms, and operational traces for the production system.",
    icon: "monitor",
  },
] satisfies Array<{ title: string; detail: string; icon: IconName }>;

const dataFlow = [
  "User opens TeamPulse and signs in through Clerk.",
  "The UI requests live channel data from the backend API.",
  "The backend validates identity and permissions before reading DynamoDB.",
  "A user posts an update, blocker, decision, or action item.",
  "The backend writes the event and current channel state to DynamoDB.",
  "The backend publishes a realtime event through Pusher.",
  "Connected clients receive the update and refresh their local view.",
  "Optional jobs are queued for summaries, notifications, or later analytics.",
];

export default function ArchitecturePage() {
  return (
    <main className="appShell">
      <nav className="topbar appTopbar" aria-label="Architecture navigation">
        <Link href="/" className="brand">
          <span className="brandMark" aria-hidden="true" />
          <span>TeamPulse</span>
        </Link>
        <div className="navPills">
          <Link href="/">Dashboard</Link>
        </div>
      </nav>

      <section className="sectionIntro architectureIntro">
        <div>
          <p className="eyebrow">Architecture view</p>
          <h1>Mocked locally, shaped for the production stack.</h1>
        </div>
        <p className="lede">
          This scaffold makes no external calls. The service adapters mirror the
          future Clerk, AWS, DynamoDB, IAM, Pusher, and queue boundaries.
        </p>
      </section>

      <section className="architectureCanvas" aria-label="Production architecture flow">
        {architectureFlows.map((flow, index) => (
          <IconFlowLane nodes={flow} key={`architecture-flow-${index}`} />
        ))}
      </section>

      <section className="layerGrid archDetails">
        {architectureNodes.map((node, index) => (
          <article className="layer layer-teal" key={node.title}>
            <div className="layerIconHeader">
              <ArchitectureIcon name={node.icon} />
              <span className="layerIndex">{String(index + 1).padStart(2, "0")}</span>
            </div>
            <p>{node.title}</p>
            <h3>{node.detail}</h3>
          </article>
        ))}
      </section>

      <section className="sectionIntro architectureIntro compactArchitectureIntro">
        <div>
          <p className="eyebrow">AWS pipeline</p>
          <h2>Production deployment and runtime path.</h2>
        </div>
        <p className="lede compactLede">
          This is the target AWS-side architecture. Local Docker keeps using
          mock adapters until these services are wired intentionally.
        </p>
      </section>

      <section className="awsPipeline" aria-label="AWS deployment and runtime architecture">
        {awsPipeline.map((node, index) => (
          <article className="awsNode" key={node.title}>
            <div className="awsNodeHeader">
              <ArchitectureIcon name={node.icon} />
              <span>{String(index + 1).padStart(2, "0")}</span>
            </div>
            <h3>{node.title}</h3>
            <p>{node.detail}</p>
          </article>
        ))}
      </section>

      <section className="sectionIntro architectureIntro compactArchitectureIntro">
        <div>
          <p className="eyebrow">Data flow</p>
          <h2>How an update moves through the system.</h2>
        </div>
        <p className="lede compactLede">
          The mock app does this in local state today. Production will persist
          the same events and broadcast them to connected clients.
        </p>
      </section>

      <section className="dataFlow" aria-label="Application data flow">
        {dataFlow.map((step, index) => (
          <article className="dataStep" key={step}>
            <span>{String(index + 1).padStart(2, "0")}</span>
            <p>{step}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
