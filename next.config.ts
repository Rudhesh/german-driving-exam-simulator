import type { NextConfig } from 'next';
import { networkInterfaces } from 'node:os';

const localAddresses = Object.values(networkInterfaces())
  .flat()
  .filter((address) => address?.family === 'IPv4' && !address.internal)
  .map((address) => address!.address);

const config: NextConfig = {
  // Keep the bottom-left keyboard hints visible during local development.
  devIndicators: false,
  allowedDevOrigins: ['127.0.0.1', ...localAddresses],
};

export default config;
