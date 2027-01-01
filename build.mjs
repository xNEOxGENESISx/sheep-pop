// Copies site/ to dist/ and writes the social-card tags with an absolute address.
// SITE_URL comes from the Cloudflare build variables, e.g. https://sheep-pop.example.workers.dev
import {cpSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
const url=(process.env.SITE_URL||process.env.CF_PAGES_URL||'').replace(/\/+$/,'');
rmSync('dist',{recursive:true,force:true});cpSync('site','dist',{recursive:true});
if(url&&!/^https:\/\/[\w.-]+(\/[\w./-]*)?$/.test(url))throw new Error('SITE_URL must look like https://example.com');
if(!url)console.warn('SITE_URL is not set: X and LINE will not show the preview image yet.');
const d='羊と遊べる2027年の年賀カード。文字をぜんぶ飛ばすと、いいことが待っています。';
const og=[['og:type','website'],['og:title','SHEEP POP! 2027'],['og:description',d],...(url?[['og:url',url+'/'],['og:image',url+'/og.png'],['og:image:width','1200'],['og:image:height','630']]:[])].map(([k,v])=>`<meta property="${k}" content="${v}">`).join('\n')+'\n<meta name="twitter:card" content="summary_large_image">';
const html=readFileSync('dist/index.html','utf8').replace(/<meta name="claude:search"[^>]*>\n/,'').replace('<!--og-->',og);
writeFileSync('dist/index.html',html);console.log('Built dist/'+(url?' for '+url:''));
