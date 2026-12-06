const E=require('./engine.js');global.window={};require('./data.js');let failures=[];for(let e of window.OPENINGS){let s=E.initial(e.game);for(let [i,m] of e.moves.entries()){try{s=E.apply(s,m)}catch(err){failures.push(`${e.name} ${i+1} ${m}: ${err.message}`);break}}}console.log(window.OPENINGS.length+' entries replayed');if(failures.length){console.error(failures);process.exit(1)}

const assert=require('node:assert/strict');
const draws=window.OPENINGS.filter(x=>x.draw);assert.equal(draws.length,33);assert.equal(new Set(draws.map(x=>x.moves.slice(0,x.openingLength).join(''))).size,33);
for(const e of draws.filter(x=>x.drawStatus==='terminal-example')){let s=E.initial('othello');for(const m of e.moves)s=E.apply(s,m);assert.equal(e.moves.length,60);assert.equal(s.b.filter(x=>x==='b').length,32);assert.equal(s.b.filter(x=>x==='w').length,32);assert.ok(!s.b.some((_,i)=>E.flips(s,i,'b').length||E.flips(s,i,'w').length));}
assert.equal(draws.filter(x=>x.drawStatus==='terminal-example').length,2);console.log('33 distinct draw candidates; 2 complete 32-32 games validated');
