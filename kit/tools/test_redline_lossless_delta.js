'use strict';
const assert=require('assert');
const D=require('../../apps/redline/m-lossless-delta');
const w=400,h=130;
let seed=123456;
function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed;}
// Independent reference: one smallest enclosing box per original horizontal band.
function classicReference(a,b) {
    const out=[];
    [[0,20],[20,60],[60,h]].forEach(band=>{
        let x0=w,x1=-1,y0=h,y1=-1;
        for(let y=band[0];y<band[1];y++) for(let x=0;x<w;x++){
            const p=(y*w+x)*4;
            if(a.readUInt32LE(p)===b.readUInt32LE(p)) continue;
            x0=Math.min(x,x0); x1=Math.max(x,x1); y0=Math.min(y,y0); y1=Math.max(y,y1);
        }
        if(x1>=0) out.push({x:x0,y:y0,w:x1-x0+1,h:y1-y0+1});
    });
    return out;
}
function check(a,b){
    const diff=D.compare(a,b,w,h);
    assert.deepStrictEqual(diff.classic, classicReference(a,b));
    const rs=diff.lossless, result=Buffer.from(b);
    assert(rs.length<=12);
    rs.forEach(r=>{
        assert(r.x>=0&&r.y>=0&&r.w>0&&r.h>0&&r.x+r.w<=w&&r.y+r.h<=h);
        for(let y=r.y;y<r.y+r.h;y++)a.copy(result,(y*w+r.x)*4,(y*w+r.x)*4,(y*w+r.x+r.w)*4);
    });
    assert(result.equals(a),'lossless reconstruction');
    return rs.reduce((n,r)=>n+D.cost(r),0);
}
const b=Buffer.alloc(w*h*4),a=Buffer.from(b);
assert.strictEqual(check(a,b),0);
a[0]=255;a[(w-1)*4]=123;assert(check(a,b)<w*4);
a.fill(255);check(a,b);
for(let i=0;i<100;i++){
    const p=Buffer.from(b),q=Buffer.from(b);
    for(let k=0;k<200;k++){const n=rnd()%p.length;p[n]=rnd()&255;q[rnd()%q.length]=rnd()&255;}
    check(p,q);
}
console.log('Lossless HUD delta: 103 reconstruction cases passed');
