import express from "express";
import { createServer as createViteServer } from "vite";
import { runScrape } from "./src/scripts/syncMoph.js"; // Note: using .js extension for ESM compatibility with tsx sometimes, but tsx handles .ts too. Actually, tsx handles imports well.
import path from "path";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API routes
  app.post("/api/sync-moph", async (req, res) => {
    try {
      const pages = req.body.pages || 200;
      console.log(`Starting MOPH Sync via API for ${pages} pages...`);
      const count = await runScrape(pages);
      res.json({ success: true, count });
    } catch (error) {
      console.error("Sync error:", error);
      res.status(500).json({ success: false, error: String(error) });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(process.cwd(), "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(process.cwd(), "dist/index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
