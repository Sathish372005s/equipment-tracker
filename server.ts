import "dotenv/config";
import { createServer } from "node:http";
import { parse } from "node:url";
import next from "next";
import { Server as SocketIOServer } from "socket.io";
import { readAuthCookiesFromHeader } from "./src/lib/auth/cookies";
import { verifyAccessToken } from "./src/lib/auth/jwt";
import { EQUIPMENT_SOCKET_ROOM } from "./src/lib/socket/emitter";

const dev = process.env.NODE_ENV !== "production";
const hostname = process.env.HOSTNAME ?? "localhost";
const port = Number(process.env.PORT ?? "3000");

const globalForSocket = globalThis as unknown as {
  __eyeRovIo: SocketIOServer | undefined;
};

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

const bootstrap = async () => {
  await app.prepare();

  const httpServer = createServer((req, res) => {
    if (req.url?.startsWith("/api/socket")) {
      return;
    }
    const parsedUrl = parse(req.url ?? "/", true);
    void handle(req, res, parsedUrl);
  });

  const io = new SocketIOServer(httpServer, {
    path: "/api/socket",
    addTrailingSlash: false,
    cors: {
      origin: process.env.APP_URL ?? `http://${hostname}:${port}`,
      credentials: true,
    },
  });

  // Authenticate every Socket.IO handshake using the existing stateless JWT access cookie.
  io.use(async (socket, nextMiddleware) => {
    try {
      const cookieHeader = socket.handshake.headers.cookie ?? null;
      const { accessToken } = readAuthCookiesFromHeader(cookieHeader);

      if (!accessToken) {
        nextMiddleware(new Error("UNAUTHORIZED"));
        return;
      }

      const payload = await verifyAccessToken(accessToken);
      if (!payload || !payload.emailVerified) {
        nextMiddleware(new Error("UNAUTHORIZED"));
        return;
      }

      socket.data.user = {
        id: payload.sub,
        name: payload.name,
        email: payload.email,
      };
      nextMiddleware();
    } catch {
      nextMiddleware(new Error("UNAUTHORIZED"));
    }
  });

  io.on("connection", (socket) => {
    if (!socket.data.user?.id) {
      socket.disconnect(true);
      return;
    }

    void socket.join(EQUIPMENT_SOCKET_ROOM);

    // Clients are intentionally not allowed to emit trusted equipment:* events.
  });

  globalForSocket.__eyeRovIo = io;

  httpServer.listen(port, hostname, () => {
    console.log(
      `> EyeROV Equipment Tracker ready on http://${hostname}:${port} (Socket.IO at /api/socket)`,
    );
  });
};

bootstrap().catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});

