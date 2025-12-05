const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = 3000;
const itemsFile = path.join(__dirname, "data", "items.json");

function loadItems() {
  if (!fs.existsSync(itemsFile)) {
    fs.writeFileSync(itemsFile, JSON.stringify([]));
  }
  return JSON.parse(fs.readFileSync(itemsFile));
}

function saveItems(items) {
  fs.writeFileSync(itemsFile, JSON.stringify(items, null, 2));
}

function sendJSON(res, code, obj) {
  res.writeHead(code, { "Content-Type": "application/json" });
  res.end(JSON.stringify(obj));
}

 //My server configuration
const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = url.pathname;

  server.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));


  if (pathname.endsWith(".html") || pathname === "/") {
    const file = pathname === "/" ? "index.html" : pathname.substring(1);
    const filePath = path.join(__dirname, "public", file);

    fs.readFile(filePath, (err, data) => {
      if (err) {
        const notFound = path.join(__dirname, "public", "404.html");
        res.writeHead(404, { "Content-Type": "text/html" });
        return res.end(fs.readFileSync(notFound));
      }
      res.writeHead(200, { "Content-Type": "text/html" });
      res.end(data);
    });
    return;
  }


  // My API routes
  if (req.method === "GET" && pathname === "/api/items") {
    return sendJSON(res, 200, { items: loadItems() });
  }

  if (req.method === "GET" && pathname.startsWith("/api/items/")) {
    const id = pathname.split("/")[3];
    const items = loadItems();
    const item = items.find((i) => i.id === id);
    return item
      ? sendJSON(res, 200, { item })
      : sendJSON(res, 404, { message: "Item not found" });
  }

  // CREATE item
  if (req.method === "POST" && pathname === "/api/items") {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      const data = JSON.parse(body);
      const items = loadItems();

      const newItem = {
        id: Date.now().toString(),
        name: data.name,
        price: data.price,
        size: data.size,
      };

      items.push(newItem);
      saveItems(items);

      return sendJSON(res, 201, { item: newItem });
    });
    return;
  }

  // UPDATE item
  if (req.method === "PUT" && pathname.startsWith("/api/items/")) {
    const id = pathname.split("/")[3];
    let body = "";

    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      const data = JSON.parse(body);
      const items = loadItems();
      const index = items.findIndex((i) => i.id === id);

      if (index === -1) return sendJSON(res, 404, { message: "Item not found" });

      items[index] = { ...items[index], ...data };
      saveItems(items);

      return sendJSON(res, 200, { item: items[index] });
    });
    return;
  }

  // DELETE item
  if (req.method === "DELETE" && pathname.startsWith("/api/items/")) {
    const id = pathname.split("/")[3];
    const items = loadItems();
    const newItems = items.filter((i) => i.id !== id);

    if (newItems.length === items.length)
      return sendJSON(res, 404, { message: "Item not found" });

    saveItems(newItems);

    return sendJSON(res, 200, { message: "Item deleted" });
  }

    // Fallback for unknown routes
  sendJSON(res, 404, { message: "Route not found" });
});


