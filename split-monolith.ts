#!/usr/bin/env ts-node
/**
 * Split a monolithic TypeScript file into modular controllers and services.
 *
 * Heuristics:
 * - Anything with Swagger/OpenAPI-style JSDoc (@openapi, @swagger, @route, @tag/@tags,
 *   or HTTP verb mentions in the doc) OR name ending in "Controller" => Controller.
 * - Everything else => Service.
 * - Grouping: first @tag/@tags value (comma/pipe/space-separated). Fallback "misc".
 *
 * Output layout:
 *   <outDir>/
 *     controllers/<group>.controller.ts
 *     services/<group>.service.ts
 *
 * Notes / Limitations:
 * - All top-level imports are copied into each generated file to keep things simple & safe.
 *   (You can later run a linter/organizer to prune unused imports.)
 * - Cross-file dependencies between split functions are not auto-wired; if A calls B that
 *   got moved elsewhere, you’ll need to export/import accordingly (the script keeps original
 *   export modifiers so most use-cases work out-of-the-box).
 */

import {
  Project,
  SyntaxKind,
  Node,
  FunctionDeclaration,
  VariableDeclaration,
  SourceFile,
  JSDoc,
} from "ts-morph";
import * as fs from "fs";
import * as path from "path";

type BucketKey = `${"controllers" | "services"}/${string}`; // e.g., controllers/users

function die(msg: string): never {
  console.error(`\n❌ ${msg}\n`);
  process.exit(1);
}

function usage(): never {
  console.log(`\nUsage: ts-node split-monolith.ts <input.ts> <outDir>\n`);
  process.exit(0);
}

if (require.main === module) {
  (async () => {
    const [inputPath, outDir] = process.argv.slice(2);
    if (!inputPath || !outDir) usage();
    if (!fs.existsSync(inputPath)) die(`Input file not found: ${inputPath}`);

    fs.mkdirSync(outDir, { recursive: true });

    const project = new Project({
      // Uses the nearest tsconfig.json if present; otherwise reasonable defaults.
      skipAddingFilesFromTsConfig: true,
      manipulationSettings: { indentationText: "  " as any },
    });

    const sourceFile = project.addSourceFileAtPath(inputPath);

    // Collect all top-level imports to re-use
    const importStmts = sourceFile
      .getImportDeclarations()
      .map((d) => d.getText());

    // Gather all candidate function-like exports:
    // 1) FunctionDeclaration
    // 2) const foo = (..) => {...}
    // 3) const foo = function(...) {...}
    type FnNode = FunctionDeclaration | VariableDeclaration;
    const fnNodes: FnNode[] = [];

    // 1) Named function declarations
    sourceFile.getFunctions().forEach((fn) => {
      // Only top-level
      if (fn.getParent() === sourceFile) fnNodes.push(fn);
    });

    // 2) Variable declarations that are functions
    // ✔️ Replace your variable-declaration loop with this
    sourceFile.getVariableDeclarations().forEach((v) => {
      const init = v.getInitializer();
      if (!init) return;

      if (Node.isArrowFunction(init) || Node.isFunctionExpression(init)) {
        const varStmt = v.getFirstAncestorByKind(SyntaxKind.VariableStatement);
        if (varStmt && varStmt.getParent() === sourceFile) {
          fnNodes.push(v); // it's a top-level const foo = (...) => {...}
        }
      }
    });

    // Helper: Extract JSDoc blocks and tags
    function getAllJsDocs(node: Node): JSDoc[] {
      // ts-morph: getJsDocs() works on many node kinds
      // also try to peek at leading comment for non-jsdoc swagger blobs
      return (node as any).getJsDocs?.() ?? [];
    }

    function textFromJsDocs(docs: JSDoc[]): string {
      return docs.map((d) => d.getComment() ?? "").join("\n");
    }

    function tagsFromJsDocs(docs: JSDoc[]): string[] {
      const tags: string[] = [];
      for (const d of docs) {
        for (const t of d.getTags()) {
          const tagName = t.getTagName();
          if (tagName === "tag" || tagName === "tags") {
            const v = (t.getCommentText() ?? "").trim();
            if (v) {
              // Split on commas, pipes or whitespace
              v.split(/[,\|\s]+/)
                .map((s) => s.trim())
                .filter(Boolean)
                .forEach((x) => tags.push(x));
            }
          }
        }
      }

      // Fallback: scan comment text for openapi yaml-like 'tags: [User, Admin]'
      const blob = textFromJsDocs(docs);
      const m = blob.match(/tags:\s*\[([^\]]+)\]/i);
      if (m) {
        m[1]
          .split(/[,\|]+/)
          .map((s) => s.replace(/["']/g, "").trim())
          .filter(Boolean)
          .forEach((x) => tags.push(x));
      }
      return Array.from(new Set(tags));
    }

    function hasSwaggerish(docs: JSDoc[], name: string | undefined): boolean {
      const blob = textFromJsDocs(docs).toLowerCase();
      const swaggerSignals = [
        "@openapi",
        "@swagger",
        "@route",
        "@param",
        "@response",
        "@summary",
        "@description",
        "http",
        "get ",
        "post ",
        "put ",
        "delete ",
        "patch ",
        "options ",
        "head ",
      ];
      if (swaggerSignals.some((s) => blob.includes(s))) return true;
      if (name && /controller$/i.test(name)) return true;
      return false;
    }

    function groupFromTags(tags: string[], fallback = "misc"): string {
      if (!tags.length) return fallback;
      // normalize to kebab
      return tags[0].toLowerCase().replace(/[^a-z0-9]+/g, "-");
    }

    // Bucketize nodes
    const buckets = new Map<BucketKey, FnNode[]>();

    function addToBucket(
      kind: "controllers" | "services",
      group: string,
      node: FnNode
    ) {
      const key = `${kind}/${group}` as BucketKey;
      const list = buckets.get(key) ?? [];
      list.push(node);
      buckets.set(key, list);
    }

    fnNodes.forEach((node) => {
      const name = Node.isFunctionDeclaration(node)
        ? node.getName()
        : Node.isVariableDeclaration(node)
        ? node.getName()
        : undefined;

      const docs = getAllJsDocs(node);
      const tags = tagsFromJsDocs(docs);
      const looksController = hasSwaggerish(docs, name);

      const group = groupFromTags(tags, "misc");

      if (looksController) {
        addToBucket("controllers", group, node);
      } else {
        // Secondary heuristic: function name ending with Service -> services/<name-prefix>
        if (name && /service$/i.test(name)) {
          const g = name.replace(/Service$/i, "") || group;
          addToBucket("services", g.toLowerCase(), node);
        } else {
          addToBucket("services", group, node);
        }
      }
    });

    // Write files
    function ensureDir(p: string) {
      if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
    }

    for (const [key, nodes] of buckets.entries()) {
      const [kind, group] = key.split("/") as [
        "controllers" | "services",
        string
      ];
      const dir = path.join(outDir, kind);
      ensureDir(dir);
      const filename = path.join(
        dir,
        `${group}.${kind === "controllers" ? "controller" : "service"}.ts`
      );

      // Compose file content
      const pieces: string[] = [];

      // Copy imports (safe default; prune later with linter/organizer)
      if (importStmts.length) {
        pieces.push(importStmts.join("\n"));
        pieces.push(""); // blank line
      }

      // Append original nodes with their leading comments intact
      const emittedVarStmts = new Set<string>(); // to avoid duplicate emits when a statement has a,b in one line

      for (const n of nodes) {
        if (Node.isFunctionDeclaration(n)) {
          pieces.push(n.getFullText().trim());
        } else if (Node.isVariableDeclaration(n)) {
          const varStmt = n.getFirstAncestorByKind(
            SyntaxKind.VariableStatement
          );
          if (varStmt) {
            const key = varStmt.getText(); // de-dupe by content
            if (!emittedVarStmts.has(key)) {
              emittedVarStmts.add(key);
              pieces.push(varStmt.getFullText().trim());
            }
          } else {
            // Fallback: just in case — shouldn't happen for top-level
            pieces.push(n.getFullText().trim());
          }
        }
        pieces.push(""); // blank line between items
      }

      const body = pieces.join("\n");

      fs.writeFileSync(filename, body, "utf8");
      console.log(
        `✅ Wrote ${filename} (${nodes.length} item${
          nodes.length === 1 ? "" : "s"
        })`
      );
    }

    // Also write any non-import top-level helpers that aren’t functions (e.g., types, interfaces, consts)
    // into a shared "shared.ts" if present.
    const extras: string[] = [];
    sourceFile.getStatements().forEach((stmt) => {
      const kind = stmt.getKind();
      const isImport = kind === SyntaxKind.ImportDeclaration;
      const isFunction =
        kind === SyntaxKind.FunctionDeclaration ||
        (kind === SyntaxKind.VariableStatement &&
          stmt.getFirstDescendantByKind(SyntaxKind.ArrowFunction)) ||
        (kind === SyntaxKind.VariableStatement &&
          stmt.getFirstDescendantByKind(SyntaxKind.FunctionExpression));
      if (!isImport && !isFunction) {
        const txt = stmt.getFullText().trim();
        if (txt) extras.push(txt);
      }
    });
    if (extras.length) {
      const sharedPath = path.join(outDir, "shared.ts");
      fs.writeFileSync(sharedPath, extras.join("\n\n") + "\n", "utf8");
      console.log(`ℹ️  Wrote ${sharedPath} (shared types/constants, etc.)`);
    }

    console.log(
      "\n🎉 Done. Tip: run eslint/prettier + an import organizer to prune unused imports."
    );
  })().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
