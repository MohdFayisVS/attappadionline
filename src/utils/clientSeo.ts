import type { NewsPost } from "../types";
import { articleContent } from "./articleContent";
import { articleShareUrl, type ArticleLanguage } from "./articleLinks";
const origin = "https://www.attappadionline.in";
const homeDesc = "Attappadi Online: local news, breaking updates, community notices, bus timings and events from the Attappadi hills in Malayalam, English and Tamil.";
const preview = origin + "/social-preview.jpg";
const publisher = {"@type":"Organization","@id":origin+"/#organization",name:"Attappadi Online",url:origin+"/",logo:{"@type":"ImageObject",url:origin+"/attappadi-mark.svg"}};
export function syncClientSeo(story: NewsPost|null,lang:ArticleLanguage){
 const content=story?articleContent(story,lang):null;
 const url=story?articleShareUrl(origin,story.id,lang):origin+"/";
 const title=content?.title||"Attappadi Online | All Around the Attappadi Hills";
 const description=content?Array.from(content.body.replace(/\s+/g," ").trim()).slice(0,180).join(""):homeDesc;
 let image=preview;
 try {if(story?.image){const u=new URL(story.image,origin); if(u.protocol==="https:"&&!u.username&&!u.password)image=u.href;}} catch {}
 const set=(attr:"name"|"property",key:string,value:string)=>{
   let meta=document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
   if(!meta){meta=document.createElement("meta");meta.setAttribute(attr,key);document.head.append(meta);}
   meta.content=value;
 };
 document.title=content?`${title} | Attappadi Online`:"Attappadi Online";
 let canonical=document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
 if(!canonical){canonical=document.createElement("link");canonical.rel="canonical";document.head.append(canonical);}
 canonical.href=url;
 set("name","description",description);set("property","og:type",story?"article":"website");set("property","og:site_name","Attappadi Online");
 set("property","og:title",title);set("property","og:description",description);set("property","og:url",url);set("property","og:image",image);set("property","og:image:alt",story&&image!==preview?title:"Attappadi Online");
 set("name","twitter:card","summary_large_image");
 document.head.querySelectorAll('meta[property="article:published_time"],meta[property="og:locale"],link[rel="alternate"][hreflang],meta[name="robots"]').forEach(n=>n.remove());
 if(story){
  set("property","article:published_time",story.publishedAt);set("property","og:locale",({ml:"ml_IN",en:"en_IN",ta:"ta_IN"})[lang]);
  for(const l of ["ml","en","ta"] as const){
   if(l==="en"?story.titleEn&&story.contentEn:l==="ml"?story.titleMl&&story.contentMl:story.titleTa&&story.contentTa){
    const link=document.createElement("link");link.rel="alternate";link.hreflang=l;link.href=articleShareUrl(origin,story.id,l);document.head.append(link);
   }
  }
 }
 document.head.querySelectorAll('script[type="application/ld+json"]').forEach(n=>n.remove());
 const json=document.createElement("script");json.type="application/ld+json";
 json.textContent=JSON.stringify(story?{"@context":"https://schema.org","@type":"NewsArticle",headline:title,description,mainEntityOfPage:url,datePublished:story.publishedAt,inLanguage:lang,author:publisher,publisher,image:[image]}:{"@context":"https://schema.org","@graph":[publisher,{"@type":"WebSite",name:"Attappadi Online",url,inLanguage:["ml","en","ta"],publisher:{"@id":publisher["@id"]}}]});
 document.head.append(json);
}
