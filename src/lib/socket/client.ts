"use client";

import { io, type Socket } from "socket.io-client";

export const SOCKET_PATH = "/api/socket";

let sharedSocket: Socket | null = null;

export const getEquipmentSocket = (): Socket => {
  if (!sharedSocket) {
    sharedSocket = io({
      path: SOCKET_PATH,
      withCredentials: true,
      autoConnect: false,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10_000,
      transports: ["websocket", "polling"],
    });
  }

  return sharedSocket;
};

