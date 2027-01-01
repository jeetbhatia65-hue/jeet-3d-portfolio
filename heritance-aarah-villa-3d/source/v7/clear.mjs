import {SHOTS,S} from '/home/claude/dr/drone_copy.mjs';
const only=process.argv[2]?.split(',');const o=[];for(const s of SHOTS){if(only&&!only.includes(s.id))continue;const L=[];for(let t=0;t<=s.dur+1e-6;t+=.05){const q=s.at(t);L.push([t,q.x*S,q.h,-q.y*S,q.a,q.p,q.f])}o.push({id:s.id,L})}console.log(JSON.stringify(o));
