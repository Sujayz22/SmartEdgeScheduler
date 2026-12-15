from pathlib import Path
import os
import re


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "artifacts" / "IEEE_PAPER.tex"
OUTPUT = Path(os.environ.get("MANUSCRIPT_TEXT_OUTPUT", str(ROOT / "artifacts" / "MANUSCRIPT_TEXT_FOR_HUMANIZATION.md"))).resolve()


def group_end(text: str, start: int) -> int:
    depth = 0
    for index in range(start, len(text)):
        if text[index] == "{":
            depth += 1
        elif text[index] == "}":
            depth -= 1
            if depth == 0:
                return index
    raise ValueError("Unbalanced LaTeX braces")


def unwrap_commands(text: str, names: tuple[str, ...], transform=lambda x: x) -> str:
    names_re = "|".join(map(re.escape, names))
    pattern = re.compile(r"\\(" + names_re + r")\s*\{")
    while match := pattern.search(text):
        start = match.end() - 1
        end = group_end(text, start)
        inner = text[start + 1 : end]
        text = text[: match.start()] + transform(inner) + text[end + 1 :]
    return text


def caption_and_label(block: str) -> tuple[str, str]:
    caption_match = re.search(r"\\caption\s*\{", block)
    caption = ""
    if caption_match:
        start = caption_match.end() - 1
        caption = block[start + 1 : group_end(block, start)]
    label_match = re.search(r"\\label\{([^}]+)\}", block)
    return caption, label_match.group(1) if label_match else "unlabeled"


def clean_text(text: str) -> str:
    text = re.sub(r"(?<!\\)%[^\n]*", "", text)
    text = unwrap_commands(text, ("cite",), lambda x: "{{CITE:" + x + "}}")
    text = unwrap_commands(text, ("ref", "eqref"), lambda x: "{{REF:" + x + "}}")
    text = unwrap_commands(text, ("texttt", "textit", "textbf", "emph", "mathrm", "text"))
    text = re.sub(r"\\%", "%", text)
    text = re.sub(r"\\&", "&", text)
    text = re.sub(r"\\_", "_", text)
    text = re.sub(r"\\\$", "$", text)
    text = text.replace("``", "“").replace("''", "”")
    text = re.sub(r"\\(?:,|;|:|!)", "", text)
    text = re.sub(r"\\(?:quad|qquad|enspace|newline|par)\b", " ", text)
    text = re.sub(r"\\\\", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    text = re.sub(r"\{\{CITE:([^}]+)\}\}", r"{{CITE:\1}}", text)

    text = re.sub(
        r"artifacts/LITERATURE\\?_REVIEW\.md",
        "[[SUPPLEMENT: literature-search protocol and evidence map; add public URL or DOI]]",
        text,
    )
    text = re.sub(
        r"artifacts/REPRODUCIBILITY\.md",
        "[[SUPPLEMENT: reproducibility protocol; add public URL or DOI]]",
        text,
    )
    text = re.sub(
        r"artifacts/[A-Za-z0-9_./*{}-]+",
        "[[PUBLIC REPOSITORY OR SUPPLEMENT LINK TO BE ADDED]]",
        text,
    )
    text = re.sub(
        r"scripts/[A-Za-z0-9_.-]+",
        "[[PUBLIC REPOSITORY OR SUPPLEMENT LINK TO BE ADDED]]",
        text,
    )
    text = re.sub(r"(?:data/normalized/|k8s/)[A-Za-z0-9_./*-]+", "[[PUBLIC REPOSITORY OR SUPPLEMENT LINK TO BE ADDED]]", text)
    text = text.replace(
        "the original study, predictor-only ablation, and migration-stress experiment remain in their ieee-final-* directories",
        "the original study, predictor-only ablation, and migration-stress materials are included in the public archive",
    )
    return text


def export() -> str:
    source = SOURCE.read_text(encoding="utf-8")
    source = re.sub(r"(?<!\\)%[^\n]*", "", source)
    abstract_match = re.search(r"\\begin\{abstract\}(.*?)\\end\{abstract\}", source, re.S)
    if not abstract_match:
        raise ValueError("Abstract environment not found")
    body_end = source.index("\\bibliographystyle")
    title_match = re.search(r"\\title\{([^}]+)\}", source)
    title = clean_text(title_match.group(1)) if title_match else "Untitled manuscript"
    abstract = clean_text(abstract_match.group(1))
    text = source[abstract_match.end():body_end]

    def replace_display(match: re.Match) -> str:
        env, block = match.group(1), match.group(0)
        if env in ("figure", "figure*"):
            caption, label = caption_and_label(block)
            return f"\n\n**Figure caption ({label}; preserve the figure itself):** {clean_text(caption)}\n\n"
        caption, label = caption_and_label(block)
        return f"\n\n**Table ({label}; preserve its data and layout):** {clean_text(caption)}\n\n"

    text = re.sub(
        r"\\begin\{(figure\*?|table\*?)\}.*?\\end\{\1\}",
        replace_display,
        text,
        flags=re.S,
    )
    text = re.sub(
        r"\\begin\{align\}.*?\\end\{align\}",
        "\n\n**Equations (preserve unchanged in the LaTeX source).**\n\n",
        text,
        flags=re.S,
    )
    keywords_match = re.search(r"\\begin\{IEEEkeywords\}(.*?)\\end\{IEEEkeywords\}", text, re.S)
    keywords = clean_text(keywords_match.group(1)) if keywords_match else ""
    if keywords_match:
        text = text[:keywords_match.start()] + text[keywords_match.end():]
    heading_re = re.compile(r"\\(subsection|section)\*?\{([^}]+)\}")
    headings = list(heading_re.finditer(text))
    output = [
        "# Manuscript text for humanization",
        "",
        "> This is an editing handoff, not the publication copy. The current LaTeX manuscript and bibliography remain canonical until a revised Markdown handoff is returned.",
        "> Rewrite the prose in your own voice. Keep each `<!-- START: ... -->` and `<!-- END: ... -->` marker unchanged and in order. Preserve every `{{CITE:...}}`, `{{REF:...}}`, and `[[...]]` token exactly. Do not rewrite numbers, equations, tables, figure captions, or the AI disclosure unless you are intentionally supplying an author-approved replacement. Do not add workspace directory paths; use the public repository/DOI placeholders where indicated.",
        "",
        "## Title",
        "<!-- START: title -->",
        title,
        "<!-- END: title -->",
        "",
        "## Abstract",
        "<!-- START: block:abstract -->",
        "<!-- TEXT: abstract-01 -->",
        abstract,
        "<!-- END: block:abstract -->",
        "",
    ]
    if keywords:
        output.extend(["**Keywords:** " + keywords, ""])

    if headings:
        for index, heading_match in enumerate(headings):
            heading_type, heading = heading_match.groups()
            content_start = heading_match.end()
            content_end = headings[index + 1].start() if index + 1 < len(headings) else len(text)
            content = text[content_start:content_end]
            raw_heading = heading.strip()
            tag = re.sub(r"[^a-z0-9]+", "-", raw_heading.lower()).strip("-")
            if tag == "data-and-figure-availability":
                paragraphs = [
                    "Run-level metrics, paired analyses, saved workload inputs and hashes, sensitivity results, and figure-generation code will be archived at [[PUBLIC REPOSITORY URL OR DOI TO BE ADDED BEFORE SUBMISSION]]. Add the versioned public archive link here before submission.",
                    "Raw CODEF data are not redistributed. Keep the CODEF dataset citation in the references. The literature-search protocol and evidence map will be available as supplementary material at [[SUPPLEMENTARY MATERIAL URL OR DOI TO BE ADDED BEFORE SUBMISSION]]; the search is a rapid scoping search, not a systematic review.",
                ]
            else:
                paragraphs = [p.strip() for p in re.split(r"\n\s*\n", content) if p.strip()]
            cleaned_paragraphs = []
            for paragraph in paragraphs:
                paragraph = re.sub(r"\\(?:centering|footnotesize|small|tiny|toprule|midrule|bottomrule|hline)\b", "", paragraph)
                paragraph = clean_text(paragraph)
                paragraph = re.sub(r"\\(?:bibliography|bibliographystyle)\{[^}]+\}", "", paragraph).strip()
                if paragraph and not paragraph.startswith((r"\begin{", r"\end{")):
                    cleaned_paragraphs.append(paragraph)
            if not cleaned_paragraphs:
                continue
            level = 2 if heading_type == "section" else 3
            output.extend(["", "#" * level + " " + clean_text(raw_heading), f"<!-- START: block:{tag} -->"])
            for paragraph_index, paragraph in enumerate(cleaned_paragraphs, start=1):
                token = f"{tag}-{paragraph_index:02d}"
                output.extend([f"<!-- TEXT: {token} -->", paragraph, ""])
            output.append(f"<!-- END: block:{tag} -->")

    output.extend(["", "## Before you return the humanized copy", "", "- Save your edited version as a separate Markdown file.", "- Keep the section, block, and text markers unchanged and in order; they let me replace matching prose without disturbing LaTeX tables, figures, equations, or citations.", "- Preserve every `{{CITE:...}}`, `{{REF:...}}`, and `[[...]]` token exactly. The local workspace paths have been removed; repository and supplementary-material placeholders need a public URL or DOI before submission.", "- Tables, equations, and figure data are deliberately left in the LaTeX source; only figure captions appear here.", ""])
    return "\n".join(output)


OUTPUT.write_text(export(), encoding="utf-8")
print(f"Wrote {OUTPUT.relative_to(ROOT)}")
