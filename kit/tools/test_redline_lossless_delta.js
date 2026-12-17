'use strict';
const assert=require('assert');
const D=require('../../apps/redline/m-lossless-delta');
const w=400,h=130;
let seed=123456;
function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed;}
function check(a,b){
    const rs=D.boxes(a,b,w,h), result=Buffer.from(b);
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
