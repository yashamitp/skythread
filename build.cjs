/* Optional single-file release builder. Uses only Node's standard library. */
const fs = require('node:fs');
const path = require('node:path');
const source = filename => fs.readFileSync(path.join(__dirname,filename),'utf8');
const output = path.resolve(process.argv[2] || path.join(__dirname,'..','Skythread.html'));
const mime = {png:'image/png',mp3:'audio/mpeg',woff2:'font/woff2'};
const dataURL = filename => {
  const ext = filename.split('.').pop();
  const encoded = fs.readFileSync(path.join(__dirname,filename)).toString('base64');
  return 'data:'+mime[ext]+';base64,'+encoded;
};
const notices = fs.readdirSync(path.join(__dirname,'assets'))
  .filter(name=>name.endsWith('-LICENSE.txt'))
  .map(name=>source('assets/'+name)).join('\n\n');
const styles = source('styles.css').replace(' url(assets/sky.png) center/cover','');
const page = source('index.html')
  .replace(/<link rel="preload"[^>]*>/,'')
  .replace('<link rel="stylesheet" href="styles.css">',()=>'<style>\n'+styles+'\n</style>')
  .replace(/<script src="([^"]+)"><\/script>/g,(_,file)=>'<script>\n'+source(file)+'\n</script>')
  .replace(/assets\/[\w-]+\.(?:png|mp3|woff2)/g,dataURL)
  .replace('</body>',()=>'<script type="text/plain" id="font-licenses">\n'+notices+'\n</script>\n</body>');
fs.writeFileSync(output,page,'utf8');
console.log('Standalone game saved to '+output);
