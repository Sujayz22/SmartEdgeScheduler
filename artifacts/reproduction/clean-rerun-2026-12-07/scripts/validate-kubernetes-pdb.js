const k8s = require("@kubernetes/client-node");
const { loadKubeConfig } = require("../kube-config");

const namespace = process.env.CLUSTER_VALIDATION_NAMESPACE;
const labelSelector = process.env.CLUSTER_VALIDATION_SELECTOR;

function getItems(response) {
    return response?.items || response?.body?.items || [];
}

function labelsMatchSelector(labels, selector) {
    return Object.entries(selector || {}).every(([key, value]) => labels?.[key] === value);
}

async function main() {
    if (!namespace || !labelSelector) {
        throw new Error(
            "CLUSTER_VALIDATION_NAMESPACE and CLUSTER_VALIDATION_SELECTOR are required; this preflight never targets an unscoped workload."
        );
    }

    const kc = loadKubeConfig("pdb-preflight");
    if (!kc) {
        throw new Error("No safe Kubernetes configuration is available for read-only validation.");
    }

    const coreApi = kc.makeApiClient(k8s.CoreV1Api);
    const policyApi = kc.makeApiClient(k8s.PolicyV1Api);
    const pods = getItems(await coreApi.listNamespacedPod({ namespace, labelSelector }));
    const pdbs = getItems(await policyApi.listNamespacedPodDisruptionBudget({ namespace }));
    const applicablePdbs = pdbs
        .filter((pdb) => pods.some((pod) => labelsMatchSelector(
            pod?.metadata?.labels,
            pdb?.spec?.selector?.matchLabels || {}
        )))
        .map((pdb) => ({
            name: pdb?.metadata?.name,
            disruptionsAllowed: Number(pdb?.status?.disruptionsAllowed || 0),
            currentHealthy: Number(pdb?.status?.currentHealthy || 0),
            desiredHealthy: Number(pdb?.status?.desiredHealthy || 0)
        }));

    const result = {
        mode: "read-only-pdb-preflight",
        namespace,
        labelSelector,
        targetPods: pods.map((pod) => ({
            name: pod?.metadata?.name,
            phase: pod?.status?.phase,
            ready: (pod?.status?.conditions || []).some((condition) => condition.type === "Ready" && condition.status === "True")
        })),
        applicablePdbs,
        safeToAttemptOneEviction:
            applicablePdbs.length > 0 && applicablePdbs.every((pdb) => pdb.disruptionsAllowed >= 1),
        note: "No eviction, cordon, resize, or other cluster mutation was attempted."
    };

    console.log(JSON.stringify(result, null, 2));
}

main().catch((error) => {
    console.error(`[pdb-preflight] ${error.message}`);
    process.exitCode = 1;
});
