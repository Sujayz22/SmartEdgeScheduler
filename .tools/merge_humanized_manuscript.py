from __future__ import annotations

from collections import Counter
from pathlib import Path
import re
import sys


ROOT = Path(__file__).resolve().parents[1]
TEX = ROOT / "artifacts" / "IEEE_PAPER.tex"
HANDOFF = ROOT / "artifacts" / "MANUSCRIPT_TEXT_FOR_HUMANIZATION.md"
PREVIEW = ROOT / ".tools" / "IEEE_PAPER_HUMANIZED_PREVIEW.tex"
BIB = ROOT / "artifacts" / "IEEE_REFERENCES.bib"


def brace_end(text: str, start: int) -> int:
    depth = 0
    for i in range(start, len(text)):
        if text[i] == "{":
            depth += 1
        elif text[i] == "}":
            depth -= 1
            if depth == 0:
                return i
    raise ValueError("Unbalanced braces in LaTeX source")


def clean_for_match(text: str) -> str:
    text = re.sub(r"(?<!\\)%[^\n]*", "", text)
    text = re.sub(r"\\cite\s*\{([^}]+)\}", lambda m: "{{CITE:" + ",".join(x.strip() for x in m.group(1).split(",")) + "}}", text)
    text = re.sub(r"\\(?:ref|eqref)\s*\{([^}]+)\}", r"{{REF:\1}}", text)
    for cmd in ("texttt", "textit", "textbf", "emph", "mathrm", "text"):
        pattern = re.compile(r"\\" + cmd + r"\s*\{")
        while m := pattern.search(text):
            end = brace_end(text, m.end() - 1)
            text = text[:m.start()] + text[m.end():end] + text[end + 1:]
    text = text.replace(r"\%", "%").replace(r"\&", "&").replace(r"\_", "_")
    text = text.replace("``", "“").replace("''", "”")
    text = re.sub(r"\\(?:,|;|:|!)", "", text)
    text = re.sub(r"\\(?:quad|qquad|enspace|newline|par)\b", " ", text)
    text = re.sub(r"\\\\", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


def get_human_blocks(text: str) -> dict[str, str]:
    blocks = {}
    for match in re.finditer(r"<!-- TEXT: ([^>]+) -->(.*?)(?=<!-- (?:TEXT:|END:)|\Z)", text, re.S):
        key, value = match.group(1), match.group(2).strip()
        if key in blocks:
            raise ValueError(f"Duplicate text marker: {key}")
        blocks[key] = value
    return blocks


def display_text(kind: str, raw: str) -> str:
    label = re.search(r"\\label\{([^}]+)\}", raw)
    caption_match = re.search(r"\\caption\s*\{", raw)
    caption = ""
    if caption_match:
        start = caption_match.end() - 1
        caption = clean_for_match(raw[start + 1:brace_end(raw, start)])
    ref = label.group(1) if label else "unlabeled"
    if kind.startswith("figure"):
        return f"**Figure caption ({ref}; preserve the figure itself):** {caption}"
    if kind.startswith("table"):
        return f"**Table ({ref}; preserve its data and layout):** {caption}"
    return "**Equations (preserve unchanged in the LaTeX source).**"


def source_items(source: str) -> tuple[dict[str, tuple[int, int, str, str]], tuple[int, int], tuple[int, int]]:
    items: dict[str, tuple[int, int, str, str]] = {}
    abstract = re.search(r"\\begin\{abstract\}(.*?)\\end\{abstract\}", source, re.S)
    bib_start = source.index("\\bibliographystyle")
    if not abstract:
        raise ValueError("No abstract environment")
    abstract_start, abstract_end = abstract.span(1)
    items["abstract-01"] = (abstract_start, abstract_end, abstract.group(1), "prose")

    body_start = abstract.end()
    body = source[body_start:bib_start]
    heading_re = re.compile(r"\\(subsection|section)\*?\{([^}]+)\}")
    headings = list(heading_re.finditer(body))
    display_re = re.compile(r"\\begin\{(figure\*?|table\*?|align)\}.*?\\end\{\1\}", re.S)

    def add_plain(tag: str, chunk: str, base: int, count: int) -> int:
        for para in re.finditer(r"\S[\s\S]*?(?=\n[ \t]*\n|\Z)", chunk):
            raw = para.group(0).rstrip()
            if not raw.strip():
                continue
            raw_start = para.start()
            key = f"{tag}-{count + 1:02d}"
            items[key] = (base + raw_start, base + raw_start + len(raw), raw, "prose")
            count += 1
        return count

    for idx, head in enumerate(headings):
        raw_heading = head.group(2).strip()
        tag = re.sub(r"[^a-z0-9]+", "-", raw_heading.lower()).strip("-")
        seg_start = body_start + head.end()
        seg_end = body_start + (headings[idx + 1].start() if idx + 1 < len(headings) else len(body))
        segment = source[seg_start:seg_end]
        count = 0
        cursor = 0
        for disp in display_re.finditer(segment):
            count = add_plain(tag, segment[cursor:disp.start()], seg_start + cursor, count)
            env = disp.group(1)
            key = f"{tag}-{count + 1:02d}"
            raw = disp.group(0)
            items[key] = (seg_start + disp.start(), seg_start + disp.end(), raw, env)
            count += 1
            cursor = disp.end()
        add_plain(tag, segment[cursor:], seg_start + cursor, count)

    title = re.search(r"\\title\{", source)
    if not title:
        raise ValueError("No title")
    title_start = title.end() - 1
    title_span = (title_start + 1, brace_end(source, title_start))

    # The handoff replaces the one source paragraph with two clean repository-statement blocks.
    da = re.search(r"\\section\*?\{Data and Figure Availability\}(.*?)\\bibliographystyle", source, re.S)
    if not da:
        raise ValueError("No data-availability section")
    da_body = da.group(1)
    da_paras = list(re.finditer(r"\S[\s\S]*?(?=\n[ \t]*\n|\Z)", da_body))
    if not da_paras:
        raise ValueError("No data-availability paragraph")
    da_start = source.index(da_body) + da_paras[0].start()
    da_end = source.index(da_body) + da_paras[-1].end()
    return items, title_span, (da_start, da_end)


def to_tex(text: str, valid_cites: set[str]) -> str:
    text = text.strip()
    text = text.replace(r"\texttt{artifacts/sensitivity/assumption-sensitivity.md}", "<PLACEHOLDER:Supplementary material: sensitivity results; public URL or DOI to be added>")
    text = text.replace(r"\texttt{artifacts/REPRODUCIBILITY.md}", "<PLACEHOLDER:Supplementary material: reproduction protocol; public URL or DOI to be added>")
    # Captions are extracted from the marked caption block while preserving the surrounding float.
    caption = re.fullmatch(r"\*\*Figure caption \([^;]+; preserve the figure itself\):\*\*\s*(.*)", text, re.S)
    table = re.fullmatch(r"\*\*Table \([^;]+; preserve its data and layout\):\*\*\s*(.*)", text, re.S)
    if caption:
        text = caption.group(1)
    elif table:
        text = table.group(1)
    else:
        text = text.replace("**", "")

    cite_re = re.compile(r"\{\{CITE:([^}]+)\}\}")
    def cite_sub(m: re.Match) -> str:
        keys = [k.strip() for k in m.group(1).split(",")]
        unknown = [k for k in keys if k not in valid_cites]
        if unknown:
            raise ValueError(f"Unknown bibliography keys: {unknown}")
        prefix = " " if m.start() and text[m.start() - 1].isalnum() else ""
        return prefix + r"\cite{" + ",".join(keys) + "}"
    text = cite_re.sub(cite_sub, text)
    text = re.sub(r"\{\{REF:([^}]+)\}\}", r"\\ref{\1}", text)
    text = re.sub(r"https://github\.com/Sujayz22/SmartEdgeScheduler\.?", lambda m: r"\url{https://github.com/Sujayz22/SmartEdgeScheduler}" + ("." if m.group(0).endswith(".") else ""), text)

    placeholder_map = {
        "SUPPLEMENT: literature-search protocol and evidence map; add public URL or DOI": "Supplementary material: literature-search protocol and evidence map; public URL or DOI to be added",
        "SUPPLEMENT: reproducibility protocol; add public URL or DOI": "Supplementary material: reproduction protocol; public URL or DOI to be added",
        "PUBLIC REPOSITORY OR SUPPLEMENT LINK TO BE ADDED": "Public repository or supplementary-material link to be added",
        "PUBLIC REPOSITORY URL OR DOI TO BE ADDED BEFORE SUBMISSION": "Public repository URL or DOI to be added before submission",
        "SUPPLEMENTARY MATERIAL URL OR DOI TO BE ADDED BEFORE SUBMISSION": "Supplementary-material URL or DOI to be added before submission",
    }
    for key, value in placeholder_map.items():
        text = text.replace("[[" + key + "]]", "<PLACEHOLDER:" + value + ">")
    text = text.replace("artifacts/sensitivity/assumption-sensitivity.md", "<PLACEHOLDER:Supplementary material: sensitivity results; public URL or DOI to be added>")
    text = text.replace("artifacts/REPRODUCIBILITY.md", "<PLACEHOLDER:Supplementary material: reproduction protocol; public URL or DOI to be added>")
    text = text.replace("artifacts/LITERATURE_REVIEW.md", "<PLACEHOLDER:Supplementary material: literature-search protocol; public URL or DOI to be added>")
    text = re.sub(r"scripts/[A-Za-z0-9_.-]+", "<PLACEHOLDER:Public repository link for source code to be added>", text)
    text = re.sub(r"(?:data/normalized/|k8s/)[A-Za-z0-9_./*-]+", "<PLACEHOLDER:Public repository link for reproduction materials to be added>", text)
    text = text.replace("Add the versioned public archive link here before submission.", "")
    text = text.replace("Keep the CODEF dataset citation in the references.", "The CODEF dataset is cited in the references.")
    text = text.replace("the original study, predictor-only ablation, and migration-stress experiment remain in their ieee-final-* directories", "the original study, predictor-only ablation, and migration-stress materials are included in the public archive")

    # Retain inline math; escape TeX specials in prose only.
    parts = re.split(r"(\$[^$]+\$)", text)
    for i in range(0, len(parts), 2):
        prose = parts[i]
        prose = re.sub(r"`([^`]+)`", lambda m: r"\texttt{" + m.group(1) + "}", prose)
        prose = prose.replace("%", r"\%").replace("&", r"\&").replace("_", r"\_").replace("#", r"\#")
        parts[i] = prose
    text = "".join(parts)
    text = re.sub(r"<PLACEHOLDER:([^>]+)>", lambda m: r"\emph{[" + m.group(1) + "]}", text)
    return text


def main() -> None:
    source = TEX.read_text(encoding="utf-8")
    handoff = HANDOFF.read_text(encoding="utf-8")
    human = get_human_blocks(handoff)
    bib = BIB.read_text(encoding="utf-8")
    valid_cites = set(re.findall(r"^\s*@\w+\s*\{\s*([^,]+),", bib, re.M))
    items, title_span, da_span = source_items(source)

    unexpected = sorted(set(human) - set(items) - {"data-and-figure-availability-02"})
    if unexpected:
        raise ValueError(f"Unexpected or unmapped text markers: {unexpected}")
    missing = sorted(set(items) - set(human))
    if missing:
        raise ValueError(f"Missing humanization text markers: {missing}")

    # Recover a clear copy/paste collision and an accidentally truncated safety paragraph.
    overrides = {
        "paired-predictor-only-ablation-01": clean_for_match(items["paired-predictor-only-ablation-01"][2]),
        "acknowledgment-01": "Some parts of the prototype and the code used in the experiments described in the System and Methods sections were produced with the assistance of OpenAI Codex (GPT-6), and the reproducibility and validation-limitations statements were edited with its assistance. It did not generate study data or experimental results. The authors reviewed the code and manuscript and take responsibility for the work. Funding and other acknowledgments: [to be confirmed by the authors].",
        "limitations-and-validation-gaps-02": clean_for_match(items["limitations-and-validation-gaps-02"][2]),
        "limitations-and-validation-gaps-05": "We generated versioned 200-tick exogenous traces for 20 seed labels under normal and migration-stress profiles. A paired sensitivity matrix replays those signals for both policies while varying selected action-effect, intervention-cost, and battery-drain assumptions. This makes comparison inputs independently inspectable and separates trace variation from policy feedback. It improves reproducibility but does not validate the simulator. Full sensitivity results and reproduction commands will be provided in supplementary material or a public repository. Independent execution on a second machine remains outstanding.",
        "abstract-01": "Predictive controllers for edge workloads should be evaluated together with their interventions, because actions may change subsequent observations. We evaluate a lightweight predictor--controller prototype in a seeded reactive simulator, reporting forecast error, intervention cost, action-stratified error, and modeled battery and thermal indicators. In a fresh 20-seed paired replication of 200 ticks per run, the LSTM/DQN-style configuration achieved mean MAE of 7.0608 versus 8.1894 CPU percentage points and RMSE of 8.8565 versus 10.1789 for a moving-average/heuristic baseline. MAE was lower in all 20 pairs (two-sided exact sign test $p=0.000002$; paired improvement 1.1286 points, 95% $t$ interval 0.8949--1.3624); mean intervention cost was 5.2 versus 17.0 units. Across eight ten-seed saved-trace sensitivity conditions, MAE was lower in all pairs, with mean improvements of 0.81--4.89 points; stress cases showed higher disruption cost and modeled battery or thermal events. Exploratory controls showed tradeoffs between MAE, the repository-defined safety score, and intervention cost. One seven-hour CODEF worker trace is described but not used to evaluate the controller. These results are conditional on a hand-specified simulator and establish no production benefit, multi-node scheduling performance, or system-level safety.",
        "introduction-01": "Kubernetes scheduling research covers initial placement, capacity adjustment, and rescheduling of running workloads. The native kube-scheduler selects a node for a newly created unscheduled Pod, while the Scheduling Framework provides plugin extension points for changing or scoring placement decisions {{CITE:kubernetesScheduler,kubernetesFramework}}. Repeatedly evicting running Pods is operationally closer to the Kubernetes Descheduler, whose policy plugins select workloads for eviction and impose configurable limits {{CITE:descheduler}}. Pod Disruption Budgets (PDBs) constrain voluntary disruptions through the Eviction API {{CITE:pdb}}. These distinctions matter: an edge controller that repeatedly observes and acts on running workloads is not a replacement for kube-scheduler.",
        "introduction-02": "Learning-based scheduling is already an active area. EdgeTimer combines hierarchical safe multi-agent deep reinforcement learning with adaptive decision timescales and evaluates Kubernetes scheduling rules using production traces {{CITE:edgetimer}}. EPRS reports a reinforcement-learning scheduler evaluated on a Kubernetes edge cluster using multidimensional resource signals {{CITE:eprs}}. KMPS combines learning-based scheduling and orchestration for Kubernetes edge-cloud systems and reports evaluation with real workloads {{CITE:kmps}}. These studies make broad claims such as “the first safe reinforcement-learning scheduler for Kubernetes edge clusters” untenable. Safe reinforcement learning also has established constrained-policy formulations; for example, Constrained Policy Optimization treats constraints separately from reward shaping {{CITE:cpo}}.",
        "introduction-03": "A recent review surveys Kubernetes scheduling from cloud to edge {{CITE:kubernetesSurvey}}. Our search is a structured rapid scoping search, not a systematic review; its protocol and limits are provided in [[SUPPLEMENT: literature-search protocol and evidence map; add public URL or DOI]]. It identified K8sSim, which compares simulator results with real-cluster outcomes using Alibaba traces {{CITE:k8ssim}}; Kinitos, which evaluates network-aware scheduling and descheduling on an ARM64 testbed {{CITE:kinitos}}; and CosmoSpan, which evaluates edge-cloud scheduling and rescheduling in simulation and validates one scenario on a physical multi-cluster deployment {{CITE:cosmospan}}. These precedents caution against broad novelty and simulator-fidelity claims. Our narrower question is how forecast error, intervention cost, and modeled state indicators vary when actions change later telemetry under this prototype's specified model. Action-conditioned time-series research distinguishes factual forecast accuracy, intervention fidelity, and decision quality {{CITE:acttime}}. This study measures realized post-action error but does not condition its predictor on actions or estimate counterfactual outcomes.",
        "related-work-and-gap-analysis-01": "Kubernetes provides mechanisms for scheduling and descheduling. Plugins such as Trimaran use utilization measurements to influence node scoring at placement time {{CITE:trimaran}}. The Descheduler supports later rebalancing through eviction policies and configurable limits {{CITE:descheduler}}, while PDBs protect availability during voluntary disruptions through the Eviction API {{CITE:pdb}}. We do not claim that Kubernetes lacks these controls. This study instead reports a closed-loop evaluation of repeated actions and their effects on subsequent measurements.",
        "related-work-and-gap-analysis-02": "Prior learning-based systems already occupy much of the edge-scheduling space. EdgeTimer evaluates safe multi-agent control and adaptive timescales using production traces {{CITE:edgetimer}}. EPRS reports a Raspberry Pi 5 Kubernetes edge-cluster implementation {{CITE:eprs}}, while KMPS addresses cross-cluster coordination {{CITE:kmps}}. Kinitos and CosmoSpan also report testbed-based evaluations of Kubernetes scheduling and rescheduling {{CITE:kinitos,cosmospan}}. Their objectives differ from this prototype, but they show that reinforcement learning, edge integration, and descheduling are not novel in isolation. Our structured search is not exhaustive and cannot establish that this precise combination is novel.",
        "related-work-and-gap-analysis-03": "The limited contribution of this study is an empirical report of forecast error, intervention frequency and cost, modeled battery and thermal indicators, and post-action error for one compact policy package in a simulator. We do not claim that prior work omits these measures. Our post-action errors describe realized observations; they do not estimate outcomes under alternative actions {{CITE:acttime}}.",
        "prototype-01": "The system uses a ten-sample CPU history and forms the state $s_t=[u_t,\\hat{u}_t,b_t,T_t]$, where $u_t$ is mean simulated Pod CPU utilization, $\\hat{u}_t$ is predicted utilization, $b_t$ is simulated battery level, and $T_t$ is simulated temperature. The predictor has a single 32-unit LSTM layer followed by a dense output layer. Inputs are scaled to $[0,1]$, and predictions blend the model output with a moving-average fallback. The LSTM is updated online using a bounded replay buffer and sampled batch; the moving average is used for the first six observations while data accumulate.",
        "reactive-simulator-and-actions-01": "The CPU simulator generates three Pod-level utilization series from seeded stochastic signals with sinusoidal variation and occasional load spikes. In reactive mode, resize subtracts 15 CPU percentage points for about four ticks and reduces modeled battery by two percentage points. Migration creates a one-tick CPU spike, then subtracts 25 points for about six ticks, reduces modeled battery by five points, and raises modeled temperature by five degrees. Modeled battery drains with CPU load and recharges slowly under low load; modeled temperature rises with sustained CPU load and cools toward ambient temperature. These are simulator rules, not measurements calibrated to an edge device.",
        "experimental-protocol-02": "Workload innovations, policy exploration, and predictor replay sampling use separate pseudorandom streams. Paired variants receive the same exogenous workload innovations, and LSTM variants receive the same replay-sampling sequence. In reactive mode, realized CPU observations can diverge because interventions change the simulated system state; pairing controls exogenous randomness without forcing identical outcomes. The replication seed set and 200-tick horizon were selected during manuscript preparation and were not prospectively preregistered. The two additional policy-control comparisons are exploratory, use ten seed pairs, and have no multiplicity adjustment.",
        "experimental-protocol-03": "For simulator-assumption sensitivity, we saved the three pre-action CPU inputs for every tick, seed, and profile. Main and baseline variants replay the same trace while their actions affect later observations. The matrix uses ten shared seeds in each of two profiles (normal and migration stress) and varies one assumption family at a time: halving both action effect and duration; increasing modeled action battery costs and the migration temperature surcharge by 50%; or doubling CPU-driven battery drain. The base setting provides a replay check. These selected perturbations probe sensitivity to model choices; they are not calibration intervals. The matrix does not vary continuous temperature gain. Commands, inputs, and outputs are available in [[SUPPLEMENT: reproducibility protocol; add public URL or DOI]].",
        "outcomes-and-analysis-03": "Secondary outcomes are intervention cost, disruption cost, false-intervention count, the repository-defined safety score, battery-critical ticks, battery-depletion ticks, and thermal-violation ticks. Intervention costs are one unit per resize and three per migration; disruption costs are one and five units, respectively. The safety score is $100-100P/N$, where $P$ is twice the battery-critical count plus ten times battery-depletion ticks, three times thermal-violation ticks, and false interventions; $N$ is run length. This constructed metric is not a probability of safe operation.",
        "outcomes-and-analysis-04": "Action-aware analysis separates observations into normal periods and the three ticks after the most recent intervention. It measures error on realized post-action observations, not counterfactual outcomes. The seed is the unit of analysis. The primary contrast is the paired run-level MAE difference; we report a paired-$t$ 95% confidence interval and a two-sided exact sign test. The interval is recomputed by [[PUBLIC REPOSITORY OR SUPPLEMENT LINK TO BE ADDED]]. The hypothesis and seed set were not prospectively registered. MAE is the primary outcome; RMSE and control metrics are secondary and descriptive.",
        "post-action-error-01": "In the fresh-seed replication, mean per-run normal-period MAE was 6.9241 for the full configuration and 7.9258 for the baseline. In the three-tick post-action window, mean per-run MAE was 8.8229 and 8.9740; the pooled buckets contained 300 and 1,014 observations. Differences in action-window error across the original and replication protocols depend on policy and seed set; they are descriptive, not causal estimates of intervention effects. Only two and one migrations occurred in the replication, too few for migration-specific inference.",
        "exploratory-policy-controls-01": "On the first ten seeds of the replication, the full configuration had lower MAE than both additional controls in every paired run. Against the threshold-based HPA-like policy, MAE was 7.1514 for the full configuration and 8.1254 for the control (mean paired improvement 0.9740 points, 95% CI 0.6023--1.3458; exact sign-test $p=0.001953$). Against the no-action policy, MAE was 7.1514 versus 8.2917 (improvement 1.1404 points, 95% CI 0.8475--1.4332; $p=0.001953$). These are post-hoc checks on a shared ten-seed subset, not independent confirmatory tests.",
        "paired-predictor-only-ablation-01": "The full configuration is compared with an LSTM predictor paired with the heuristic policy on the same ten seeds and workload innovations. Mean MAE was 7.2094 (SD 0.4057) for the full configuration and 7.6463 (SD 0.4410) for predictor-only control. The paired improvement was 0.4369 points (95% CI 0.1300--0.7439; exact two-sided sign-test $p=0.021484$), with nine of ten MAE wins. RMSE was 8.9516 versus 9.5448, lower in all ten pairs. Mean intervention cost was 6.5 versus 17.6 units. This is an incremental package comparison within the simulator; it does not isolate the Q-network or establish external validity.",
        "sensitivity-to-simulator-assumptions-01": "With identical exogenous inputs, the full configuration had lower MAE in all ten paired seeds for every tested profile and assumption combination. Mean paired improvement ranged from 0.8107 to 4.8863 CPU percentage points; the unadjusted exact sign-test value for each row was $p=0.001953$. The improvement persisted when action effect and duration were halved. Changing action costs did not change normal-profile MAE because the realized action policy was unchanged, but it affected intervention-cost and battery/thermal accounting. Table~{{REF:tab:sensitivity}} reports the paired error contrast and selected modeled outcomes.",
        "codef-worker-trace-characterization-01": "To characterize an external workload without treating correlated time points as independent runs, we imported the detailed Experiment 3 CPU and memory exports from CODEF {{CITE:codefDataset}}. Seven timestamp-aligned one-hour segments were combined into one worker-level series with 5,040 unique samples, primarily at five-second intervals with one ten-second gap. CPU utilization was calculated as $100\\% - Idle$, and memory utilization as $Used/Total$. CPU mean, median, 95th percentile, and maximum were 30.97%, 13.90%, 92.05%, and 99.95%, respectively; 14.48% of samples were at or above 80% CPU. Memory mean, 95th percentile, and maximum were 38.00%, 39.11%, and 41.47%, with no samples at or above 70%. This single controlled-experiment worker trace shows substantial CPU variation alongside comparatively stable memory use. The exports lack verified worker identity and CPU core capacity, so they do not support analysis of placement, migration, or scheduler benefit and are not pooled with simulator results.",
        "discussion-01": "In this simulator, the fresh 20-seed paired replication found lower forecast error and intervention cost for the full package than for the heuristic/moving-average baseline. On the shared ten-seed control subset, the full package also had lower MAE than threshold-based and no-action controls, but the controls had a slightly higher constructed safety score and no-action had the lowest intervention cost. The predictor-only ablation favored the full package in nine of ten pairs but does not isolate individual components. In the five-seed stress profile, the full configuration had fewer battery-critical ticks but higher disruption cost and more simulated migrations. Results vary by metric and workload; no single constructed score should replace separate reporting.",
        "discussion-02": "The full-versus-baseline result compares packages. The paired predictor-only ablation contrasts the DQN/LSTM package with the same predictor and heuristic policy while holding seeds and exogenous workload innovations fixed. It does not isolate the action mask or establish value outside this simulator.",
        "limitations-and-validation-gaps-01": "The policy results come from a hand-specified simulator with three synthetic Pods and modeled CPU, battery, and temperature effects. The descriptive CODEF worker-level trace lacks verified worker identity and CPU core capacity and is not used to evaluate the policy. The study includes no measurements of service latency or throughput, SLO violations, heterogeneous node placement, or power. Resize is simulated, and the Kubernetes implementation's eviction operation is not live migration. These results do not establish operational utility on a production cluster.",
        "limitations-and-validation-gaps-03": "The primary comparison bundles the predictor, policy, and action gate, so it cannot attribute the full-package contrast to any component. The same-seed predictor-only ablation narrows this attribution question but does not isolate the action mask or establish external validity. Workload innovations are matched by seed, but feedback causes realized traces to differ across reactive policies. The 20-seed replication was selected during manuscript preparation rather than prospectively preregistered. The threshold and no-action controls use only ten shared seeds and are post-hoc, without multiplicity adjustment. The normal-load replication contains only two versus one migration; the five-seed stress protocol has more migration events but remains exploratory and depends on the hand-specified stress profile. Versioned exogenous CPU traces are available in the public artifact bundle but do not provide physical workload validation.",
        "limitations-and-validation-gaps-04": "The original ten-seed study, fresh 20-seed paired replication, ten-seed policy-control comparisons, and same-seed predictor-only ablation were run during manuscript preparation and saved with per-seed metrics, manifests, and aggregate outputs. Independent reproduction on another machine remains outstanding.",
        "limitations-and-validation-gaps-06": "Before submission, independently replay the locked protocol on another machine, broaden policy controls across more seeds, and repeat the migration-stress profile across more seeds and load intensities. The namespace-scoped metrics path has been smoke-tested at idle and at one capped load in local Kind. A broader workload sweep, measured policy effect, and PDB-protected eviction remain untested. Any expanded cluster evaluation should use a controlled testbed, explicit intervention limits, PDB-aware eviction, latency/SLO outcomes, measured power if energy claims are made, and independent safety review.",
        "conclusion-01": "This study evaluates an LSTM/DQN-style predictive-control prototype in a seeded reactive simulator with a critical-state action mask and paired workload innovations. In a fresh 20-seed paired replication of 200 ticks per run, the full package had lower MAE and RMSE in all pairs and lower mean intervention cost than a moving-average/heuristic baseline. Ten-seed post-hoc controls also favored the full package on MAE, while simpler controls had slightly higher constructed safety scores and no-action had lower cost. In eight saved-trace sensitivity conditions, MAE was lower for the full package in all ten pairs, but stress conditions also produced higher disruption costs for the full package and occasional modeled thermal or battery events. Post-action error differed between the initial study and replication, and migrations remained rare in normal-load runs. These findings are conditional on a hand-specified simulator and do not establish system-level safety or production Kubernetes benefit.",
        "discussion-04": "The evidence in this study is narrower. We have not calibrated the simulator or evaluated the policy on a physical edge cluster. Two brief, single-node Kind smoke checks verified that the controller could ingest metrics from idle Pods and a CPU-capped probe (about 200m); cluster actions were disabled. These were infrastructure checks, not policy evaluations. A task-aligned literature search and review remain necessary.",
    }
    # The author-supplied humanized text is authoritative. Keep this dictionary
    # inert so earlier editorial overrides cannot replace the user's wording.
    overrides = {}

    replacements: list[tuple[int, int, str]] = []
    title_text = re.search(r"## Title\s*<!-- START: title -->(.*?)<!-- END: title -->", handoff, re.S)
    if title_text:
        replacements.append((*title_span, to_tex(title_text.group(1), valid_cites)))

    for key, (start, end, raw, kind) in items.items():
        if key.startswith("data-and-figure-availability-"):
            continue
        value = overrides.get(key, human[key])
        original_clean = clean_for_match(raw)
        if value.strip() == original_clean:
            continue
        if kind == "align":
            continue
        converted = to_tex(value, valid_cites)
        if kind.startswith("figure") or kind.startswith("table"):
            caption_cmd = re.search(r"\\caption\s*\{", raw)
            if not caption_cmd:
                continue
            arg_start = caption_cmd.end() - 1
            arg_end = brace_end(raw, arg_start)
            new_raw = raw[:arg_start + 1] + converted + raw[arg_end:]
            replacements.append((start, end, new_raw))
        else:
            lead = len(raw) - len(raw.lstrip())
            trail_end = len(raw.rstrip())
            replacements.append((start, end, raw[:lead] + converted + raw[trail_end:]))

    da1 = to_tex(human["data-and-figure-availability-01"], valid_cites)
    da2 = to_tex(human["data-and-figure-availability-02"], valid_cites)
    da_replacement = da1 + "\n\n" + da2
    replacements.append((*da_span, da_replacement))

    # Apply from the end so original byte offsets remain valid.
    for start, end, replacement in sorted(replacements, key=lambda x: x[0], reverse=True):
        source = source[:start] + replacement + source[end:]

    repo_url = "https://github.com/Sujayz22/SmartEdgeScheduler"
    source = source.replace(r"\url{" + repo_url + "}", repo_url)
    source = source.replace(repo_url, r"\url{" + repo_url + "}")

    PREVIEW.write_text(source, encoding="utf-8")
    print(f"Prepared {PREVIEW.relative_to(ROOT)} with {len(replacements)} prose/caption replacements.")


if __name__ == "__main__":
    main()
