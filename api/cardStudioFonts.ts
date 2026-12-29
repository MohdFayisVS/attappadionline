import { createHash } from "node:crypto";
export const MAX_FONT_BYTES=3*1024*1024;
export const MAX_FONT_COUNT=40;
export const MAX_FONT_TOTAL_BYTES=30*1024*1024;
export function validateStudioFont(input:unknown){
  if(!input||typeof input!=="object")throw new Error("Font file required");
  const {name,data}=input as {name?:unknown;data?:unknown};
  if(typeof name!=="string"||name.length>160||!/^[-\w .(),]+\.(ttf|otf|woff2?)$/i.test(name))throw new Error("Use a valid font filename");
  if(typeof data!=="string"||data.length>Math.ceil(MAX_FONT_BYTES/3)*4||!/^([A-Za-z0-9+/]{4})*([A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(data))throw new Error("Invalid font data or file too large");
  const bytes=Buffer.from(data,"base64");
  if(bytes.length<12||bytes.length>MAX_FONT_BYTES||bytes.toString("base64")!==data)throw new Error("Invalid font size or encoding");
  const signature=bytes.subarray(0,4).toString("hex");
  const mime:Record<string,string>={"00010000":"font/ttf","74727565":"font/ttf","4f54544f":"font/otf","774f4646":"font/woff","774f4632":"font/woff2"};
  if(!mime[signature])throw new Error("Invalid font format");
  return {id:createHash("sha256").update(bytes).digest("hex"),name,bytes:bytes.length,mime:mime[signature],data};
}
export function studioFontMetadata(font:{id:string;name:string;bytes:number;mime:string}){
  return {id:font.id,name:font.name,bytes:font.bytes,mime:font.mime};
}
