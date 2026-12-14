import {build} from 'esbuild';
import {writeFileSync} from 'node:fs';
const api=(process.env.API_URL||'').replace(/\/+$/,'');
if(!/^https:\/\/[a-z0-9.-]+$/i.test(api))throw Error('Set API_URL to your Render web service HTTPS origin.');
await build({stdin:{contents:"import {createClient} from '@supabase/supabase-js';window.dmAuth=createClient",resolveDir:process.cwd()},bundle:true,platform:'browser',format:'iife',target:['es2020'],minify:true,outfile:'public/vendor.js'});
writeFileSync('public/config.js','window.dmApi='+JSON.stringify(api)+';');

