const http = require("node:http");
const os = require("node:os");
const { URL } = require("node:url");

const PORT = Number(process.env.PORT || 8081);

function burnCpuMs(ms) {
    const clamped = Math.max(0, Math.min(500, ms));
    const end = process.hrtime.bigint() + BigInt(Math.round(clamped * 1e6));
    let acc = 0;
    while (process.hrtime.bigint() < end) {
        acc = (acc + 1) % 1000003;
    }
    return acc;
}

const server = http.createServer((req, res) => {
    const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    if (url.pathname === "/healthz") {
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify({ ok: true, pod: os.hostname(), node: process.env.NODE_NAME || "unknown" }));
        return;
    }
    if (url.pathname === "/work") {
        const start = process.hrtime.bigint();
        const workMs = Number(url.searchParams.get("ms") || 10);
        const acc = burnCpuMs(Number.isFinite(workMs) ? workMs : 10);
        const elapsedMs = Number(process.hrtime.bigint() - start) / 1e6;
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify({
            ok: true,
            pod: os.hostname(),
            node: process.env.NODE_NAME || "unknown",
            workMs,
            elapsedMs: Number(elapsedMs.toFixed(3)),
            acc
        }));
        return;
    }
    res.writeHead(404, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: "not found" }));
});

server.listen(PORT, "0.0.0.0", () => {
    console.log(`[http-workload] listening on ${PORT} node=${process.env.NODE_NAME || "unknown"}`);
});
