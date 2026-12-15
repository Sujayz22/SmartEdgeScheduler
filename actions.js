const k8s = require("@kubernetes/client-node");
const { loadKubeConfig } = require("./kube-config");

const PATCH_HEADERS = {
    headers: { "Content-Type": "application/merge-patch+json" }
};
const ENABLE_CLUSTER_ACTIONS = process.env.ENABLE_CLUSTER_ACTIONS === "true";
const REACTIVE_SIMULATOR = process.env.REACTIVE_SIMULATOR === "true";

function createClients() {
    if (REACTIVE_SIMULATOR) {
        return { coreApi: null, policyApi: null };
    }
    const kc = loadKubeConfig("actions");
    if (!kc) {
        return {
            coreApi: null,
            policyApi: null
        };
    }

    return {
        coreApi: kc.makeApiClient(k8s.CoreV1Api),
        policyApi: kc.makeApiClient(k8s.PolicyV1Api)
    };
}

const clients = createClients();

async function cordonNode(nodeName) {
    if (!clients.coreApi || !ENABLE_CLUSTER_ACTIONS) {
        console.log(`[actions] Cordon not sent for node ${nodeName} (cluster actions disabled)`);
        return;
    }

    await clients.coreApi.patchNode(nodeName, { spec: { unschedulable: true } }, undefined, undefined, undefined, undefined, PATCH_HEADERS);
}

async function evictPods(namespace, podName) {
    if (!clients.policyApi || !ENABLE_CLUSTER_ACTIONS) {
        console.log(`[actions] Eviction not sent for ${namespace}/${podName} (cluster actions disabled)`);
        return;
    }

    const eviction = {
        apiVersion: "policy/v1",
        kind: "Eviction",
        metadata: { name: podName, namespace }
    };

    await clients.policyApi.createNamespacedPodEviction(namespace, podName, eviction);
}

async function resizePod(podName, namespace) {
    console.log(`[actions] Simulated resize for ${namespace}/${podName}`);
}

module.exports = {
    cordonNode,
    evictPods,
    resizePod
};
