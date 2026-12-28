#!/usr/bin/env node
/** Copies one run into the knowledge store and creates its notes and hubs. */

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import {
    appendPreimageMarker,
    buildRunMarker,
    bucketKeyFromGroupId,
    CHANGESET_STATUSES,
    emptySlot,
    findSectionMarker,
    findSlots,
    isSlotUnfilled,
    parseFrontmatter,
    parseResearchPackages,
    pkgSlug,
    resolveKnowledgeRoot,
    serializeFrontmatter,
    stripPreimageMarker,
    universalContent,
} from "./lib/knowledge.mjs";
import { compare, isValid, stripRangePrefix } from "./lib/semver.mjs";

function changesetStatusText(status) {
    return CHANGESET_STATUSES.includes(status) ? status : "unknown";
}

function fail(message) {
    process.stderr.write(`copy-run-knowledge: ${message}\n`);
    process.exit(2);
}

function parseArgs(argv) {
    const args = { synthetic: false };
    for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        if (a === "--run-dir") args.runDir = argv[++i];
        else if (a === "--outcome") args.outcome = argv[++i];
        else if (a === "--outcome-file") args.outcomeFile = argv[++i];
        else if (a === "--synthetic") args.synthetic = true;
        else if (a === "--root") args.root = argv[++i];
        else fail(`unknown argument "${a}"`);
    }
    if (!args.runDir) fail("--run-dir <dir> is required");
    if (args.outcome && args.outcomeFile) fail("pass only one of --outcome or --outcome-file");
    return args;
}

function readJson(path) {
    return JSON.parse(readFileSync(path, "utf8"));
}

function readJsonArg(value) {
    const trimmed = value.trim();
    if (trimmed.startsWith("{") || trimmed.startsWith("[")) return JSON.parse(trimmed);
    return readJson(value);
}

/** Classifies clean, mixed, failed, and empty project outcomes. */
export function computeRunOutcome(outcome) {
    if (!outcome.projects || outcome.projects.length === 0) return "empty";
    const failures = outcome.projects.map((p) => p.bumps?.failure ?? null);
    if (failures.every((f) => f === null)) return "applied";
    if (failures.some((f) => f === null)) return "partial";
    return "failed";
}

function parseChangesetCounts(content) {
    const applicable = /^## Applicable \((\d+)\)/m.exec(content);
    const inapplicable = /^## Inapplicable \((\d+)\)/m.exec(content);
    return {
        applicable: applicable ? Number(applicable[1]) : null,
        inapplicable: inapplicable ? Number(inapplicable[1]) : null,
    };
}

function hasApplyLog(runDir) {
    const logsDir = join(runDir, "logs");
    if (!existsSync(logsDir)) return false;
    return readdirSync(logsDir).some((f) => /^apply-.*\.log$/.test(f));
}

function reconstructedProject(projectName, cf, runDir) {
    const counts = cf
        ? parseChangesetCounts(readFileSync(cf.absPath, "utf8"))
        : { applicable: null, inapplicable: null };
    return {
        projectName,
        mechanism: "reconstructed",
        bumps: { failure: null, logPath: hasApplyLog(runDir) ? "logs/" : null },
        changeset: {
            status: "unknown",
            path: cf ? cf.relPath : null,
            applicable: counts.applicable,
            inapplicable: counts.inapplicable,
        },
    };
}

function readExistingOutcome(runDir) {
    const path = join(runDir, "outcome.json");
    if (!existsSync(path)) return null;
    try {
        const existing = readJson(path);
        return existing?.projects ? existing : null;
    } catch {
        return null;
    }
}

function crossProjectNames(runDir) {
    const scansPath = join(runDir, "scan-by-project.json");
    if (existsSync(scansPath)) {
        const scans = readJson(scansPath);
        if (scans && typeof scans === "object" && !Array.isArray(scans)) {
            return Object.keys(scans).sort();
        }
    }
    const dossierPath = join(runDir, "dossier.md");
    if (!existsSync(dossierPath)) return [];
    // `\s*(\S.*|(?=\s).)$` captures as `\s*(.+)$` does, without its backtracking.
    const covered = /^Projects covered:\s*(\S.*|(?=\s).)$/m.exec(readFileSync(dossierPath, "utf8"));
    if (!covered) return [];
    return [
        ...new Set(
            covered[1]
                .split(",")
                .map((name) => name.trim())
                .filter(Boolean),
        ),
    ].sort();
}

/** Reconstructs a project only when the run directory contains apply evidence. */
function reconstructedProjects(runDir, meta, changesetFiles) {
    if (meta.mode !== "single-project") {
        if (changesetFiles.length > 0) {
            return changesetFiles.map((cf) =>
                reconstructedProject(cf.project, cf.rounds.at(-1), runDir),
            );
        }
        if (!hasApplyLog(runDir)) return [];
        return crossProjectNames(runDir).map((name) => reconstructedProject(name, null, runDir));
    }
    if (changesetFiles.length === 0 && !hasApplyLog(runDir)) return [];
    return [reconstructedProject(meta.slug, changesetFiles[0]?.rounds.at(-1) ?? null, runDir)];
}

export function reconstructOutcome(runDir, meta) {
    const changesetFiles = findChangesetFiles(runDir);
    return {
        runId: meta.planDirName,
        level: meta.level,
        mode: meta.mode,
        gateOption: "unknown",
        projects: reconstructedProjects(runDir, meta, changesetFiles),
    };
}

function directoryNames(dir) {
    return readdirSync(dir, { withFileTypes: true })
        .filter((e) => e.isDirectory())
        .map((e) => e.name)
        .sort();
}

/** One item per project; its `rounds` run from the oldest archived `r<N>/` to the latest. */
function findChangesetFiles(runDir) {
    const base = join(runDir, "changesets");
    if (!existsSync(base)) return [];
    const round = (relPath, label) => ({ label, relPath, absPath: join(runDir, relPath) });
    const flat = round("changesets/changeset.md", null);
    if (existsSync(flat.absPath)) return [{ project: null, rounds: [flat] }];
    return directoryNames(base).flatMap((project) => {
        const archived = directoryNames(join(base, project))
            .filter((name) => /^r\d+$/.test(name))
            .sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)))
            .map((name) => round(`changesets/${project}/${name}/changeset.md`, name));
        const latest = round(`changesets/${project}/changeset.md`, null);
        const rounds = [...archived, latest].filter((r) => existsSync(r.absPath));
        return rounds.length > 0 ? [{ project, rounds }] : [];
    });
}

function readGroups(runDir) {
    const groupsDir = join(runDir, "groups");
    if (!existsSync(groupsDir)) return [];
    return readdirSync(groupsDir, { withFileTypes: true })
        .filter((e) => e.isDirectory())
        .map((e) => e.name)
        .sort()
        .map((groupId) => {
            const metaPath = join(groupsDir, groupId, "_meta.json");
            const groupMeta = existsSync(metaPath) ? readJson(metaPath) : { packages: [] };
            const researchPath = join(groupsDir, groupId, "research.md");
            const researchContent = existsSync(researchPath)
                ? readFileSync(researchPath, "utf8")
                : "";
            return {
                groupId,
                bucketKey: bucketKeyFromGroupId(groupId),
                packages: groupMeta.packages ?? [],
                researchContent,
            };
        });
}

function collectPackages(groups) {
    const byName = new Map();
    for (const g of groups) {
        const parsedByName = new Map(
            parseResearchPackages(g.researchContent).map((p) => [p.name, p]),
        );
        for (const pkg of g.packages) {
            if (byName.has(pkg.name)) continue;
            byName.set(pkg.name, {
                name: pkg.name,
                from: pkg.from,
                to: pkg.to,
                groupId: g.groupId,
                research: parsedByName.get(pkg.name) ?? null,
            });
        }
    }
    return [...byName.values()];
}

function groupProjectsByName(projects) {
    const order = [];
    const byName = new Map();
    for (const p of projects) {
        if (!byName.has(p.projectName)) {
            byName.set(p.projectName, []);
            order.push(p.projectName);
        }
        byName.get(p.projectName).push(p);
    }
    return order.map((projectName) => ({ projectName, entries: byName.get(projectName) }));
}

const RUNS_BASE = [
    "views:",
    "  - type: table",
    "    name: Runs",
    "    filters:",
    "      and:",
    "        - 'type == \"run\"'",
    "",
].join("\n");
const PACKAGES_BASE = [
    "views:",
    "  - type: table",
    "    name: Packages",
    "    filters:",
    "      and:",
    "        - 'type == \"package\"'",
    "",
].join("\n");

function bootstrapVault(root) {
    mkdirSync(join(root, "runs"), { recursive: true });
    mkdirSync(join(root, "packages"), { recursive: true });
    mkdirSync(join(root, ".obsidian"), { recursive: true });
    const appJsonPath = join(root, ".obsidian", "app.json");
    if (!existsSync(appJsonPath)) writeFileSync(appJsonPath, "{}\n");
    const runsBasePath = join(root, "Runs.base");
    if (!existsSync(runsBasePath)) writeFileSync(runsBasePath, RUNS_BASE);
    const packagesBasePath = join(root, "Packages.base");
    if (!existsSync(packagesBasePath)) writeFileSync(packagesBasePath, PACKAGES_BASE);
    const indexPath = join(root, "index.json");
    if (!existsSync(indexPath)) {
        writeFileSync(indexPath, `${JSON.stringify({ root, runs: [], packages: [] }, null, 2)}\n`);
    }
}

function copyFileInto(runDir, destDir, relPath) {
    const src = join(runDir, relPath);
    if (!existsSync(src)) return;
    const dest = join(destDir, relPath);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, readFileSync(src));
}

function copyAllowlisted(runDir, destDir, groups, changesetFiles) {
    mkdirSync(destDir, { recursive: true });
    copyFileInto(runDir, destDir, "dossier.md");
    copyFileInto(runDir, destDir, "_meta.json");
    copyFileInto(runDir, destDir, "outcome.json");
    for (const g of groups) {
        copyFileInto(runDir, destDir, `groups/${g.groupId}/research.md`);
        copyFileInto(runDir, destDir, `groups/${g.groupId}/_meta.json`);
    }
    for (const { relPath } of changesetFiles.flatMap((cf) => cf.rounds)) {
        copyFileInto(runDir, destDir, relPath);
    }
}

const ENTRY_HEADING_RE = /^(#{3,6})\s+(\S.*)$/;
const LIST_ITEM_RE = /^(?:[-*+]|\d+[.)])\s+(\S.*)$/;
const LEADING_TAG_RE = /^\[([^\]]*)\]\s*/;
const ORDINAL_RE = /^(?:[A-Z]{0,2}\d+[a-z]?|[A-Z])[.)]\s+/;
const ID_LABEL_RE = /^[A-Z]{1,2}\d+(?:\s*\+\s*[A-Z]{1,2}\d+)*$/;
const SUBJECT_END_RE = / [—–-] |: /;
const NAME_CONNECTORS = new Set(["+", "&", "/", "and", ","]);

function entryTitle(text) {
    const bold = /^\*\*(.+?):?\*\*/.exec(text);
    return (bold ? bold[1] : text).trim();
}

function trimNamePunctuation(word) {
    return word.replace(/[,;:]+$/, "");
}

/** Reads `a, b + c / d` up to the first word that is not a name. */
function leadingNameList(subject) {
    const names = [];
    let expectName = true;
    for (const word of subject.split(/\s+/).filter(Boolean)) {
        if (NAME_CONNECTORS.has(word)) {
            expectName = true;
            continue;
        }
        if (!expectName) break;
        names.push(...trimNamePunctuation(word).split(/\/(?=@)/));
        expectName = /[,;]$/.test(word);
    }
    return names;
}

function splitSubject(text) {
    const end = SUBJECT_END_RE.exec(text);
    const subject = (end ? text.slice(0, end.index) : text).replace(/\([^()]*\)/g, " ").trim();
    return { subject, rest: end ? text.slice(end.index + end[0].length) : "" };
}

/** Names in `[tag] 1. a + b — title` or `B4 — a: title`: the subject's, else the tags'. */
function titleNames(title, runNames) {
    let text = title.replaceAll("`", "");
    const tagWords = [];
    for (;;) {
        const tag = LEADING_TAG_RE.exec(text) ?? ORDINAL_RE.exec(text);
        if (!tag) break;
        if (tag[1] !== undefined) tagWords.push(...tag[1].split(/\s+/).map(trimNamePunctuation));
        text = text.slice(tag[0].length);
    }
    let { subject, rest } = splitSubject(text);
    if (rest && ID_LABEL_RE.test(subject)) ({ subject } = splitSubject(rest));
    const named = leadingNameList(subject).filter((name) => runNames.has(name));
    return named.length > 0 ? named : tagWords.filter((word) => runNames.has(word));
}

function changesetSection(content, headingRe) {
    let inSection = false;
    let count = null;
    const lines = [];
    for (const line of content.split("\n")) {
        if (/^## /.test(line)) {
            inSection = headingRe.test(line);
            if (inSection) count = /\((\d+)\)/.exec(line)?.[1] ?? null;
            continue;
        }
        if (inSection) lines.push(line);
    }
    return { lines, count: count === null ? null : Number(count) };
}

/**
 * A heading that names a package is an entry unless an enclosing heading
 * already is; top-level list items are the other kind of entry, preferred
 * when `listFirst`. An item that names none of the run's packages inherits
 * its enclosing heading's.
 */
function sectionEntries(lines, runNames, { listFirst }) {
    const headingEntries = [];
    const listEntries = [];
    const headings = [];
    for (const line of lines) {
        const heading = ENTRY_HEADING_RE.exec(line);
        const listItem = heading ? null : LIST_ITEM_RE.exec(line);
        if (!heading && !listItem) continue;
        const title = entryTitle(heading ? heading[2] : listItem[1]);
        const own = titleNames(title, runNames);
        if (listItem) {
            listEntries.push({
                title,
                names: own.length > 0 ? own : (headings.at(-1)?.names ?? []),
            });
            continue;
        }
        const level = heading[1].length;
        while (headings.length > 0 && headings.at(-1).level >= level) headings.pop();
        const isEntry = own.length > 0 && !headings.some((h) => h.isEntry);
        if (isEntry) headingEntries.push({ title, names: own });
        headings.push({
            level,
            isEntry,
            names: own.length > 0 ? own : (headings.at(-1)?.names ?? []),
        });
    }
    const [first, second] = listFirst
        ? [listEntries, headingEntries]
        : [headingEntries, listEntries];
    return (first.length > 0 ? first : second).filter((entry) => entry.names.length > 0);
}

function parseChangesetEntries(content, runNames) {
    const applicable = changesetSection(content, /^## Applicable/);
    const inapplicable = changesetSection(content, /^## Inapplicable/);
    return {
        applicable:
            applicable.count === 0
                ? []
                : sectionEntries(applicable.lines, runNames, { listFirst: false }),
        inapplicable: sectionEntries(inapplicable.lines, runNames, { listFirst: true }),
    };
}

function readRound({ label, absPath }, runNames) {
    const content = readFileSync(absPath, "utf8");
    const headingRound = /^# .*\bround (\d+)/.exec(content)?.[1];
    return {
        label: label ?? (headingRound ? `r${headingRound}` : "latest"),
        entries: parseChangesetEntries(content, runNames),
    };
}

function outcomeEntriesForChangeset(cf, projects) {
    const paths = new Set(cf.rounds.map((round) => round.relPath));
    const byPath = projects.filter((project) => paths.has(project.changeset?.path));
    if (byPath.length > 0) return byPath;
    if (cf.project !== null) {
        const byProject = projects.filter((project) => project.projectName === cf.project);
        if (byProject.length > 0) return byProject;
    }
    const names = new Set(projects.map((project) => project.projectName));
    return names.size === 1 ? projects : [];
}

/** The highest version the given outcome entries landed for `name`, or `null`. */
function installedVersion(outcomeEntries, name) {
    const versions = [];
    for (const { bumps } of outcomeEntries) {
        if (!bumps || bumps.failure) continue;
        for (const entry of [
            ...(Array.isArray(bumps.appliedGeneric) ? bumps.appliedGeneric : []),
            ...(Array.isArray(bumps.appliedOverrides) ? bumps.appliedOverrides : []),
        ]) {
            if (entry?.name === name && isValid(entry.version)) {
                versions.push(stripRangePrefix(entry.version));
            }
        }
        const engineTarget = bumps.resolvedTargets?.[name];
        const engineApplied =
            Array.isArray(bumps.applied) && bumps.applied.some((a) => a?.engine === name);
        if (engineApplied && isValid(engineTarget)) versions.push(stripRangePrefix(engineTarget));
    }
    return versions.length > 0 ? versions.reduce((a, b) => (compare(a, b) >= 0 ? a : b)) : null;
}

function buildHubAppliedInfo(packageName, changesets, projects) {
    if (changesets.length === 0) return { text: "no changeset", anyApplicable: false };
    const blocks = [];
    let anyApplicable = false;
    for (const { cf, rounds } of changesets) {
        const namesPackage = (entry) => entry.names.includes(packageName);
        const found = rounds
            .map(({ label, entries }) => ({
                label,
                titles: entries.applicable.filter(namesPackage).map((entry) => entry.title),
                inapplicable: entries.inapplicable.filter(namesPackage).length,
            }))
            .filter((round) => round.titles.length > 0 || round.inapplicable > 0);
        if (found.length === 0) continue;
        const suffix = (...labels) => (found.length > 1 ? ` (${labels.join(", ")})` : "");
        const applicableTitles = found.flatMap(({ label, titles }) =>
            titles.map((title) => `${title}${suffix(label)}`),
        );
        const withInapplicable = found.filter((round) => round.inapplicable > 0);
        const inapplicableCount = withInapplicable.reduce((sum, r) => sum + r.inapplicable, 0);
        if (applicableTitles.length > 0) anyApplicable = true;
        const outcomeEntries = outcomeEntriesForChangeset(cf, projects);
        const statuses = [
            ...new Set(outcomeEntries.map((entry) => changesetStatusText(entry.changeset?.status))),
        ];
        const installed = installedVersion(outcomeEntries, packageName);
        blocks.push(
            [
                `#### ${outcomeEntries[0]?.projectName ?? cf.project ?? "project"}`,
                "",
                ...(statuses.length > 0 ? [`- changeset: ${statuses.join(", ")}`] : []),
                ...(installed ? [`- installed: ${installed}`] : []),
                `- applicable: ${applicableTitles.length ? applicableTitles.join("; ") : "none"}`,
                `- inapplicable: ${inapplicableCount ? `${inapplicableCount} title(s)${suffix(...withInapplicable.map((r) => r.label))}` : "none"}`,
            ].join("\n"),
        );
    }
    return { text: blocks.length ? blocks.join("\n\n") : "_no findings_", anyApplicable };
}

function packageOutcomeWord({ text, anyApplicable }) {
    if (text === "no changeset") return "no changeset";
    return anyApplicable ? "applicable" : "no findings";
}

/** Preserves filled slots while regenerating script-owned note content. */
function carryFilledSlots(oldContent, newContent) {
    if (!oldContent) return newContent;
    const filled = new Map(
        findSlots(oldContent)
            .filter((s) => !isSlotUnfilled(s.content))
            .map((s) => [s.name, s.content]),
    );
    if (filled.size === 0) return newContent;
    let out = "";
    let cursor = 0;
    for (const slot of findSlots(newContent)) {
        const kept = filled.get(slot.name);
        if (kept === undefined) continue;
        out += newContent.slice(cursor, slot.start);
        out += `<!-- slot:${slot.name} -->\n${kept}<!-- /slot -->`;
        cursor = slot.end;
    }
    return out + newContent.slice(cursor);
}

function replaceOrAppendSection(body, runId, newSection) {
    const lines = body.split("\n");
    const headingIdxs = [];
    for (let i = 0; i < lines.length; i++) {
        if (/^## /.test(lines[i])) headingIdxs.push(i);
    }
    for (let h = 0; h < headingIdxs.length; h++) {
        const start = headingIdxs[h];
        const end = h + 1 < headingIdxs.length ? headingIdxs[h + 1] : lines.length;
        const found = findSectionMarker(lines, start);
        if (found && found.marker.runId === runId) {
            const merged = carryFilledSlots(lines.slice(start, end).join("\n"), newSection);
            return [...lines.slice(0, start), ...merged.split("\n"), ...lines.slice(end)].join(
                "\n",
            );
        }
    }
    return `${body.replace(/\s+$/, "")}\n\n${newSection}\n`;
}

function maxVersionString(ranges) {
    return ranges.map((r) => r.split("..")[1]).reduce((a, b) => (compare(a, b) >= 0 ? a : b));
}

function upsertHub(existingContent, params) {
    let data;
    let body;
    if (existingContent) {
        ({ data, body } = parseFrontmatter(existingContent));
    } else {
        data = {
            type: "package",
            name: params.name,
            ranges: [],
            runs: [],
            latest: params.to,
            tags: ["package"],
        };
        body = `\n# ${params.name}\n`;
    }
    const rangeKey = `${params.from}..${params.to}`;
    if (!data.ranges.includes(rangeKey)) data.ranges.push(rangeKey);
    const runLink = `[[runs/${params.runId}]]`;
    if (!data.runs.includes(runLink)) data.runs.push(runLink);
    data.latest = maxVersionString(data.ranges);

    const marker = buildRunMarker({
        runId: params.runId,
        level: params.level,
        mode: params.mode,
        synthetic: params.synthetic,
        supersededBy: null,
    });
    let universalBody = params.universalText ?? "_no findings_";
    if (params.distillNeeded) universalBody = "<!-- distill -->";
    else if (params.researchMissing) universalBody = "<!-- no-research -->";
    const newSection = [
        `## ${params.from} → ${params.to}`,
        "",
        marker,
        "",
        `> [!info] Source: [[runs/${params.runId}]] · ${params.level} · ${params.mode} · ${params.createdAt}`,
        "",
        "### Universal",
        "",
        "<!-- slot:universal -->",
        universalBody,
        "<!-- /slot -->",
        "",
        "### Applied",
        "",
        params.appliedText,
        "",
        "### Summary",
        "",
        emptySlot("summary"),
        "",
    ].join("\n");

    return serializeFrontmatter(data, replaceOrAppendSection(body, params.runId, newSection));
}

function countBumps(bumps) {
    if (!bumps) return 0;
    if (Array.isArray(bumps.appliedGeneric) || Array.isArray(bumps.appliedOverrides)) {
        return (bumps.appliedGeneric?.length ?? 0) + (bumps.appliedOverrides?.length ?? 0);
    }
    if (Array.isArray(bumps.applied)) return bumps.applied.length;
    return 0;
}

function buildPackagesTable(rows) {
    const header = "| package | range | hub | outcome |\n| --- | --- | --- | --- |";
    const body = rows
        .map(
            (r) =>
                `| ${r.name} | ${r.from} → ${r.to} | [[${r.hubPath.replace(/\.md$/, "")}#${r.from} → ${r.to}]] | ${r.outcome} |`,
        )
        .join("\n");
    return `${header}\n${body}`;
}

/** Renders one block per project, merging repeated apply entries. */
function buildAppliedBlock(projectGroups) {
    return projectGroups
        .map(({ projectName, entries }) => {
            const lines = [`### ${projectName}`, ""];
            entries.forEach((p, i) => {
                const label = entries.length > 1 ? `invocation ${i + 1} — ` : "";
                const failed = p.bumps?.failure ? 1 : 0;
                lines.push(`- ${label}bumps: ${countBumps(p.bumps)} applied, ${failed} failed`);
                lines.push(
                    p.changeset?.path
                        ? `- ${label}changeset: ${changesetStatusText(p.changeset.status)} — applicable ${p.changeset.applicable ?? 0}, inapplicable ${p.changeset.inapplicable ?? 0}`
                        : `- ${label}changeset: no changeset`,
                );
            });
            return lines.join("\n");
        })
        .join("\n\n");
}

function buildRunNote(m) {
    const tags = ["run", m.level, m.mode];
    if (m.synthetic) tags.push("synthetic");
    if (m.distilled) tags.push("distilled");
    const data = {
        type: "run",
        runId: m.runId,
        level: m.level,
        mode: m.mode,
        createdAt: m.createdAt,
        persistedAt: m.persistedAt,
        projects: m.projects,
        packages: m.packages,
        outcome: m.outcome,
        gateOption: m.gateOption,
        status: "ok",
        source: m.source,
        tags,
    };
    // `distilled` is the sole conditional frontmatter key.
    if (m.distilled) data.distilled = true;
    const body = [
        `# Run ${m.runId}`,
        "",
        `> [!info] ${m.level} · ${m.mode} · ${m.projects.join(", ")} · ${m.createdAt} — raw artefacts in [[runs/${m.runId}/dossier|dossier]], [[runs/${m.runId}/outcome.json|outcome]]`,
        "",
        "## Summary",
        "",
        "<!-- slot:summary -->",
        "<!-- /slot -->",
        "",
        "## Packages",
        "",
        buildPackagesTable(m.packageRows),
        "",
        "## Applied",
        "",
        buildAppliedBlock(m.projectGroups),
        "",
    ].join("\n");
    return serializeFrontmatter(data, body);
}

/** Prevents `planDirName` from escaping `<root>/runs/`. */
function assertSafeRunId(runId) {
    if (
        typeof runId !== "string" ||
        runId === "" ||
        runId === "." ||
        runId === ".." ||
        /[/\\]/.test(runId)
    ) {
        throw new Error(
            `_meta.json planDirName must be a single path component, got ${JSON.stringify(runId)}`,
        );
    }
}

export function copyRunKnowledge({ runDir, outcome = null, synthetic = false, root = null }) {
    const meta = readJson(join(runDir, "_meta.json"));
    assertSafeRunId(meta.planDirName);
    // Prefer the recorded apply result; reconstruction loses live-run detail.
    const resolvedOutcome =
        outcome ?? readExistingOutcome(runDir) ?? reconstructOutcome(runDir, meta);
    // Refuse identity mismatches before any store write.
    for (const [field, metaValue] of [
        ["runId", meta.planDirName],
        ["level", meta.level],
        ["mode", meta.mode],
    ]) {
        if (resolvedOutcome[field] !== metaValue) {
            throw new Error(
                `outcome.${field} (${JSON.stringify(resolvedOutcome[field])}) does not match _meta.json (${JSON.stringify(metaValue)})`,
            );
        }
    }
    const isLegacySource = (resolvedOutcome.projects ?? []).some(
        (p) => p.mechanism === "reconstructed",
    );
    const runOutcome = computeRunOutcome(resolvedOutcome);
    if (runOutcome === "failed" || runOutcome === "empty") {
        return {
            failed: true,
            reason:
                runOutcome === "empty"
                    ? "outcome.projects is empty: nothing applied, nothing to persist"
                    : "run-level outcome is failed; nothing persisted",
        };
    }

    const knowledgeRoot = root ?? resolveKnowledgeRoot();
    bootstrapVault(knowledgeRoot);

    const recordedAt = new Date().toISOString();
    const stampedOutcome = { ...resolvedOutcome, recordedAt };
    writeFileSync(join(runDir, "outcome.json"), `${JSON.stringify(stampedOutcome, null, 2)}\n`);

    const groups = readGroups(runDir);
    const changesetFiles = findChangesetFiles(runDir);
    const destDir = join(knowledgeRoot, "runs", meta.planDirName);
    copyAllowlisted(runDir, destDir, groups, changesetFiles);

    const packages = collectPackages(groups);
    const runNames = new Set(packages.map((pkg) => pkg.name));
    const changesets = changesetFiles.map((cf) => ({
        cf,
        rounds: cf.rounds.map((round) => readRound(round, runNames)),
    }));
    const hubs = [];
    const packageRows = [];
    let slotCount = 1; // the run note's own summary slot
    let distillCount = 0;
    let noResearchCount = 0;

    for (const pkg of packages) {
        const slug = pkgSlug(pkg.name);
        const hubRelPath = `packages/${slug}.md`;
        const hubAbsPath = join(knowledgeRoot, hubRelPath);
        const existing = existsSync(hubAbsPath)
            ? stripPreimageMarker(readFileSync(hubAbsPath, "utf8"))
            : null;
        const researchMissing = pkg.research === null;
        const distillNeeded = !researchMissing && universalContent(pkg.research) === null;
        const universalText =
            researchMissing || distillNeeded ? null : universalContent(pkg.research);
        const appliedInfo = buildHubAppliedInfo(pkg.name, changesets, resolvedOutcome.projects);

        const updated = upsertHub(existing, {
            name: pkg.name,
            from: pkg.from,
            to: pkg.to,
            runId: meta.planDirName,
            level: meta.level,
            mode: meta.mode,
            createdAt: meta.createdAt,
            synthetic,
            universalText,
            distillNeeded,
            researchMissing,
            appliedText: appliedInfo.text,
        });
        mkdirSync(dirname(hubAbsPath), { recursive: true });
        writeFileSync(hubAbsPath, appendPreimageMarker(updated));

        hubs.push(hubRelPath);
        slotCount += 2; // ### Universal + ### Summary
        if (distillNeeded) distillCount += 1;
        if (researchMissing) noResearchCount += 1;
        packageRows.push({
            name: pkg.name,
            from: pkg.from,
            to: pkg.to,
            hubPath: hubRelPath,
            outcome: packageOutcomeWord(appliedInfo),
        });
    }

    const projectGroups = groupProjectsByName(resolvedOutcome.projects);
    const projects = projectGroups.map((g) => g.projectName);
    const packagesList = packages.map((p) => `${p.name}@${p.from}..${p.to}`);

    const noteContent = buildRunNote({
        runId: meta.planDirName,
        level: meta.level,
        mode: meta.mode,
        createdAt: meta.createdAt,
        persistedAt: recordedAt,
        projects,
        packages: packagesList,
        outcome: isLegacySource ? "legacy" : runOutcome,
        gateOption: resolvedOutcome.gateOption ?? "unknown",
        source: isLegacySource ? "seeded-legacy" : "run-dir",
        synthetic,
        distilled: distillCount > 0,
        packageRows,
        projectGroups,
    });
    const notePath = join(knowledgeRoot, "runs", `${meta.planDirName}.md`);
    const existingNote = existsSync(notePath)
        ? stripPreimageMarker(readFileSync(notePath, "utf8"))
        : null;
    writeFileSync(notePath, appendPreimageMarker(carryFilledSlots(existingNote, noteContent)));

    return {
        root: knowledgeRoot,
        runId: meta.planDirName,
        notePath: `runs/${meta.planDirName}.md`,
        hubs,
        packages: packages.length,
        slots: slotCount,
        distill: distillCount,
        noResearch: noResearchCount,
    };
}

function main() {
    const args = parseArgs(process.argv.slice(2));
    const outcome = args.outcomeFile
        ? readJson(args.outcomeFile)
        : args.outcome
          ? readJsonArg(args.outcome)
          : null;
    const result = copyRunKnowledge({
        runDir: args.runDir,
        outcome,
        synthetic: args.synthetic,
        root: args.root,
    });
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    process.exit(result.failed ? 1 : 0);
}

const invokedDirectly =
    process.argv[1] &&
    import.meta.url === (await import("node:url")).pathToFileURL(process.argv[1]).href;
if (invokedDirectly) {
    try {
        main();
    } catch (err) {
        // Configuration errors return one line, never a stack trace.
        process.stderr.write(`Error: ${err?.message ?? err}\n`);
        process.exit(2);
    }
}
