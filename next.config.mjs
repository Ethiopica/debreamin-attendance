import path from "path";
import { fileURLToPath } from "url";

/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingRoot: path.dirname(fileURLToPath(import.meta.url)),
  serverExternalPackages: ["@pdf-lib/fontkit", "nodemailer"],
  outputFileTracingIncludes: {
    "/api/report": ["./public/fonts/**/*"],
  },
};

export default nextConfig;
