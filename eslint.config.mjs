import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    "node_modules/**",
    ".next/**",
    "out/**",
    "build/**",
    "public/pdf-workers/**",
    "next-env.d.ts",
  ]),
  {
    rules: {
      // Next 16's react-hooks plugin flags existing mount-time hydration
      // (localStorage, theme, online status). Rewriting those is a separate
      // pass; don't fail the framework upgrade on them.
      "react-hooks/set-state-in-effect": "warn",
    },
  },
  {
    // Colour-contrast guard rails. These patterns caused most of the ~1,000
    // WCAG contrast failures fixed in #349/#350; scripts/smoke-a11y.mjs checks
    // the rendered result in CI, these catch the usual causes as you type.
    files: ["src/app/**/*.tsx", "src/components/**/*.tsx"],
    ignores: [
      // Canvas/SVG chart palettes and image generation, not themed text.
      "src/components/research-workspace/PropertyCharts.tsx",
      "src/components/research-workspace/ClinicalPulse.tsx",
    ],
    rules: {
      "no-restricted-syntax": [
        "error",
        ...[
          ["Literal", "value"],
          ["TemplateElement", "value.raw"],
        ].flatMap(([node, field]) => [
          {
            selector: `${node}[${field}=/(^|[\\s:'"])text-ink\\/[1-5][0-9](?![0-9])/]`,
            message:
              "text-ink below /60 fails 4.5:1 contrast in light mode. Use text-ink-subtle (muted) or text-ink-muted.",
          },
          {
            selector: `${node}[${field}=/(^|[\\s:'"])text-accent(-[a-z]+)?\\/[0-9]+(?![0-9])/]`,
            message:
              "Faded accent text fails contrast on light surfaces. Use the full colour (text-accent, text-accent-blue, ...).",
          },
        ]),
        {
          selector: "Property[key.name='color'] > Literal[value=/^#[0-9a-fA-F]{3,8}$/]",
          message:
            "A fixed hex text colour can't adapt to the light theme. Use a theme token: var(--hue-green), var(--accent-indigo), etc. (see globals.css).",
        },
        {
          selector: "JSXAttribute[name.name=/^(accent|color)$/] > Literal[value=/^#[0-9a-fA-F]{3,8}$/]",
          message:
            "A fixed hex colour prop can't adapt to the light theme. Pass a theme token: var(--hue-green), var(--accent-indigo), etc.",
        },
      ],
    },
  },
]);

export default eslintConfig;
