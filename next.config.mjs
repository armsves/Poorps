import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const webpack = require('webpack');

/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack: (config) => {
    config.resolve.fallback = {
      ...config.resolve.fallback,
      stream: require.resolve('stream-browserify'),
      util: require.resolve('util'),
      assert: require.resolve('assert/'),
      '@react-native-async-storage/async-storage': false,
    };
    config.resolve.alias = {
      ...config.resolve.alias,
      'node:assert': require.resolve('assert/'),
    };
    config.plugins.push(
      new webpack.NormalModuleReplacementPlugin(/^node:assert$/, require.resolve('assert/'))
    );
    return config;
  },
};

export default nextConfig;
