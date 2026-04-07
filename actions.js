const k8s = require("@kubernetes/client-node");
const { loadKubeConfig } = require("./kube-config");

const PATCH_HEADERS = {
    headers: { "Content-Type": "application/merge-patch+json" }
};

function createClients() {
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
