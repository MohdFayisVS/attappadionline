import test from "node:test";
import assert from "node:assert/strict";
import { CARD_FORMATS, CARD_THEMES, searchCardSources, fitStudioText, cardSourceText, type CardSource } from "../src/utils/adminCardStudio";
const source:CardSource={id:"news-1",kind:"News",badge:"NEWS",title:{en:"Mukkali road",ml:"മുക്കാലി റോഡ്",ta:"முக்காலி சாலை"},body:{en:"",ml:"",ta:""}};
test("admin source search works across all three languages and category filters",()=>{
  for(const q of ["Mukkali","മുക്കാലി","முக்காலி"])assert.deepEqual(searchCardSources([source],q,"All"),[source]);
  assert.deepEqual(searchCardSources([source],"Mukkali","Bus"),[]);
});
test("exports standard portrait, square, story and landscape sizes",()=>{
  assert.deepEqual(CARD_FORMATS.map(f=>[f.width,f.height]),[[1080,1350],[1080,1080],[1080,1920],[1200,675]]);
  assert.equal(CARD_THEMES[0].text,"#202020");
});
test("fit retains whole text and rejects overflow",()=>{
  const measure=(line:string,size:number)=>({width:[...line].length*size*.5,actualBoundingBoxAscent:size*.8,actualBoundingBoxDescent:size*.2});
  const text="a complete long headline";
  const result=fitStudioText(text,140,90,40,10,1.2,measure);
  assert.equal(result.fits,true);assert.equal(result.lines.join(" "),text);
  assert.equal(fitStudioText(text,5,1,40,10,1.2,measure).fits,false);
});
test("summary strips markup and shortens only at word boundary",()=>{
  assert.equal(cardSourceText("<p>hello world longer</p>",12),"hello world…");
});
