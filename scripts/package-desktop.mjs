import {execFileSync} from 'node:child_process';
import {cpSync,mkdirSync,mkdtempSync,readFileSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';

const moduleDir=resolve('node_modules','@anthropic-ai','mcpb');
const pkg=JSON.parse(readFileSync(join(moduleDir,'package.json'),'utf8'));
const cli=join(moduleDir,typeof pkg.bin==='string'?pkg.bin:pkg.bin.mcpb);
const staging=mkdtempSync(join(tmpdir(),'tourbi-mcpb-'));
const release=resolve('release','tour-bee-claude.mcpb');
try{
 if(!existsSync('dist/server.cjs')||!existsSync('dist/web/index.html'))throw new Error('npm run build 명령으로 투어비를 먼저 빌드하세요.');
 mkdirSync(resolve('release'),{recursive:true});
 mkdirSync(join(staging,'dist'));
 cpSync('dist/server.cjs',join(staging,'dist','server.cjs'));
 cpSync('dist/web',join(staging,'dist','web'),{recursive:true});
 cpSync('manifest.json',join(staging,'manifest.json'));
 cpSync('README.md',join(staging,'README.md'));
 execFileSync(process.execPath,[cli,'pack',staging,release],{stdio:'inherit'});
}finally{
 rmSync(staging,{recursive:true,force:true});
}
