import { createServer } from "node:http";
import { createReadStream, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, extname } from "node:path";
import { spawn } from "node:child_process";
const root = fileURLToPath(new URL("./dist/", import.meta.url));
const types = {
  ".js": "text/javascript",
  ".css": "text/css",
  ".html": "text/html",
  ".glb": "model/gltf-binary",
  ".wav": "audio/wav",
  ".jpg":"image/jpeg", ".webp": "image/webp",
  ".woff2": "font/woff2",
};
const server = createServer((req, res) => {
  try {
    const name = req.url.split("?")[0].slice(1) || "index.html";
    if (!/^(assets\/)?[a-zA-Z0-9_\-.]+$/.test(name)) throw Error();
    const path = join(root, name),
      stat = statSync(path);
    if (!stat.isFile()) throw Error();
    res.writeHead(200, {
      "Content-Type": types[extname(name)] || "application/octet-stream",
      "Content-Length": stat.size,
    });
    createReadStream(path)
      .on("error", () => res.destroy())
      .pipe(res);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
server.on("error",err=>{if(err.code==="EADDRINUSE") console.log("Port 8784 is in use. Close the previous launcher or use the Python instructions in README.md");else throw err});
server.listen(8784, "127.0.0.1", () => {
  const url = "http://127.0.0.1:" + server.address().port;
  console.log(
    "Open " +
      url +
      " in a desktop browser. Keep this window open. Press Ctrl+C to stop.",
  );
  if (process.platform === "win32")
    spawn("explorer.exe", [url]).on("error", () => {});
});
