import { Component, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { Match, type Color, type PieceSymbol, type Square, type Position, type Transaction } from './match'
import { loadModels, type Models } from './models'
import Board from './Board'
import { playerViews, type View } from './view'
import { type Mark, squares } from './marks'
import { Icon, Crest } from './icons'
import { isDuel, encounter } from './duel'
import { pairing } from './pairs'
import type { Playback } from './duelAudio'

const trial=location.pathname.endsWith('/m32.html')
const initialGame=()=>new Match(trial?encounter:undefined)

const teams={ w:'Ivory', b:'Crimson' }
const names={ p:'Tốt', n:'Mã', b:'Tượng', r:'Xe', q:'Hậu', k:'Vua' }
const symbols={ p:'♟', n:'♞', b:'♝', r:'♜', q:'♛', k:'♚' }
const reason={mate:'Chiếu hết',stalemate:'Hết nước đi (pat)',material:'Không đủ lực lượng chiếu hết',
  repetition:'Lặp thế ba lần',fifty:'Quy tắc 50 nước'}
const actions={ out:'Thu nhỏ', in:'Phóng to', cycle:'Góc chơi' }
const values={p:1,n:3,b:3,r:5,q:9,k:0}
type Dialog = 'reset'|'promotion'|null

function Player({position:p,color}:{position:Position,color:Color}) {
  const active=p.turn===color && !p.result
  const captured=p.history.flatMap(h=>h.color===color && h.captured?[h.captured]:[])
    .sort((a,b)=>values[a]-values[b] || a.localeCompare(b))
  // Count pieces still in play so promotions also change the balance.
  const lead=p.men.reduce((score,m)=>score+(m.color===color?1:-1)*values[m.type],0)
  return <section className={'player '+color+(active?' current':'')}>
    <span className="medal"><span>♚</span></span>
    <h2>{teams[color]}</h2>
    {active && <strong>Đến lượt</strong>}
    {(captured.length>0 || lead>0) && <div className="captures" aria-label="Quân đã bắt">
      {captured.map((type,i)=><span key={i} title={names[type]}>{symbols[type]}</span>)}
      {lead>0 && <b title="Lợi thế vật chất">+{lead}</b>}
    </div>}
  </section>
}

function notation(san:string) {
  return san.split(/([KQRBN])/).map((part,i)=>i%2
    ? <span className="figurine" key={i}>{symbols[part.toLowerCase() as PieceSymbol]}</span>
    : part)
}

function History({position}:{position:Position}) {
  const list=useRef<HTMLDivElement>(null)
  const {history}=position
  const offset=history[0]?.color==='b'?1:0
  useLayoutEffect(()=>{
    const el=list.current!
    let follow=true, height=el.clientHeight
    // A pending scroll event can arrive before ResizeObserver after a selection.
    const scroll=()=>{
      if(height===el.clientHeight) follow=el.scrollHeight-el.scrollTop-height<=1
    }
    const end=()=>{
      height=el.clientHeight
      if(follow) el.scrollTop=el.scrollHeight
    }
    const resize=new ResizeObserver(end)
    resize.observe(el)
    el.addEventListener('scroll',scroll)
    end()
    return ()=>{resize.disconnect();el.removeEventListener('scroll',scroll)}
  },[history])
  return <section className="history">
    <h3><Icon name="book"/>Lịch sử nước đi</h3>
    <div className="moves" ref={list} tabIndex={0} role="region" aria-label="Lịch sử nước đi">
      {Array.from({length:Math.ceil((history.length+offset)/2)},(_,i)=>
        <div className="turn" key={i}>
          <span>{history[Math.max(0,2*i-offset)].number}.</span>
          {i===0 && offset===1 && <span>…</span>}
          {history.slice(Math.max(0,2*i-offset),2*i+2-offset).map(m=>
            <b key={m.color} className={m===history.at(-1)?'latest':''}
              aria-label={teams[m.color]+' '+m.san} data-san={m.san}
              title={m.san+' · '+m.from+' → '+m.to}>{notation(m.san)}</b>)}
        </div>)}
    </div>
  </section>
}

class BoardBoundary extends Component<{children:ReactNode, failed:()=>void}> {
  state={broken:false}
  static getDerivedStateFromError(){return {broken:true}}
  componentDidCatch(){this.props.failed()}
  render(){return this.state.broken?null:this.props.children}
}

function Game() {
  const [game,setGame]=useState(initialGame)
  const p=game.position
  const [from,choose]=useState<Square|null>(null)
  const [target,setTarget]=useState<Square|null>(null)
  const [dialog,setDialog]=useState<Dialog>(null)
  const modal=useRef<HTMLDialogElement>(null)
  const [move,animate]=useState<Transaction|null>(null)
  const [paused,pause]=useState(false)
  const [instant,fast]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [settings,change]=useState<Playback>({speed:1,cinematic:!instant,volume:.8,muted:false})
  const [error,report]=useState('')
  const [models,setModels]=useState<Models|null>(null)
  const [loading,load]=useState(true)
  const [unavailable,fallback]=useState(false)
  const controls=useRef<((action: View)=>void)|null>(null)
  const views=useMemo(()=>playerViews(),[game])
  const selected=p.men.find(m=>m.square===from)
  const options=useMemo(()=>from?game.legalMoves(from):[],[game,p,from])
  const marks=new Map<Square,Mark>()
  const last=p.history.at(-1)
  if(last){ marks.set(last.from,'last'); marks.set(last.to,'last') }
  if(from) marks.set(from,'active')
  for(const m of options) marks.set(m.to,m.captured?'capture':'legal')
  if(p.check) marks.set(p.check,'check')

  function failed() {
    fallback(true)
    load(false)
    animate(null)
    pause(false)
    setModels(null)
  }
  useEffect(()=>{
    if(!loading) return
    let alive=true
    loadModels().then(result=>{
      if(alive){setModels(result); fallback(false); load(false)}
      else result.dispose()
    },()=>{if(alive) failed()})
    return ()=>{alive=false}
  },[loading])
  function cancel() {choose(null); setTarget(null); setDialog(null)}
  function restart(){
    models?.stone.reset()
    setGame(initialGame())
    animate(null)
    pause(false)
    report('')
    cancel()
  }
  function commit(to:Square,promotion?:PieceSymbol){
    if(!from || move) return
    try {
      const tx=game.commit(p,{from,to,promotion})
      if(!tx) {report('Nước đi không hợp lệ.'); return}
      report('')
      cancel()
      if(!instant && models) {
        const pair=pairing(tx),battle=models.battle(tx)
        if(isDuel(tx) && battle && models.combat){
          if(!models.combat.audio.available)report('Thiếu âm thanh. Tiếp tục diễn không tiếng.')
          if(!settings.muted)models.combat.audio.unlock()
        }else{
          if(pair && !battle)report('Thiếu dữ liệu '+pair.label+'. Dùng nước đi nhanh.')
          else if(!models.stone.available(pair?.attack==='squash'))report('Thiếu âm thanh. Tiếp tục diễn không tiếng.')
          if(!settings.muted)models.stone.unlock()
        }
        animate(tx)
      }
    } catch {
      report('Không thể xác nhận nước đi. Hãy chọn lại.')
      cancel()
    }
  }
  function select(square:Square|null){
    if(move || loading || dialog || p.result) return
    report('')
    if(!square || from===square){cancel();return}
    const option=options.find(m=>m.to===square)
    if(option?.promotion) {setTarget(square); setDialog('promotion')}
    else if(option) commit(square)
    else if(p.men.some(m=>m.color===p.turn && m.square===square)) choose(square)
    else if(from) report('Ô '+square+' không hợp lệ.')
  }
  useEffect(()=>{
    if(dialog) modal.current?.showModal()
    else modal.current?.close()
  },[dialog])
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if(e.key==='Escape' && !dialog) {cancel();report('')}
    }
    const hide=()=>{
      if(!document.hidden)return
      models?.stone.pause(true)
      if(move){models?.combat?.audio.stop();pause(true)}
    }
    document.addEventListener('keydown',key)
    document.addEventListener('visibilitychange',hide)
    return ()=>{document.removeEventListener('keydown',key);document.removeEventListener('visibilitychange',hide)}
  },[dialog,move,models])
  const side=move?.before.turn ?? p.turn
  const unlock=()=>move && isDuel(move) && models?.battle(move) && models.combat ? models.combat.audio.unlock() : models?.stone.unlock()
  return <>
    <div className="table">
      <header><Crest/><h1>Wizard’s Chessmen</h1>
        <span><Icon name="users"/>{trial?'Thế thử · b8 × e5':'Hai người chơi'}</span>
        <button className="gear" popoverTarget="settings" aria-label="Trình diễn" title="Trình diễn"><Icon name="settings"/></button>
        <div id="settings" popover="auto">
          <h3>Trình diễn</h3>
          <label>Tốc độ<select value={settings.speed} onChange={e=>change({...settings,speed:+e.target.value})}>
            {[.5,1,2].map(v=><option key={v} value={v}>{String(v).replace('.',',')}×</option>)}
          </select></label>
          <button aria-pressed={settings.cinematic} onClick={()=>change({...settings,cinematic:!settings.cinematic})}>
            Máy quay điện ảnh<i className="toggle"/></button>
          <button aria-pressed={settings.muted} onClick={()=>{
            if(settings.muted)unlock()
            change({...settings,muted:!settings.muted})
          }}>Tắt âm<i className="toggle"/></button>
          <label>Âm lượng<input type="range" min="0" max="1" step=".05" value={settings.volume}
            onChange={e=>{unlock();change({...settings,volume:+e.target.value,muted:false})}}/></label>
        </div>
      </header>
      <div className={move && !paused?'stage playing':'stage'}>
        {loading && <div className="loading"><Crest/>Đang dựng bàn cờ…</div>}
        {models && <BoardBoundary failed={failed}>
          <Board {...{models,position:p,marks,move,select,side,views,controls,failed,settings,report}} paused={paused || !!dialog}
            done={tx=>animate(now=>now===tx?null:now)}/>
        </BoardBoundary>}
        {error && <div className="error" role="alert">{error}</div>}
        {unavailable && !loading && <div className="flat">{(side==='w'?squares:squares.toReversed()).map(s=>{
          const piece=p.men.find(m=>m.square===s)
          return <button key={s} aria-label={s} className={(marks.get(s)??'')+' '+piece?.color}
            onClick={()=>select(s)}>{piece?symbols[piece.type]:marks.get(s)==='legal'?'•':''}</button>
        })}</div>}
      </div>
      <footer>
        {unavailable?<div role="alert">Không tải được bàn 3D. <button onClick={()=>load(true)}>Thử lại</button></div>:<>
          <span><Icon name="mouse"/>Kéo để xoay . Cuộn để thu phóng</span>
          <nav aria-label="Góc nhìn">
            {(Object.keys(actions) as View[]).map(k=><button key={k} title={actions[k]} aria-label={actions[k]}
              onClick={()=>controls.current?.(k)}><Icon name={k}/>{k==='cycle' && actions[k]}</button>)}
          </nav></>}
      </footer>
    </div>
    <aside>
      <div className="status" aria-live="polite">
        {trial && !selected && !p.history.length ? <><h2>Hậu ăn Mã</h2><p>Chọn Hậu b8 rồi chọn Mã e5</p></> :
          p.result ? <><h2>{p.result==='mate'?teams[p.turn==='w'?'b':'w']+' thắng':'Hòa cờ'}</h2>
          <p>{reason[p.result]}</p></> :
          selected ? <span className={'chosen '+selected.color} role="img" aria-label={names[selected.type]+' '+teams[selected.color]+' '+from}>
            {symbols[selected.type]}</span> : p.check && <h2>Chiếu Vua {teams[p.turn]}</h2>}
      </div>
      <Player position={p} color="b"/>
      <History position={p}/>
      <Player position={p} color="w"/>
      <div className="playback">
        {move?<><button onClick={()=>{
          if(paused && !settings.muted)unlock()
          pause(!paused)
        }}><Icon name={paused?'play':'pause'}/>{paused?'Tiếp tục':'Tạm dừng'}</button>
          <button onClick={()=>{animate(null);pause(false)}}><Icon name="next"/>Bỏ qua</button></>:
        <button className="mode" aria-pressed={instant} onClick={()=>fast(!instant)}>
          <Icon name="fast"/>Đi tức thì<span className="toggle"/></button>}
      </div>
      <button className="again" onClick={()=>p.result?restart():setDialog('reset')}><Icon name="restart"/>Chơi lại</button>
    </aside>
    <dialog ref={modal} onCancel={cancel} aria-labelledby="question">
      <div className="ornament">✦</div>
      <h2 id="question">{dialog==='promotion'?'Phong cấp':'Bắt đầu ván mới?'}</h2>
      {dialog==='promotion'?<div className="choices">
        {(['q','r','b','n'] as const).map(k=><button key={k} onClick={()=>commit(target!,k)}>
          <span>{symbols[k]}</span>{names[k]}</button>)}
      </div>:<p>Ván hiện tại và lịch sử nước đi sẽ được xóa.</p>}
      <div className="actions"><button onClick={cancel}>Hủy</button>
        {dialog==='reset' && <button className="again" onClick={restart}>Ván mới</button>}
      </div>
    </dialog>
  </>
}
createRoot(document.getElementById('root')!).render(<Game/>)
