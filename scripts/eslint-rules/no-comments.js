// src holds no comment except a tool directive (isotes-code-style.md "No comments")
const DIRECTIVE =
  /^((eslint-(disable|enable|env)|@ts-expect-error|@ts-ignore|@ts-nocheck|fallow-ignore|prettier-ignore|@jsxImportSource)(?![a-z])|\/ <reference)/;
// ESLint reads these two from block comments only
const BLOCK_DIRECTIVE = /^(eslint|global)\s/;

function isDirective({ type, value }) {
  const text = value.replace(/^[*\s]+/, "");
  return (
    DIRECTIVE.test(text) || (type === "Block" && BLOCK_DIRECTIVE.test(text))
  );
}

// The {…} that holds nothing but this comment, or the comment itself
function removalTarget(sourceCode, comment) {
  const before = sourceCode.getTokenBefore(comment);
  if (before?.value !== "{") return comment;
  const node = sourceCode.getNodeByRangeIndex(before.range[0]);
  const isEmptyContainer =
    node?.type === "JSXExpressionContainer" &&
    node.expression.type === "JSXEmptyExpression" &&
    sourceCode.getCommentsInside(node).length === 1;
  return isEmptyContainer ? node : comment;
}

function removeFix(fixer, sourceCode, comment) {
  const { text } = sourceCode;
  const target = removalTarget(sourceCode, comment);
  const [start, end] = target.range;
  const lineStart = text.lastIndexOf("\n", start - 1) + 1;
  const newline = text.indexOf("\n", end);
  const lineEnd = newline === -1 ? text.length : newline;
  const codeBefore = text.slice(lineStart, start).trimEnd();
  const codeAfter = text.slice(end, lineEnd).trimStart();

  if (!codeBefore && !codeAfter) {
    return fixer.removeRange([lineStart, Math.min(lineEnd + 1, text.length)]);
  }
  if (!codeAfter) {
    return fixer.removeRange([lineStart + codeBefore.length, end]);
  }
  // Spaces beside a {…} are rendered text, so only the {…} goes
  if (target !== comment) return fixer.removeRange([start, end]);
  const resume = lineEnd - codeAfter.length;
  if (!codeBefore) return fixer.removeRange([start, resume]);
  // Code on both sides: keep the two tokens apart unless a bracket already does
  const from = lineStart + codeBefore.length;
  const gap = /[([{]$/.test(codeBefore) || /^[)\]},;]/.test(codeAfter);
  // A line break inside the comment can end a statement, so it stays
  const space = comment.value.includes("\n") ? "\n" : " ";
  return fixer.replaceTextRange([from, resume], gap ? "" : space);
}

module.exports = {
  meta: {
    type: "suggestion",
    fixable: "code",
    docs: { description: "Disallow comments other than tool directives" },
    messages: {
      comment:
        "Comment in src. Why: src holds tool directives only (code-style rules). Fix: say it with a name, or delete it (eslint --fix).",
    },
    schema: [],
  },
  create(context) {
    const { sourceCode } = context;

    return {
      "Program:exit"() {
        for (const comment of sourceCode.getAllComments()) {
          if (comment.type === "Shebang" || isDirective(comment)) continue;
          context.report({
            loc: comment.loc,
            messageId: "comment",
            fix: (fixer) => removeFix(fixer, sourceCode, comment),
          });
        }
      },
    };
  },
};
