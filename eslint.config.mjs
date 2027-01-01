import nextVitals from "eslint-config-next/core-web-vitals";

// The React Compiler rules are off: this site does not use the compiler.
const compilerRules = Object.keys(
  nextVitals.find((c) => c.plugins?.["react-hooks"]).plugins["react-hooks"].rules,
).filter((name) => !["rules-of-hooks", "exhaustive-deps"].includes(name));

const config = [
  ...nextVitals,
  {
    files: ["**/*.{js,jsx,mjs,ts,tsx,mts,cts}"],
    rules: Object.fromEntries(
      compilerRules.map((name) => [`react-hooks/${name}`, "off"]),
    ),
  },
];

export default config;
