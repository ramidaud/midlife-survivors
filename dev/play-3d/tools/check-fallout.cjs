const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ctx=vm.createContext({});
for(const file of ['furniture','fallout'])vm.runInContext(fs.readFileSync(require.resolve('../'+file),'utf8'),ctx);
const hero={hp:8,maxHp:10,x:0,z:0},prefs={motion:true};
const run={ledger:{total:0,collect(n){this.total+=n;}},doors:{}};
const sounds=[],room={living:{clock:0},personality:{demo:true,notice(){}},free:()=>true};
const game=ctx.createOfficeFallout({room,hero,prefs,run,power:{pulse(){}}});
let wall=true;
game.connect({visible:()=>!wall,sound:k=>sounds.push(k)});
game.reset();
const desk={x:1,z:0,fixture:{kind:'desk'}};
game.salvage(desk);game.salvage(desk);
game.tick(1);
assert.equal(game.drops.length,1);
const snapshot=JSON.parse(JSON.stringify(game.save()));
game.reset(snapshot);game.salvage(desk);assert.equal(game.drops.length,1);
wall=false;game.tick(.3);game.tick(.1);assert.equal(game.count,1);
game.reset(game.save());game.salvage(desk);assert.equal(game.drops.length,0);
game.reset();hero.hp=8;
for(const index of [0,1,2,2,2,2]){
  room.living.fight={index,at:0,b:{hp:200},max:200};
  game.tick(.1);
  const p=game.cabinet;
  for(let j=0;j<3;j++){
    game.contact(p.x,p.z,.01,p.x,p.z);game.contact(p.x,p.z,.01,p.x,p.z);
    assert.equal(p.hp,2-j);game.tick(.26);
  }
  assert.equal(game.drops.length,1);game.tick(.9);game.tick(.3);game.tick(.05);
  assert.equal(game.drops.length,0);game.travel();
}
assert.equal(game.files,3);assert.equal(hero.hp,10);assert.equal(game.count,6);
assert.ok(sounds.includes('promotion')&&sounds.includes('cash')&&sounds.includes('spill'));
game.impact({isBoss:true,x:1,z:0});game.tick(.04);
assert.ok(game.finale);assert.equal(game.kick.x,0);
prefs.motion=false;game.impact({isBoss:true,x:1,z:0});game.tick(.04);
assert.ok(game.kick.x<0);game.tick(1);assert.equal(game.kick.x,0);assert.ok(!game.finale);
game.reset();assert.equal(game.files,0);assert.equal(game.count,0);
console.log('Furniture payouts, cabinet hits, checkpoint, cap, motion and finale passed.');
let contacts=0,pages=0;
room.furniture={contact(){contacts++;}};room.combos={paper(){pages++;}};
for(let i=0;i<4;i++){
  game.bow({x:2,z:1},i);assert.equal(game.curtain.index,i);
  game.tick(.15);assert.equal(contacts,i);
  game.tick(.16);game.tick(.82);assert.equal(contacts,i+1);
  game.tick(.5);assert.equal(game.curtain,null);
}
assert.equal(pages,4);
room.rival={};game.bow({x:2,z:1},2);game.tick(.33);assert.equal(contacts,4);
