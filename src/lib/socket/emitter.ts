import type { Server as SocketIOServer } from "socket.io";
import type {
  EquipmentSocketEventName,
  EquipmentSocketPayload,
} from "@/types/equipment";

export const EQUIPMENT_SOCKET_ROOM = "equipment";

const globalForSocket = globalThis as unknown as {
  __eyeRovIo: SocketIOServer | undefined;
};

export const getSocketServer = (): SocketIOServer | undefined => {
  return globalForSocket.__eyeRovIo;
};

export const emitEquipmentEvent = (
  event: EquipmentSocketEventName,
  payload: EquipmentSocketPayload,
): void => {
  const io = getSocketServer();
  if (!io) {
    return;
  }

  io.to(EQUIPMENT_SOCKET_ROOM).emit(event, payload);
};

