// Types go above module constants, and module constants above functions
// (isotes-code-style.md "File order"). StyleSheet.create may sit last, and a type
// built from a constant (`typeof X`) may follow it.
function unwrapExport(statement) {
  const exported =
    statement.type === "ExportNamedDeclaration" ||
    statement.type === "ExportDefaultDeclaration";
  return exported && statement.declaration ? statement.declaration : statement;
}

function isFunctionValue(declaration) {
  return declaration.declarations.every(
    (item) =>
      item.init &&
      (item.init.type === "ArrowFunctionExpression" ||
        item.init.type === "FunctionExpression"),
  );
}

function isStyleSheet(declaration) {
  return declaration.declarations.some(
    (item) =>
      item.init?.type === "CallExpression" &&
      item.init.callee.type === "MemberExpression" &&
      item.init.callee.object.name === "StyleSheet",
  );
}

// Walks the type's own nodes, so a comment saying "typeof" doesn't count
function usesTypeof(node) {
  if (!node || typeof node.type !== "string") return false;
  if (node.type === "TSTypeQuery") return true;
  return Object.entries(node).some(
    ([key, value]) =>
      key !== "parent" &&
      (Array.isArray(value)
        ? value.some(usesTypeof)
        : value && typeof value === "object" && usesTypeof(value)),
  );
}

module.exports = {
  meta: {
    type: "suggestion",
    docs: {
      description: "Types above module constants, constants above functions",
    },
    messages: {
      typeAfterConstant:
        'Type declared below the module constant on line {{line}}. Why: isotes-code-style.md "File order" puts types and interfaces before module constants, and four reviews caught this by hand. Fix: move this declaration above line {{line}}.',
      constantAfterFunction:
        'Module constant declared below the function on line {{line}}. Why: isotes-code-style.md "File order" puts module constants before helper functions and components. Fix: move it above line {{line}}, beside the other constants.',
    },
    schema: [],
  },
  create(context) {
    return {
      Program(program) {
        let firstConstant = null;
        let firstFunction = null;
        for (const statement of program.body) {
          const node = unwrapExport(statement);
          if (
            node.type === "TSInterfaceDeclaration" ||
            node.type === "TSTypeAliasDeclaration"
          ) {
            if (firstConstant && !usesTypeof(node)) {
              context.report({
                node,
                messageId: "typeAfterConstant",
                data: { line: firstConstant.loc.start.line },
              });
            }
          } else if (node.type === "FunctionDeclaration") {
            firstFunction ??= node;
          } else if (node.type === "VariableDeclaration") {
            if (isFunctionValue(node)) {
              firstFunction ??= node;
            } else if (!isStyleSheet(node)) {
              firstConstant ??= node;
              if (firstFunction) {
                context.report({
                  node,
                  messageId: "constantAfterFunction",
                  data: { line: firstFunction.loc.start.line },
                });
              }
            }
          }
        }
      },
    };
  },
};
