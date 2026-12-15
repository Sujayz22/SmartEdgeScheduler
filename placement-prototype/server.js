const http = require("node:http");
const fs = require("node:fs");
const https = require("node:https");
const { URL } = require("node:url");
const { scoreCandidates, TARGET_NODE_ANNOTATION } = require("./scoring");

const PORT = Number(process.env.PORT || 8080);
const TOKEN = process.env.SMARTEDGE_PLANNER_TOKEN;
const MAX_BODY_BYTES = 1024 * 1024;
const INTENT_GROUP = "scheduling.smartedge.io";
const INTENT_VERSION = "v1alpha1";
const INTENT_PLURAL = "placementintents";
const SERVICE_ACCOUNT_TOKEN = "/var/run/secrets/kubernetes.io/serviceaccount/token";
const SERVICE_ACCOUNT_CA = "/var/run/secrets/kubernetes.io/serviceaccount/ca.crt";

function sendJson(response, status, body) {
    response.writeHead(status, { "content-type": "application/json" });
    response.end(JSON.stringify(body));
}

async function readJson(request) {
    const chunks = [];
    let bytes = 0;
    for await (const chunk of request) {
        bytes += chunk.length;
        if (bytes > MAX_BODY_BYTES) throw Object.assign(new Error("request body too large"), { status: 413 });
        chunks.push(chunk);
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

function ownerReference(pod) {
    const owners = pod?.metadata?.ownerReferences || pod?.Metadata?.ownerReferences || [];
    return owners.find((owner) => owner.controller) || owners[0] || null;
}

function placementIntentName(ownerUid) {
    return `pi-${String(ownerUid).toLowerCase().replace(/[^a-z0-9.-]/g, "-")}`;
}

function requestKubernetes(method, requestPath, body) {
    const token = fs.readFileSync(SERVICE_ACCOUNT_TOKEN, "utf8").trim();
    const ca = fs.readFileSync(SERVICE_ACCOUNT_CA);
    const hostname = "kubernetes.default.svc";
    const port = Number(process.env.KUBERNETES_SERVICE_PORT_HTTPS || 443);
    const payload = body === undefined ? null : Buffer.from(JSON.stringify(body));

    return new Promise((resolve, reject) => {
        const request = https.request({
            hostname,
            port,
            path: requestPath,
            method,
            ca,
            headers: {
                authorization: `Bearer ${token}`,
                ...(payload ? { "content-type": "application/json", "content-length": payload.length } : {})
            }
        }, (response) => {
            const chunks = [];
            response.on("data", (chunk) => chunks.push(chunk));
            response.on("end", () => {
                const text = Buffer.concat(chunks).toString("utf8");
                let parsed = null;
                try { parsed = text ? JSON.parse(text) : null; } catch { /* retain API body text */ }
                if (response.statusCode === 404) return resolve(null);
                if (response.statusCode < 200 || response.statusCode >= 300) {
                    return reject(new Error(`Kubernetes intent API returned ${response.statusCode}: ${parsed?.message || text}`));
                }
                resolve(parsed);
            });
        });
        request.setTimeout(2000, () => request.destroy(new Error("Kubernetes intent lookup timed out")));
        request.on("error", reject);
        if (payload) request.write(payload);
        request.end();
    });
}

async function getPlacementIntent(namespace, ownerUid) {
    const name = placementIntentName(ownerUid);
    const path = `/apis/${INTENT_GROUP}/${INTENT_VERSION}/namespaces/${encodeURIComponent(namespace)}/${INTENT_PLURAL}/${encodeURIComponent(name)}`;
    return requestKubernetes("GET", path);
}

async function schedulerFilter(args) {
    const pod = args?.pod || args?.Pod;
    const nodeList = args?.nodes || args?.Nodes;
    const annotations = pod?.metadata?.annotations || pod?.Metadata?.annotations || {};
    const items = nodeList?.items || nodeList?.Items || [];
    let target = annotations[TARGET_NODE_ANNOTATION];
    let intent = null;
    if (!target) {
        const owner = ownerReference(pod);
        const namespace = pod?.metadata?.namespace || pod?.Metadata?.namespace;
        if (owner?.uid && namespace) {
            intent = await getPlacementIntent(namespace, owner.uid);
            if (intent) {
                if (intent.spec?.ownerUID !== owner.uid) throw new Error("placement intent owner UID mismatch");
                if (Date.parse(intent.spec?.expiresAt || "") <= Date.now()) throw new Error("placement intent expired; controller recovery is required");
                target = intent.spec?.targetNode;
            }
        }
    }

    // New Pods with no active move intent use the native scheduler's regular
    // scoring after its built-in Filter plugins. A live move intent, however,
    // restricts this replacement to the exact target chosen by the controller.
    if (!target) {
        console.log(`[placement-extender] pass-through ${pod?.metadata?.namespace || "?"}/${pod?.metadata?.name || "?"}: no placement intent`);
        return {
            nodes: { apiVersion: "v1", kind: "NodeList", metadata: nodeList?.metadata || nodeList?.Metadata || {}, items },
            failedNodes: {},
            failedAndUnresolvableNodes: {},
            error: ""
        };
    }

    const candidates = items.filter((node) => node?.metadata?.name === target);
    const failedNodes = {};
    for (const node of items) {
        const name = node?.metadata?.name;
        if (name && name !== target) failedNodes[name] = target
            ? `controller selected ${target}`
            : "SmartEdge-managed Pod has no controller-selected target node";
    }
    if (target && candidates.length === 0) {
        failedNodes[target] = "controller-selected target is not in the scheduler's feasible node set";
    }
    console.log(`[placement-extender] filter ${pod?.metadata?.namespace || pod?.Metadata?.namespace || "?"}/${pod?.metadata?.name || pod?.Metadata?.name || "?"} source=${intent ? "owner-intent" : "pod-annotation"} target=${target} candidates=${items.map((node) => node?.metadata?.name || node?.Metadata?.name).filter(Boolean).join(",")} kept=${candidates.map((node) => node?.metadata?.name || node?.Metadata?.name).filter(Boolean).join(",") || "<none>"}`);
    return {
        nodes: { apiVersion: "v1", kind: "NodeList", metadata: nodeList?.metadata || nodeList?.Metadata || {}, items: candidates },
        failedNodes,
        failedAndUnresolvableNodes: target && candidates.length === 0 ? { [target]: "selected destination is infeasible or unavailable" } : {},
        error: ""
    };
}

const server = http.createServer(async (request, response) => {
    try {
        if (request.method === "GET" && request.url === "/healthz") {
            return sendJson(response, 200, { ok: true });
        }

        if (request.method === "POST" && request.url === "/filter") {
            const result = await schedulerFilter(await readJson(request));
            return sendJson(response, 200, result);
        }

        if (request.method === "POST" && request.url === "/v1/plan") {
            if (TOKEN && request.headers.authorization !== `Bearer ${TOKEN}`) {
                return sendJson(response, 401, { error: "unauthorized" });
            }
            const body = await readJson(request);
            if (!body?.pod || !Array.isArray(body?.candidates)) {
                return sendJson(response, 400, { error: "expected pod and candidates[]" });
            }
            const result = scoreCandidates(body.pod, body.candidates, body.weights);
            if (!result.ranked.length) return sendJson(response, 422, { error: "no feasible destination", requested: result.requested });
            const selected = result.ranked[0];
            return sendJson(response, 200, {
                targetNode: selected.node,
                annotation: TARGET_NODE_ANNOTATION,
                score: selected.score,
                ranked: result.ranked,
                requested: result.requested
            });
        }

        return sendJson(response, 404, { error: "not found" });
    } catch (error) {
        return sendJson(response, error.status || 400, { error: error.message || "bad request" });
    }
});

server.listen(PORT, "0.0.0.0", () => console.log(`[placement-extender] listening on ${PORT}`));
