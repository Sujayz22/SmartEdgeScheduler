const k8s = require("@kubernetes/client-node");

const PATCH_HEADERS = {
    headers: { "Content-Type": "application/merge-patch+json" }
};

function createClients() {
    try {
        const kc = new k8s.KubeConfig();
        kc.loadFromDefault();

        return {
            coreApi: kc.makeApiClient(k8s.CoreV1Api),
            policyApi: kc.makeApiClient(k8s.PolicyV1Api)
        };
    } catch (error) {
        console.warn(`[actions] Kubernetes client unavailable: ${error.message}`);
        return {
            coreApi: null,
            policyApi: null
        };
    }
}

const clients = createClients();

async function cordonNode(nodeName) {
    if (!clients.coreApi) {
        console.log(`[actions] Simulated cordon for node ${nodeName}`);
        return;
    }

    await clients.coreApi.patchNode(nodeName, { spec: { unschedulable: true } }, undefined, undefined, undefined, undefined, PATCH_HEADERS);
}

async function evictPods(namespace, podName) {
    if (!clients.policyApi) {
        console.log(`[actions] Simulated eviction for ${namespace}/${podName}`);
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
