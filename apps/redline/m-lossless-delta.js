'use strict';
// Exact RGBA delta transport. At most 12 rectangles per frame (client limit 16).
// No quantisation, downsampling, shader or change to the original drawing.
const cost = (r) => r.w * r.h * 4 + 8;
function compare(a,b,w,h) {
    if (a.length !== w*h*4 || b.length !== a.length) throw new Error('RGBA size mismatch');
    const A = new Uint32Array(a.buffer,a.byteOffset,w*h);
    const B = new Uint32Array(b.buffer,b.byteOffset,w*h);
    const out = [], classic = [];
    const edges = [0, Math.min(20,h), Math.min(60,h), h];
    for (let band=0;band<3;band++) {
        const parts = [];
        for (let col=0;col<4;col++) {
            const lo = Math.floor(col*w/4), hi = Math.floor((col+1)*w/4);
            let x0=hi,x1=-1,y0=h,y1=-1;
            for (let y=edges[band];y<edges[band+1];y++) {
                for (let x=lo;x<hi;x++) {
                    if (A[y*w+x]===B[y*w+x]) continue;
                    if (x<x0) x0=x; if (x>x1) x1=x;
                    if (y<y0) y0=y; if (y>y1) y1=y;
                }
            }
            if (x1>=0) parts.push({x:x0,y:y0,w:x1-x0+1,h:y1-y0+1});
        }
        if (!parts.length) continue;
        classic.push(parts.reduce((p,q) => join(p,q)));
        // Merge neighbouring rectangles when that saves bytes, including headers.
        for (let i=0;i<parts.length-1;) {
            const p=parts[i], q=parts[i+1];
            const joined=join(p,q);
            if (cost(joined)<=cost(p)+cost(q)) parts.splice(i,2,joined);
            else i++;
        }
        const whole = classic[classic.length-1];
        if (cost(whole)<=parts.reduce((n,p)=>n+cost(p),0)) out.push(whole);
        else Array.prototype.push.apply(out,parts);
    }
    return { classic, lossless: out };
}
function join(p,q) {
    const x=Math.min(p.x,q.x), y=Math.min(p.y,q.y);
    return {x,y,w:Math.max(p.x+p.w,q.x+q.w)-x,h:Math.max(p.y+p.h,q.y+q.h)-y};
}
const boxes = (a,b,w,h) => compare(a,b,w,h).lossless;
module.exports={boxes,compare,cost};
