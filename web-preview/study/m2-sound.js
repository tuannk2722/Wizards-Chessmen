const sampleRate=48000

export function effects(samples){
  let context,buffer,source
  function stop(){
    if(source){source.stop();source.disconnect();source=null}
  }
  function sync(frame,rate,enabled){
    stop()
    if(!enabled || !window.AudioContext)return
    try{
      context??=new AudioContext()
      context.resume().catch(()=>{})
      if(!buffer){
        buffer=context.createBuffer(2,samples.length/2,sampleRate)
        for(let channel=0;channel<2;channel++){
          const output=buffer.getChannelData(channel)
          for(let i=0;i<output.length;i++)output[i]=samples[i*2+channel]
        }
      }
      source=context.createBufferSource()
      source.buffer=buffer
      source.playbackRate.value=rate
      source.connect(context.destination)
      source.start(0,frame/30)
    }catch{stop()}
  }
  return {stop,sync,active:()=>!!source}
}
