import test from "node:test";
import assert from "node:assert/strict";
import { validateStudioFont, studioFontMetadata } from "../api/cardStudioFonts.js";
import { requiresAdmin } from "../api/middleware/routePolicy.js";
test("private font routes require admin authentication",()=>{
 for(const [method,path] of [["GET","/admin/card-fonts"],["GET","/admin/card-fonts/"+"a".repeat(64)],["POST","/admin/card-fonts"],["DELETE","/admin/card-fonts/"+"a".repeat(64)]])assert.equal(requiresAdmin(method,path),true);
});
test("font validation restricts formats and strips binary from list metadata",()=>{
 const data=Buffer.from("000100000000000000000000","hex").toString("base64");
 const f=validateStudioFont({name:"FKL-Nerma-Regular.ttf",data});
 assert.equal(f.mime,"font/ttf");assert.equal(f.id.length,64);assert.equal("data" in studioFontMetadata(f),false);
 for(const input of [{name:"../bad.ttf",data},{name:"file.svg",data},{name:"font.ttf",data:Buffer.from("<svg>unsafe</svg>").toString("base64")},{name:"font.ttf",data:"="}])assert.throws(()=>validateStudioFont(input));
});
