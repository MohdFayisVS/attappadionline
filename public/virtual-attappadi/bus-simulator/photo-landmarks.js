// The image mappings associate a documented 2022 Mapillary photograph with a plausible mapped facade.
// Capture positions are known; exact building correspondence/dimensions are not a survey.
// See credits.html for individual sources and CC BY-SA 4.0 rights.
export const facadeKey=(x,z)=>x.toFixed(1)+','+z.toFixed(1);
export function makeFacadeIndex(photos){return new Map(photos.map(p=>[facadeKey(p.x,p.z),p]))}
export function facadeFor(index,f){return index.get(facadeKey(f[1],f[2]))}
export function facadeQuad(f,photo,heightAt){
 const ring=f[9],a=ring[photo.edge],b=ring[(photo.edge+1)%ring.length],y=heightAt(f[1],f[2]),top=y+photo.h;
 if(!a||!b)return null;
 const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2,dx=mx-f[1],dz=mz-f[2],norm=Math.hypot(dx,dz)||1,ox=dx/norm*.045,oz=dz/norm*.045;
 const y0=Math.min(top-.6,heightAt(a[0],a[1])-.55),y1=Math.min(top-.6,heightAt(b[0],b[1])-.55),low=photo.low||0;
 const lo0=y0+(top-y0)*low,lo1=y1+(top-y1)*low;
 const v=[[a[0]+ox,lo0,a[1]+oz],[b[0]+ox,lo1,b[1]+oz],[b[0]+ox,top,b[1]+oz],[a[0]+ox,top,a[1]+oz]];
 return photo.flip?[v[1],v[0],v[3],v[2]]:v;
}
export function atlasRect(tile) {return {x:(tile%4)*512+2,y:Math.floor(tile/4)*384+2,w:508,h:380}}
export function atlasUV(tile){const r=atlasRect(tile);return [r.x/2048,1-(r.y+r.h)/768,(r.x+r.w)/2048,1-r.y/768]}
// Canvas fallback: two triangles within a projected quadrilateral, not a view-facing billboard.
export function drawFacade(ctx,image,tile,points,opacity=1){
 if(!image?.complete||!image.naturalWidth||points.some(p=>!p))return false;
 const [bl,br,tr,tl]=points,r=atlasRect(tile);
 if(Math.max(...points.map(p=>p.x))-Math.min(...points.map(p=>p.x))<3)return false;
 const src=[[r.x,r.y+r.h],[r.x+r.w,r.y+r.h],[r.x+r.w,r.y],[r.x,r.y]];
 const tri=(a,b,c)=>{
  const [u0,v0]=src[a],[u1,v1]=src[b],[u2,v2]=src[c],p=points[a],q=points[b],t=points[c],du1=u1-u0,dv1=v1-v0,du2=u2-u0,dv2=v2-v0,den=du1*dv2-du2*dv1;
  if(Math.abs(den)<.001)return;
  const A=((q.x-p.x)*dv2-(t.x-p.x)*dv1)/den,B=((q.y-p.y)*dv2-(t.y-p.y)*dv1)/den,C=(du1*(t.x-p.x)-du2*(q.x-p.x))/den,D=(du1*(t.y-p.y)-du2*(q.y-p.y))/den;
  ctx.save();ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.lineTo(t.x,t.y);ctx.closePath();ctx.clip();ctx.globalAlpha=opacity;ctx.transform(A,B,C,D,p.x-A*u0-C*v0,p.y-B*u0-D*v0);ctx.drawImage(image,0,0);ctx.restore();
 };
 tri(0,1,2);tri(0,2,3);return true;
}
