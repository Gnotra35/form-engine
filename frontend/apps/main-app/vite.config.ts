import { reactRouter } from "@react-router/dev/vite";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(({ mode }) => {
    // In production (Docker builds), use compiled dist folders
    // In development, use src folders for hot reload
    const useDistFolders = mode === 'production' || process.env.NODE_ENV === 'production';

    return {
        plugins: [reactRouter(), tsconfigPaths()],
        resolve: {
            alias: useDistFolders ? {
                "@identity-flow/design-system/styles": path.resolve(__dirname, "../../packages/design-system/src/styles"),
                "@identity-flow/design-system": path.resolve(__dirname, "../../packages/design-system/dist/index.js"),
                "@identity-flow/ui-components": path.resolve(__dirname, "../../packages/ui-components/dist/index.js"),
                "@identity-flow/shared-types": path.resolve(__dirname, "../../packages/shared-types/dist/index.js"),
            } : {
                "@identity-flow/design-system/styles": path.resolve(__dirname, "../../packages/design-system/src/styles"),
                "@identity-flow/design-system": path.resolve(__dirname, "../../packages/design-system/src"),
                "@identity-flow/ui-components": path.resolve(__dirname, "../../packages/ui-components/src"),
                "@identity-flow/shared-types": path.resolve(__dirname, "../../packages/shared-types/src"),
            },
        },
        server: {
            fs: {
                allow: ["../.."],
            },
        },
    };
});
