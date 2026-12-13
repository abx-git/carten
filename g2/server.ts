import { createServer } from "node:http";
import { parse } from "node:url";
import next from "next";
import { Server } from "socket.io";
import { registerSocketHandlers } from "./server/socket-handlers";

const dev = process.env.NODE_ENV !== "production";
const hostname =
  process.env.HOST ?? (dev ? "127.0.0.1" : "0.0.0.0");
const port = Number(process.env.PORT ?? 3852);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const httpServer = createServer((req, res) => {
    const parsedUrl = parse(req.url ?? "", true);
    handle(req, res, parsedUrl);
  });

  const localOrigins = [
    `http://${hostname}:${port}`,
    `http://127.0.0.1:${port}`,
    `http://localhost:${port}`,
  ];

  const io = new Server(httpServer, {
    path: "/socket.io",
    maxHttpBufferSize: 64 * 1024,
    cors: dev
      ? { origin: localOrigins, credentials: true }
      : { origin: false },
  });

  registerSocketHandlers(io);

  httpServer.listen(port, hostname, () => {
    console.log(`g2 ready on http://${hostname}:${port}`);
  });
});