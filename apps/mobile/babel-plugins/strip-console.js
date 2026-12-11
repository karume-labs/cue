// Removes console.info / console.log / console.debug calls from a production
// bundle. console.error and console.warn stay: they report real failures.
// No package is needed, so the dependency list does not grow for this.
module.exports = function stripConsole() {
  return {
    name: "strip-console",
    visitor: {
      CallExpression(path) {
        const callee = path.get("callee");
        if (!callee.isMemberExpression()) return;
        if (!callee.get("object").isIdentifier({ name: "console" })) return;
        const property = callee.get("property");
        const method = property.isIdentifier() ? property.node.name : "";
        if (method === "error" || method === "warn") return;
        path.remove();
      },
    },
  };
};
