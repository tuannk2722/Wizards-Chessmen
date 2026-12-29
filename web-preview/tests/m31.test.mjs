import test from 'node:test'
import assert from 'node:assert/strict'
import { Chess } from 'chess.js'
import { BoxGeometry, Mesh, MeshStandardMaterial, PerspectiveCamera, Texture, Vector3 } from 'three'
import { disposeModels } from '../game/scaledPieces.ts'
import { Match } from '../game/match.ts'
import { perspectiveFit, presets, jumpFit } from '../game/view.ts'
import { gameDir, runtime, workDir } from '../scripts/m31-lock.mjs'
import { center, squareAt, squares } from '../game/marks.ts'
import { bounds, facing, planMotion } from '../game/motion.ts'

test('Shared meshes, promoted clones and textures are released exactly once',()=>{
  const map=new Texture()
  const piece=new Mesh(new BoxGeometry(),new MeshStandardMaterial({map}))
  const other=new Mesh(piece.geometry,piece.material.clone())
  const resources=[map,piece.geometry,piece.material,other.material]
  const calls=resources.map(()=>0)
  resources.forEach((item,i)=>item.addEventListener('dispose',()=>calls[i]++))
  disposeModels([piece,piece.clone(),other])
  assert.deepEqual(calls,[1,1,1,1])
})

test('T-19 · Keep approved game outputs and inputs read-only',()=>{
  for (const name of ['r5','R5','r6b','R6B','measure70','BOARD','pieces','../r5','r6b.','r6b/final',
    'm32-r6','M32-R6','m32-r6.','m32-r6/qa','m33b-r2','M33B-R2','m33cd-r1','M33CD-R1',
    'f-r2','F-R2',runtime.take,runtime.take.toUpperCase()])
    assert.throws(()=>workDir(name))
  assert.equal(runtime.status,'approved')
  assert.equal(gameDir().href,gameDir(runtime.take).href)
  assert.ok(gameDir().pathname.endsWith('/m31/'+runtime.take+'/'))
  assert.ok(gameDir('f-r2').pathname.endsWith('/m31/f-r2/'))
  assert.throws(()=>gameDir('../'+runtime.take))
  assert.ok(workDir('play01').pathname.endsWith('/m31/play01/'))
})

test('CAM-01 · Both close presets keep the board and ranks inside the viewport',()=>{
  const camera=new PerspectiveCamera(40,1,.01,4)
  for(const [w,h] of [[1094,747],[974,664],[390,390],[335,435],[1280,400]]){
    for(const p of presets.filter(p=>p.distance)){
      for(const yaw of [-45,0,45,135,180,225]){
        const a=yaw*Math.PI/180, e=p.elevation*Math.PI/180
        const {fov,offset}=perspectiveFit(w,h,a,e,p.distance,p.fill)
        camera.fov=fov
        camera.setViewOffset(w,h,0,offset,w,h)
        camera.position.setFromSphericalCoords(p.distance,Math.PI/2-e,a)
        camera.lookAt(0,0,0)
        camera.updateMatrixWorld()
        for(const [extent,height] of [[.28,0],[.28,.098],[.359,-.103],[.359,.020]]){
          for(const x of [-extent,extent]) for(const z of [-extent,extent]){
            const point=new Vector3(x,height,z).project(camera)
            assert.ok(Math.max(Math.abs(point.x),Math.abs(point.y),Math.abs(point.z))<1,p.name)
          }
        }
        for(const file of [-1,1]) for(const rank of [-1,1]){
          const points=[new Vector3(.245*file,0,.245*rank),new Vector3(.105*file,0,.175*rank)]
          camera.zoom=jumpFit(camera,points)
          camera.updateProjectionMatrix()
          for(const p of points) for(const dx of [-.056,.056]) for(const dz of [-.056,.056]){
            const v=new Vector3(p.x+dx,.227,p.z+dz).project(camera)
            assert.ok(Math.max(Math.abs(v.x),Math.abs(v.y))<1,p.name)
          }
          camera.zoom=1
          camera.updateProjectionMatrix()
        }
      }
    }
  }
})

function play(game, ...steps) {
  let tx
  for (const step of steps) {
    const from = step.slice(0,2), to = step.slice(2,4)
    tx = game.commit(game.position, {from, to, promotion:step[4]})
    assert.ok(tx, step)
    assert.equal(new Set(tx.after.men.map(p=>p.id)).size, tx.after.men.length)
  }
  return tx
}
const at = (game, square) => game.position.men.find(m=>m.square===square)
const targets = (game, square) => game.legalMoves(square).map(m=>m.to)

test('T-07 · Start, stale commands, pins and check evasion', () => {
  const game = new Match(), initial = game.position
  assert.equal(initial.fen, 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1')
  assert.equal(initial.men.length, 32)
  assert.equal(initial.men.flatMap(p=>game.legalMoves(p.square)).length, 20)
  for (const [from,to] of [['a7','a6'],['a2','a5'],['e1','e2']])
    assert.equal(game.commit(initial,{from,to}),null)
  assert.equal(game.position, initial)
  const step = {from:'e2',to:'e4'}
  assert.equal(new Match().commit(initial,step),null)
  const tx = game.commit(initial,step)
  assert.equal(game.commit(initial,step),null)
  assert.equal(tx.after.history.length,1)
  assert.throws(()=>{tx.after.men[0].square='a1'})
  const pinned = new Match('k3r3/8/8/8/8/8/4R3/4K3 w - - 0 1')
  assert.ok(!targets(pinned,'e2').includes('d2'))
  assert.ok(targets(pinned,'e2').includes('e8'))
  const checked = new Match('k3r3/8/8/8/8/8/2B5/4K3 w - - 0 1')
  assert.equal(checked.position.check,'e1')
  assert.deepEqual(targets(checked,'c2'),['e4'])
  assert.equal(play(checked,'c2e4').after.check,'a8') // Interpose and check the other king.
})

test('M2 · Verify b8e5 fixture', () => {
  const game = new Match('1q4k1/8/8/4N3/8/8/8/6K1 b - - 0 1')
  const tx = play(game,'b8e5')
  assert.equal(tx.move.san,'Qxe5')
  assert.equal(tx.after.fen,'6k1/8/8/4q3/8/8/8/6K1 w - - 0 2')
})

test('T-08 · Both colors, both castles, check and attacked transit', () => {
  for(const [color,rank] of [['w',1],['b',8]]) {
    for(const [dest,rook,end,san] of [['g','h','f','O-O'],['c','a','d','O-O-O']]){
      const game = new Match('r3k2r/8/8/8/8/8/8/R3K2R '+color+' KQkq - 0 1')
      const id = at(game,rook+rank).id
      const tx=play(game,'e'+rank+dest+rank)
      assert.equal(tx.move.san,san)
      const plan=planMotion(tx)
      assert.equal(plan.route,'castle')
      for(let i=0;i<=60;i++){
        const poses=plan.sample(plan.duration*i/60)
        const kingPos=poses.find(p=>p.man.id==='e'+rank).position
        const rookPos=poses.find(p=>p.man.id===id).position
        assert.ok(poses.every(p=>p.position.y===0))
        assert.ok(Math.abs(kingPos.z)*1000+bounds.k.z<280)
        assert.ok(Math.abs(kingPos.x-rookPos.x)*1000>bounds.k.x+bounds.r.x ||
          Math.abs(kingPos.z-rookPos.z)*1000>bounds.k.z+bounds.r.z)
      }
      checkEnd(tx,plan)
      assert.equal(at(game,end+rank).id,id)
      assert.equal(at(game,dest+rank).type,'k')
    }
  }
  for (const row of ['k3r3','k4r2','k5r1']) {
    const game = new Match(row+'/8/8/8/8/8/8/4K2R w K - 0 1')
    assert.ok(!targets(game,'e1').includes('g1'))
  }
})

test('T-09 · En passant, expiry and discovered attack', () => {
  const game = new Match()
  play(game,'e2e4','a7a6','e4e5','d7d5')
  const later = new Match(game.position.fen)
  const tx = play(game,'e5d6')
  assert.equal(tx.move.san,'exd6')
  assert.equal(at(game,'d5'),undefined)
  assert.equal(at(game,'d6').id,'e2')
  play(later,'a2a3','a6a5')
  assert.ok(!targets(later,'e5').includes('d6'))
  assert.ok(!targets(new Match('k3r3/8/8/3pP3/8/8/8/4K3 w - d6 0 1'),'e5').includes('d6'))
  const black = new Match('4k3/8/8/8/3pP3/8/8/4K3 b - e3 0 1')
  play(black,'d4e3')
  assert.equal(at(black,'e4'),undefined)
})

test('T-10 · Promotion both ways with and without capture, cancellation', () => {
  for(const [color,fen,from,rank] of [
    ['w','1r2k3/P7/8/8/8/8/8/4K3 w - - 0 1','a7',8],
    ['b','4k3/8/8/8/8/8/p7/1R2K3 b - - 0 1','a2',1]
  ]) for(const file of 'ab') for(const p of 'qrbn') {
    const game = new Match(fen), before = game.position, to = file+rank
    assert.equal(game.commit(before,{from,to}),null)
    assert.equal(game.commit(before,{from,to,promotion:'k'}),null)
    assert.equal(game.position,before)
    play(game,from+to+p)
    assert.deepEqual(at(game,to),{type:p,color,square:to,id:from})
  }
})

test('T-11 · Mate before 50-move rule, pat, insufficient, repetition, 100 plies', () => {
  const mate = new Match('7k/8/5KQ1/8/8/8/8/8 w - - 99 51')
  assert.equal(play(mate,'g6g7').after.result,'mate')
  assert.equal(new Match('7k/5K2/6Q1/8/8/8/8/8 b - - 0 1').position.result,'stalemate')
  assert.equal(new Match('7k/8/5KB1/8/8/8/8/8 w - - 0 1').position.result,'material')
  assert.equal(play(new Match('7k/8/5KQ1/8/8/8/8/8 w - - 99 51'),'g6g5').after.result,'fifty')
  const game = new Match(), loop = ['g1f3','g8f6','f3g1','f6g8']
  assert.equal(play(game,...loop).after.result,null)
  assert.equal(play(game,...loop).after.result,'repetition')
  assert.deepEqual(game.legalMoves('e2'),[])
  assert.equal(game.commit(game.position,{from:'e2',to:'e4'}),null)
})

test('T-11 · Only a legal en passant right distinguishes two positions', () => {
  const loop = ['g1f3','g8f6','f3g1','f6g8']
  for (const [rank,expected] of [['k3r1n1','repetition'],['k5n1',null]]) {
    const game = new Match(rank+'/3p4/8/4P3/8/8/8/4K1N1 b - - 0 1')
    assert.equal(play(game,'d7d5',...loop,...loop).after.result,expected)
  }
})

test('T-13 · All 30 attacker and victim pairs keep identity', () => {
  for (const type of 'kqrbnp') for (const victim of 'qrbnp') {
    const chess = new Chess()
    chess.clear()
    const to = type==='n'?'f5':type==='r'?'d5':'e5'
    if (type!=='k') chess.put({type:'k',color:'w'},'b1')
    chess.put({type:'k',color:'b'},'a8')
    chess.put({type:'p',color:'w'},'a2') // Avoid a dead position before KxB or KxN.
    chess.put({type,color:'w'},'d4')
    chess.put({type:victim,color:'b'},to)
    assert.ok(!chess.isAttacked('a8','w'))
    const game = new Match(chess.fen())
    const tx = play(game,'d4'+to)
    assert.equal(tx.move.captured,victim)
    assert.equal(at(game,to).id,'d4')
    assert.equal(tx.after.men.length,tx.before.men.length-1)
    const plan=planMotion(tx)
    assert.ok(!plan.sample(plan.duration/2).find(p=>p.man.square===to).visible)
    checkEnd(tx,plan)
  }
})

function checkEnd(tx,plan=planMotion(tx)) {
  const end=plan.sample(plan.duration).filter(p=>p.visible)
  assert.equal(end.length,tx.after.men.length)
  for(const p of end){
    const man=tx.after.men.find(m=>m.id===p.man.id)
    assert.ok(p.position.distanceTo(center(man.square))<1e-10)
    assert.ok(Math.cos(p.yaw-facing(tx.after,man))>1-1e-10)
  }
}

test('VIS-04 · 64 centres, corners, boundaries and picking on a 560 mm plane',()=>{
  for (const square of squares) {
    const c=center(square)
    assert.equal(c.y,0)
    for (const x of [-.034999,0,.034999]) for(const z of [-.034999,0,.034999])
      assert.equal(squareAt(c.clone().add(new Vector3(x,0,z))),square)
  }
  for(const sign of [-1,1]){
    assert.equal(squareAt(new Vector3(.28*sign,0,0)),null)
    assert.equal(squareAt(new Vector3(0,0,.28*sign)),null)
  }
  assert.ok(center('a1').distanceTo(new Vector3(-.245,0,.245))<1e-10)
  assert.ok(center('h8').distanceTo(new Vector3(.245,0,-.245))<1e-10)
})

test('ANIM-04 · Discovered double check, evasion, last rank and promotion',()=>{
  const game=new Match('4k3/8/8/8/8/8/4B3/K3R3 w - - 0 1')
  const double=play(game,'e2b5')
  assert.deepEqual([...double.after.checkers].sort(),['b5','e1'])
  const looksAt=(g,square,target)=>{
    const yaw=facing(g.position,at(g,square))
    const delta=center(target).sub(center(square)).normalize()
    assert.ok(new Vector3(Math.sin(yaw),0,Math.cos(yaw)).distanceTo(delta)<1e-10)
  }
  looksAt(game,'b5','e8')
  checkEnd(double)
  checkEnd(play(game,'e8f8'))
  looksAt(game,'b5','b6')
  const back=new Match('8/6k1/8/8/8/8/8/R6K w - - 0 1')
  checkEnd(play(back,'a1a8'))
  assert.equal(back.position.check,null)
  looksAt(back,'a8','g7')
  checkEnd(play(back,'g7f6'))
  looksAt(back,'a8','f6')
  checkEnd(play(back,'a8a5'))
  looksAt(back,'a5','a6')
  for (const choice of 'qrbn') {
    const g=new Match('1r2k3/P7/8/8/8/8/8/4K3 w - - 0 1')
    checkEnd(play(g,'a7b8'+choice))
    looksAt(g,'b8','e8')
  }
  const ep=play(new Match(),'e2e4','a7a6','e4e5','d7d5','e5d6')
  assert.ok(!planMotion(ep).shifts.has('d7'))
  checkEnd(ep)
})

test('ANIM-04 · All crossed corners, both colours, both flanks and every F0 footprint',()=>{
  const tx=play(new Match(),'e2e4','e7e5','f1b5')
  const plan=planMotion(tx)
  assert.deepEqual([...plan.shifts.keys()].sort(),['d2','e1','f2'])
  for(let i=0;i<=60;i++) for(const p of plan.sample(plan.duration*i/60)) assert.equal(p.position.y,0)
  checkEnd(tx)
  for (const type of 'pkbq') for (const flank of 'prnbqk') {
    // A king moves a single square. A second king on either flank
    // would already attack both endpoints, so no such route exists.
    if(type==='k' && flank==='k')continue
    for (const [from,to] of [['a1','h8'],['a8','h1'],['h1','a8'],['h8','a1']]) {
      // Stress geometry independently of move legality with fourteen occupied flanks.
      const color=from[1]==='1'?'w':'b'
      const mover={square:from,id:from,type,color}
      const others=squares.filter(s=>{
        const x=Math.abs(s.charCodeAt(0)-from.charCodeAt(0)),z=Math.abs(s[1]-from[1])
        return Math.abs(x-z)===1
      }).map(square=>({square,id:square,type:flank,color}))
      const king={square:'b4',type:'k',color:color==='w'?'b':'w',id:'enemy'}
      const pos=square=>({checkers:[],men:[{...mover,square},...others,king]})
      const route=planMotion({before:pos(from),after:pos(to),move:{from,to}})
      assert.ok(others.every(p=>route.shifts.has(p.id)))
      const normal=center(to).sub(center(from)).normalize().applyAxisAngle(new Vector3(0,1,0),Math.PI/2)
      const b=bounds[flank]
      for(const p of others){
        const {offset,yaw}=route.shifts.get(p.id)
        // Check every vertex of the footprint after the actual turn, including
        // flank pieces that can now keep a non-cardinal back-rank heading.
        for(const sx of [-1,1])for(const sz of [-1,1])
          for(const [x,z] of [[b.x,Math.min(b.z,b.d-b.x)],[Math.min(b.x,b.d-b.z),b.z]]){
            const corner=new Vector3(sx*x,0,sz*z).applyAxisAngle(new Vector3(0,1,0),yaw)
              .addScaledVector(offset,1000)
            assert.ok(Math.max(Math.abs(corner.x),Math.abs(corner.z))<35)
            const relative=center(p.square).sub(center(from)).multiplyScalar(1000).add(corner)
            assert.ok(Math.abs(relative.dot(normal))>bounds[type].d/Math.SQRT2+.69)
          }
      }
    }
  }
})

test('T-14 · All 336 knight displacements × 16 blocker masks, with captures at destination',()=>{
  let cases=0
  for(const from of squares) for(const to of squares){
    const dx=to.charCodeAt(0)-from.charCodeAt(0), dz=Number(to[1])-Number(from[1])
    if(Math.abs(dx*dz)!==2)continue
    const file=from.charCodeAt(0), rank=Number(from[1])
    const at=(x,z)=>String.fromCharCode(file+x)+(rank+z)
    const [x,z]=Math.abs(dx)===2?[Math.sign(dx),0]:[0,Math.sign(dz)]
    const route=[at(x,z),at(2*x,2*z),at(dx-2*x,dz-2*z),at(dx-x,dz-z)]
    for(let mask=0;mask<16;mask++){
      const man={id:from,type:'n',square:from,color:'w'}
      const others=route.flatMap((square,i)=>mask&(1<<i)?[{id:square,type:'p',square,color:'w'}]:[])
      // Keep both kings outside the swept rectangle.
      const row=Math.max(rank,Number(to[1]))<7?'7':'2'
      others.push({square:'a'+row,id:'black',type:'k',color:'b'},
        {square:'h'+row,id:'white',type:'k',color:'w'})
      const before={men:[man,...others,{id:to,square:to,type:'r',color:'b'}],checkers:[]}
      const after={men:[{...man,square:to},...others],checkers:[]}
      const plan=planMotion({before,after,move:{from,to}})
      const expected=!(mask&3)?'long-first':!(mask&12)?'short-first':'jump'
      assert.equal(plan.route,expected)
      const sample=t=>plan.sample(t)[0].position
      if(expected==='jump'){
        assert.ok(sample(.36).y>.12)
        for(let i=1;i<20;i++){
          const point=sample(.72*i/20)
          if(point.y<.098) assert.ok([center(from),center(to)].some(c=>Math.hypot(c.x-point.x,c.z-point.z)<1e-10))
        }
      }else{
        const turn=expected==='long-first'?1:2
        assert.ok(sample(.42*(turn===1?2:1)/3).distanceTo(center(route[turn]))<1e-10)
        for(let i=0;i<=12;i++)assert.equal(sample(.42*i/12).y,0)
      }
      checkEnd({after},plan)
      cases++
    }
  }
  assert.equal(cases,336*16)
})
