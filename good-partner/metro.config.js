const { getDefaultConfig } = require("expo/metro-config");
const { withNativewind } = require("nativewind/metro");
const path = require("path");

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// @supabase/supabase-js v2.106+ ships an ESM bundle (dist/index.mjs) that
// contains a dynamic import() expression for optional OpenTelemetry support.
// Hermes (the React Native JS engine) does not support dynamic import(), so
// we force Metro to resolve to the CJS bundle instead.
const defaultResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === "@supabase/supabase-js") {
    return {
      filePath: path.resolve(
        __dirname,
        "node_modules/@supabase/supabase-js/dist/index.cjs"
      ),
      type: "sourceFile",
    };
  }
  if (defaultResolveRequest) {
    return defaultResolveRequest(context, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = withNativewind(config);