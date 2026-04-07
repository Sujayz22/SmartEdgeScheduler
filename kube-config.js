const k8s = require("@kubernetes/client-node");

const ALLOW_INSECURE_HTTP_KUBE_API = process.env.ALLOW_INSECURE_HTTP_KUBE_API === "true";

function loadKubeConfig(label) {
    try {
        const kc = new k8s.KubeConfig();
        kc.loadFromDefault();

        const cluster = typeof kc.getCurrentCluster === "function" ? kc.getCurrentCluster() : null;
        const server = cluster?.server;
        if (typeof server === "string" && server.startsWith("http:")) {
            if (ALLOW_INSECURE_HTTP_KUBE_API) {
                cluster.skipTLSVerify = true;
                console.warn(
                    `[${label}] Using insecure HTTP Kubernetes API at ${server} because ALLOW_INSECURE_HTTP_KUBE_API=true`
                );
            } else {
                console.warn(
                    `[${label}] Disabling Kubernetes API integration for insecure HTTP cluster ${server}. Set ALLOW_INSECURE_HTTP_KUBE_API=true to opt in.`
                );
                return null;
            }
        }

        return kc;
    } catch (error) {
        console.warn(`[${label}] Kubernetes client unavailable: ${error.message}`);
        return null;
    }
}

module.exports = {
    loadKubeConfig
};
