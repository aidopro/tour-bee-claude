import {build} from 'esbuild';
await build({
  entryPoints:['server/index.ts'],
  bundle:true,
  format:'cjs',
  platform:'node',
  target:'node20',
  outfile:'dist/server.cjs',
  legalComments:'eof',
});
