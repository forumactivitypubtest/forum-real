import { integrateFederation } from "@fedify/express";
import { getLogger } from "@logtape/logtape";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import fs from "node:fs";
import federation from "../activitypub/federation.ts";

const logger = getLogger("forumreal");

const __dirname = path.dirname(fileURLToPath(import.meta.url));

interface Post {
  id: number;
  title: string;
  content: string;
  createdAt: string;
}

const posts: Post[] = [];
let nextId = 1;

const template = fs.readFileSync(path.join(__dirname, "home.html"), "utf-8");

export const app = express();

app.set("trust proxy", true);

app.use(express.json());

const fedMiddleware = integrateFederation(federation, () => undefined);

app.use("/.well-known", (req, res, next) => {
  req.url = req.originalUrl;
  fedMiddleware(req, res, next);
});
app.use("/users", (req, res, next) => {
  req.url = req.originalUrl;
  fedMiddleware(req, res, next);
});

app.get("/home.css", (_, res) => {
  res.sendFile(path.join(__dirname, "home.css"));
});

app.get("/", (_, res) => {
  const html = template.replace("__INITIAL_POSTS__", JSON.stringify(posts));
  res.type("html").send(html);
});

app.post("/api/posts", (req, res) => {
  const { title, content } = req.body;
  if (typeof content !== "string" || content.trim().length === 0) {
    res.status(400).json({ error: "Content is required" });
    return;
  }
  const post: Post = {
    id: nextId++,
    title: typeof title === "string" ? title.trim() : "",
    content: content.trim(),
    createdAt: new Date().toISOString(),
  };
  posts.unshift(post);
  logger.debug("Post created: {id}", { id: post.id });
  res.status(201).json(post);
});

export default app;
