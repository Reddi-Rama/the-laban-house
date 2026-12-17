import * as esbuild from 'esbuild';
import { cpSync, rmSync } from 'node:fs';
const dev = process.argv.includes('--dev');
rmSync('dist', { recursive: true, force: true });
cpSync('public', 'dist', { recursive: true });
const options = {
  entryPoints: { app: 'src/main.tsx' }, bundle: true, outdir: 'dist', format: 'iife', jsx: 'automatic',
  loader: { '.png': 'dataurl' }, minify: !dev, define: { 'process.env.NODE_ENV': dev ? '"development"' : '"production"' },
};
if (dev) {
  const ctx = await esbuild.context(options);
  await ctx.watch();
  const { port } = await ctx.serve({ servedir: 'dist' });
  console.log(`http://localhost:${port}`);
} else await esbuild.build(options);
