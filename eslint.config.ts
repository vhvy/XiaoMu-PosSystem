import { defineConfig } from "eslint/config";
import type { Rule } from "eslint";
import js from "@eslint/js";
import tseslint from "typescript-eslint";
import stylistic from "@stylistic/eslint-plugin";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";

const DB_IMPORT_PATTERN = /(^|\/)db(\/index)?(\.ts)?$/;

function hasTransactionParam(params: unknown[]) {
  return params.some(param => {
    if (!param || typeof param !== "object") return false;
    const node = param as {
      type?: string;
      name?: string;
      left?: { type?: string; name?: string };
      typeAnnotation?: { typeAnnotation?: { type?: string; typeName?: { name?: string } } };
    };
    const ident = node.type === "AssignmentPattern" ? node.left : node;
    if (ident?.type === "Identifier" && ident.name === "tx") return true;
    const typeName = node.typeAnnotation?.typeAnnotation?.typeName?.name;
    return typeName === "PGTransaction" || typeName === "PgTransaction";
  });
}

function isDbTransactionCallback(fn: unknown, parent: unknown, dbNames: Set<string>) {
  if (!parent || typeof parent !== "object") return false;
  const call = parent as {
    type?: string;
    arguments?: unknown[];
    callee?: {
      type?: string;
      computed?: boolean;
      object?: { type?: string; name?: string };
      property?: { type?: string; name?: string };
    };
  };
  return (
    call.type === "CallExpression"
    && call.arguments?.[0] === fn
    && call.callee?.type === "MemberExpression"
    && !call.callee.computed
    && call.callee.property?.type === "Identifier"
    && call.callee.property.name === "transaction"
    && call.callee.object?.type === "Identifier"
    && typeof call.callee.object.name === "string"
    && dbNames.has(call.callee.object.name)
  );
}

const noDbInTransactionRule: Rule.RuleModule = {
  meta: {
    type: "problem",
    docs: {
      description: "数据库事务作用域内禁止使用外部 db，必须使用回调或参数传入的 tx 连接",
    },
    schema: [],
  },
  create(context) {
    const dbVars: { name: string; variable: ReturnType<typeof context.sourceCode.getDeclaredVariables>[number] }[] = [];

    return {
      ImportDeclaration(node) {
        if (typeof node.source.value !== "string" || !DB_IMPORT_PATTERN.test(node.source.value)) return;
        for (const specifier of node.specifiers) {
          if (specifier.type !== "ImportSpecifier") continue;
          if (specifier.imported.type !== "Identifier" || specifier.imported.name !== "db") continue;
          for (const variable of context.sourceCode.getDeclaredVariables(specifier)) {
            dbVars.push({ name: specifier.local.name, variable });
          }
        }
      },
      "Program:exit"() {
        if (!dbVars.length) return;
        const dbNames = new Set(dbVars.map(item => item.name));

        for (const { variable } of dbVars) {
          for (const ref of variable.references) {
            const tsRef = ref as typeof ref & { isValueReference?: boolean };
            if (tsRef.isValueReference === false) continue;

            const ancestors = context.sourceCode.getAncestors(ref.identifier);
            const inTypeContext = ancestors.some(
              node => node.type.startsWith("TS") && node.type !== "TSAsExpression" && node.type !== "TSSatisfiesExpression"
            );
            if (inTypeContext) continue;

            const inTransaction = ancestors.some((node, index) => {
              if (
                node.type !== "ArrowFunctionExpression"
                && node.type !== "FunctionExpression"
                && node.type !== "FunctionDeclaration"
              ) return false;
              return hasTransactionParam(node.params) || isDbTransactionCallback(node, ancestors[index - 1], dbNames);
            });

            if (inTransaction) {
              context.report({
                node: ref.identifier,
                message: "数据库事务内禁止使用外部 db，请改用传入的 tx 连接。",
              });
            }
          }
        }
      },
    };
  },
};

export default defineConfig([
  {
    ignores: ["**/dist/**", "**/build/**", "**/node_modules/**"],
  },
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    plugins: {
      "@stylistic": stylistic,
    },
    rules: {
      "@stylistic/quotes": ["error", "double", { avoidEscape: true }],
      "@stylistic/jsx-quotes": ["error", "prefer-double"],
      "@stylistic/semi": ["error", "always"],
    },
  },
  {
    files: ["apps/web/**/*.{ts,tsx}", "packages/web/**/*.{ts,tsx}"],
    extends: [
      reactHooks.configs.flat["recommended-latest"]
    ],
    plugins: {
      "react-refresh": reactRefresh,
    },
    rules: {
      "max-depth": ["warn", 3],
      "max-nested-callbacks": ["warn", 3],
      "max-lines-per-function": ["warn", {
        max: 150,
        skipBlankLines: true,
        skipComments: true,
      }],
      "react-refresh/only-export-components": [
        "warn",
        {
          allowConstantExport: true,
          extraHOCs: [
            "createFileRoute",
            "createRootRoute",
            "createRootRouteWithContext",
            "createLazyFileRoute",
          ]
        }
      ],
    },
  },
  {
    files: ["apps/server/src/**/*.ts"],
    plugins: {
      local: {
        rules: {
          "no-db-in-transaction": noDbInTransactionRule,
        },
      },
    },
    rules: {
      "local/no-db-in-transaction": "error",
    },
  },
]);
