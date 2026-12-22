"use client";

import { useEffect, useState } from "react";
import { getEquipmentSocket } from "@/lib/socket/client";
import { trpc } from "@/lib/trpc/client";
import type { EquipmentSocketPayload } from "@/types/equipment";

export type SocketConnectionStatus =
  | "connecting"
  | "connected"
  | "reconnecting"
  | "disconnected"
  | "unauthorized";

export const useEquipmentSocket = (): {
  status: SocketConnectionStatus;
} => {
  const [status, setStatus] = useState<SocketConnectionStatus>("connecting");
  const utils = trpc.useUtils();

  useEffect(() => {
    const socket = getEquipmentSocket();
    let isMounted = true;

    const updateStatus = (next: SocketConnectionStatus) => {
      if (isMounted) {
        setStatus(next);
      }
    };

    const invalidateEquipmentQueries = () => {
      void utils.equipment.getAll.invalidate();
      void utils.equipment.getStats.invalidate();
      void utils.equipment.getCategories.invalidate();
    };

    const handleConnect = () => {
      updateStatus("connected");
    };

    const handleDisconnect = () => {
      updateStatus("disconnected");
    };

    const handleReconnectAttempt = () => {
      updateStatus("reconnecting");
    };

    const handleConnectError = (error: Error) => {
      if (error.message === "UNAUTHORIZED") {
        updateStatus("unauthorized");
        socket.disconnect();
        return;
      }
      updateStatus("reconnecting");
    };

    const handleCreated = () => {
      invalidateEquipmentQueries();
    };

    const handleUpdated = (payload: EquipmentSocketPayload) => {
      invalidateEquipmentQueries();
      void utils.equipment.getById.invalidate({ id: payload.id });
    };

    const handleDeleted = (payload: EquipmentSocketPayload) => {
      invalidateEquipmentQueries();
      void utils.equipment.getById.invalidate({ id: payload.id });
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.io.on("reconnect_attempt", handleReconnectAttempt);
    socket.on("connect_error", handleConnectError);
    socket.on("equipment:created", handleCreated);
    socket.on("equipment:updated", handleUpdated);
    socket.on("equipment:deleted", handleDeleted);

    if (socket.connected) {
      updateStatus("connected");
    } else {
      updateStatus("connecting");
      socket.connect();
    }

    return () => {
      isMounted = false;
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.io.off("reconnect_attempt", handleReconnectAttempt);
      socket.off("connect_error", handleConnectError);
      socket.off("equipment:created", handleCreated);
      socket.off("equipment:updated", handleUpdated);
      socket.off("equipment:deleted", handleDeleted);
    };
  }, [utils]);

  return { status };
};
