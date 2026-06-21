import { notFound } from "next/navigation";
import { mockAuthService, mockWarRoomRepository } from "@/mock-setup/mock-war-room-services";
import WarRoomDetailClient from "./WarRoomDetailClient";

export default async function WarRoomDetailPage({
  params,
}: {
  params: Promise<{ roomId: string }>;
}) {
  const { roomId } = await params;
  const [currentUser, room] = await Promise.all([
    mockAuthService.getCurrentUser(),
    mockWarRoomRepository.getRoom(roomId),
  ]);

  if (!room) {
    notFound();
  }

  return <WarRoomDetailClient currentUser={currentUser} initialRoom={room} />;
}
