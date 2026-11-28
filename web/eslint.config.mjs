import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/**
 * Words that must not reach a patient, professional or organisation.
 *
 * These are how Swift HELP is described to investors, and they were on the
 * public pricing page until a tester reported them: a platform is not sold
 * to the people using it on the strength of how many ways it earns. They
 * came off once; this is what stops them coming back, because the next
 * person to write marketing copy will not have read that report.
 *
 * "Platform fee" is here for a different reason. It is the internal name for
 * the commission, and that is exactly how it leaked: somebody copied the
 * admin screen's wording onto a page a professional reads. Customer-facing
 * copy says "commission on the final chargeable consultation amount".
 */
const INVESTOR_LANGUAGE = [
  ["multi[- ]revenue", 'Swift HELP is not sold to its users on how many ways it earns. Say what they get.'],
  ["revenue model", "That framing is for investors, not for customers."],
  ["investor", "Investor framing does not belong in customer-facing copy."],
  ["fraud scoring", "Internal risk machinery. Say what protects the customer instead."],
  ["platform placement", 'Say what the professional gets: "Listed above Starter professionals in patient search, shown as promoted".'],
  ["platform fee", 'Customer-facing copy says "commission on the final chargeable consultation amount".'],
];

const restricted = INVESTOR_LANGUAGE.flatMap(([pattern, why]) => {
  const message = `"${pattern.replace("[- ]", " ")}" is investor or internal language. ${why}`;
  return [
    // String literals: page copy, metadata descriptions, feature lists.
    { selector: `Literal[value=/${pattern}/i]`, message },
    { selector: `TemplateElement[value.raw=/${pattern}/i]`, message },
    // Text sitting directly in JSX.
    { selector: `JSXText[value=/${pattern}/i]`, message },
  ];
});

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
  {
    name: "swifthelp/customer-facing-language",
    files: ["src/app/**/*.{ts,tsx}", "src/components/**/*.{ts,tsx}"],
    // The admin platform is internal: administrators configure the platform
    // fee and read fraud scores, and those are the right words there.
    ignores: ["src/app/super-admin-platform/**"],
    rules: {
      "no-restricted-syntax": ["error", ...restricted],
    },
  },
]);

export default eslintConfig;
