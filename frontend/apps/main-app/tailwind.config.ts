import baseConfig from '../../tailwind.config.base.js'

/** @type {import('tailwindcss').Config} */
export default {
    ...baseConfig,
    content: [
        "./app/**/*.{js,jsx,ts,tsx}",
        "../../packages/design-system/src/**/*.{js,jsx,ts,tsx}",
        "../../packages/ui-components/src/**/*.{js,jsx,ts,tsx}",
    ],
}
