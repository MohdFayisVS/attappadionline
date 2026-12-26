import { chromium } from 'playwright';
import fs from 'node:fs/promises';
const site='https://www.attappadionline.in';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-dev-shm-usage']});
await fs.mkdir('mobile-proof',{recursive:true});
let results=[];
async function report(page, name,width,lang,shot=true){
  // Wait for webfonts and stable content, without requiring all lazy images.
  await page.evaluate(()=>document.fonts.ready);
  const result=await page.evaluate(()=>{
    const W=document.documentElement.clientWidth; const a=document.querySelector('.ao-masthead-calendar')?.getBoundingClientRect(),b=document.querySelector('.ao-header-languages')?.getBoundingClientRect();const overlap=!!(a&&b&&a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top);
    const nodes=[...document.querySelectorAll('body *')].map(x=>({tag:x.tagName,cls:typeof x.className==='string'?x.className.slice(0,140):'',r:x.getBoundingClientRect()}))
     .filter(x=>x.r.width>0&&x.r.height>0&&(x.r.right>W+2||x.r.left<-2)&&x.tag!=='SVG'&&x.tag!=='PATH')
     .sort((a,b)=>b.r.right-a.r.right);
    return {overlap,viewport:W,scroll:document.documentElement.scrollWidth,overflows:nodes.slice(0,8).map(x=>({tag:x.tag,cls:x.cls,left:Math.round(x.r.left),right:Math.round(x.r.right),width:Math.round(x.r.width)})),missingAlt:[...document.querySelectorAll('img')].filter(i=>!i.hasAttribute('alt')).length,latest:document.querySelectorAll('[aria-labelledby="homepage-latest-heading"] article').length,older:document.querySelectorAll('[aria-labelledby="homepage-news-heading"] li').length,archiveRows:document.querySelectorAll('.ao-news-archive-row').length,head:Math.round(document.querySelector('header')?.getBoundingClientRect().height||0),adsBelowNews:!!document.querySelector('.ao-sponsored')&&document.querySelector('.ao-sponsored').getBoundingClientRect().top>=document.querySelector('main').getBoundingClientRect().bottom};
  });
  const record={name,width,lang,...result};
  results.push(record); console.log('MOBILE-RESULT '+JSON.stringify(record));
  if(shot)await page.screenshot({path:'mobile-proof/'+width+'-'+lang+'-'+name+'.png',fullPage:false,animations:'disabled'});
}
for(const [width,lang] of [[320,'ml'],[360,'ml'],[390,'ta'],[412,'en']]){
 const ctx=await browser.newContext({viewport:{width,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,locale:'en-IN'});
 await ctx.addInitScript(l=>{try{localStorage.setItem('attappadi_language',l)}catch{}},lang);
 await ctx.route('**/api/**',r=>r.request().method()==='GET'?r.continue():r.fulfill({status:200,contentType:'application/json',body:'{}'}));
 const page=await ctx.newPage();page.on('pageerror',e=>console.log('PAGE-ERROR '+e.message));
 try{
  await page.goto(site+'/',{waitUntil:'domcontentloaded',timeout:35000});
  await page.locator('#homepage-news-heading').waitFor({timeout:25000});
  await page.locator('.ao-news-archive-row').first().waitFor({timeout:25000}); await page.locator('#homepage-latest-heading').waitFor({timeout:15000});
  await report(page,'home',width,lang); await page.locator('.ao-header-weather summary').click(); await report(page,'weather',width,lang); await page.locator('.ao-header-weather summary').click();
  await page.getByRole('button',{name:'Browse sections'}).click();await report(page,'nav',width,lang);
  await page.getByRole('button',{name:/^More/}).click();await report(page,'more',width,lang);
  await page.getByRole('navigation',{name:'Primary navigation'}).getByRole('button',{name:'All News',exact:true}).click();await page.locator('.ao-news-archive-row').nth(12).waitFor({timeout:25000});await report(page,'archive',width,lang);
  for(const [name,path] of [['notices','/notices/'+lang],['about','/about/'+lang],['contact','/contact/'+lang],['editorial','/editorial-policy/'+lang],['privacy','/privacy/'+lang],['article','/news/'+lang+'/news_1798291906935']]){
   await page.goto(site+path,{waitUntil:'domcontentloaded',timeout:25000});await page.locator('main h1').first().waitFor({timeout:20000});await report(page,name,width,lang);
  }
 }catch(e){console.log('CHECK-ERROR '+width+' '+lang+' '+e.message);results.push({width,lang,error:e.message})}
 await ctx.close();
}
await browser.close();
await fs.writeFile('mobile-proof/results.json',JSON.stringify(results,null,2));
console.log('MOBILE-SUMMARY '+JSON.stringify({checks:results.length,overflow:results.filter(x=>x.scroll>x.viewport+1).length,errors:results.filter(x=>x.error).length,overlaps:results.filter(x=>x.overlap).length}));
