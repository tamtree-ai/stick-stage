import { config as remotion } from "@remotion/eslint-config-flat";

// Core rule 4: src/engine/** stays app-agnostic (no fs, env, or registerRoot).
// Core rule 1: rendering is frame-pure (no Math.random, Date, or state hooks).
const engineRules = {
  "no-restricted-imports": [
    "error",
    {
      patterns: [
        { group: ["node:*"], message: "engine/ must not use Node built-ins." },
        { group: ["fs", "fs/*", "path", "child_process", "os"], message: "engine/ must not touch the filesystem or OS." },
        { group: ["**/formats", "**/formats/**"], message: "The core never imports format plugins; callers pass them in `formats`." },
      ],
      paths: [
        { name: "remotion", importNames: ["registerRoot"], message: "Only src/app may call registerRoot." },
        { name: "react", importNames: ["useState", "useEffect", "useLayoutEffect", "useReducer"], message: "Frame-pure: derive visuals from (frame, props)." },
      ],
    },
  ],
  "no-restricted-globals": [
    "error",
    { name: "process", message: "engine/ must not read process or env." },
    { name: "require", message: "Use ES imports." },
  ],
  "no-restricted-properties": [
    "error",
    { object: "Math", property: "random", message: "Use seeded random() from remotion." },
    { object: "Date", property: "now", message: "Frame-pure: no wall-clock time." },
  ],
  "no-restricted-syntax": [
    "error",
    { selector: "NewExpression[callee.name='Date']", message: "Frame-pure: no wall-clock time." },
  ],
};

export default [
  { ignores: ["out/**", "node_modules/**", "public/**", "**/.venv/**", "dist/**", "pack-store/**"] },
  ...remotion,
  { files: ["src/engine/**/*.{ts,tsx}"], rules: engineRules },
  // Format plugins: same purity as the core, and only the core's public entries.
  {
    files: ["src/formats/**/*.{ts,tsx}"],
    rules: {
      ...engineRules,
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            ...engineRules["no-restricted-imports"][1].patterns.filter((p) => !p.group.includes("**/formats")),
            { group: ["**/engine/**", "!**/engine/core", "!**/engine/schemas", "!**/engine/remotion"], message: "Formats import only the core's public entries: engine/core, engine/schemas, engine/remotion." },
            { group: ["**/node", "**/node/**", "**/server/**", "**/app/**", "**/data", "**/data/**"], message: "Formats are pure: no Node adapters, service, app or bundled data." },
          ],
          paths: engineRules["no-restricted-imports"][1].paths,
        },
      ],
    },
  },
  // Tests and scripts build skit data, whose `transition` fields aren't CSS animations.
  { files: ["tests/**", "scripts/**"], rules: { "@remotion/non-pure-animation": "off" } },
];
