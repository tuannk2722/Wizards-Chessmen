import test from 'node:test'
import assert from 'node:assert/strict'
import { Chess } from 'chess.js'
import { PerspectiveCamera, Vector3 } from 'three'
import { Match } from '../game/match.ts'
import { perspectiveFit, presets } from '../game/view.ts'
import { workDir } from '../scripts/m31-lock.mjs'

test('T-19 · Keep approved M3.1 outputs and inputs read-only',()=>{
  for (const name of ['r5','R5','BOARD','pieces','../r5','r5.','r5/final'])
    assert.throws(()=>workDir(name))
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
        for(const [extent,height] of [[.24,0],[.24,.097],[.29,-.0882],[.29,.0171]]){
          for(const x of [-extent,extent]) for(const z of [-extent,extent]){
            const point=new Vector3(x,height,z).project(camera)
            assert.ok(Math.max(Math.abs(point.x),Math.abs(point.y),Math.abs(point.z))<1,p.name)
          }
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
      assert.equal(play(game,'e'+rank+dest+rank).move.san,san)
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
  }
})
