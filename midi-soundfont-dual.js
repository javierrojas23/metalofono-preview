import { WorkletSynthesizer, Sequencer } from "spessasynth_lib";

// Dos motores realmente independientes: uno recibe archivos/eventos MIDI y
// el otro reproduce exclusivamente las pulsaciones manuales del Glockenspiel.
// Comparten AudioContext y la descarga del SF3, pero no procesador, canales,
// secuenciador ni estado de programas.
let context=null, fileSynth=null, manualSynth=null, midiSequencer=null;
let fileOutput=null, manualOutput=null, initPromise=null;
const SOUNDFONT_URL="https://recursos.javierrojas.cl/metalofono/MuseScore_General.sf3";
const filePrograms=new Map();
const MANUAL_CHANNEL=0, MANUAL_PROGRAM=9;
let manualProgramReady=false;

function reportProgress(percent,message){
  window.dispatchEvent(new CustomEvent("soundfont-progress",{detail:{percent,message}}));
}
async function readSoundFont(response){
  const total=Number(response.headers.get("content-length"))||0;
  if(!response.body?.getReader){
    reportProgress(total?8:null,"Descargando MuseScore General SF3...");
    const buffer=await response.arrayBuffer();
    reportProgress(78,"Descarga completa. Preparando los dos sintetizadores...");
    return buffer;
  }
  const reader=response.body.getReader(),chunks=[];
  let loaded=0;
  while(true){
    const {done,value}=await reader.read();
    if(done)break;
    chunks.push(value);loaded+=value.byteLength;
    const mb=(loaded/1048576).toFixed(1);
    if(total>0)reportProgress(8+(loaded/total)*68,`Descargando MuseScore General SF3... ${mb} MB de ${(total/1048576).toFixed(1)} MB`);
    else reportProgress(null,`Descargando MuseScore General SF3... ${mb} MB recibidos`);
  }
  const bytes=new Uint8Array(loaded);let offset=0;
  for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
  reportProgress(78,"Descarga completa. Preparando los dos sintetizadores...");
  return bytes.buffer;
}
function connectOutput(synth,volume){
  const gain=context.createGain();gain.gain.value=volume;
  synth.connect(gain);gain.connect(context.destination);return gain;
}

export async function initSoundFont(){
  if(fileSynth&&manualSynth)return {fileSynth,manualSynth};
  if(initPromise)return initPromise;
  initPromise=(async()=>{
    reportProgress(1,"Iniciando el sistema de audio independiente...");
    if(context&&context.state!=="closed"){try{await context.close();}catch(_){}}
    context=null;fileSynth=null;manualSynth=null;midiSequencer=null;
    fileOutput=null;manualOutput=null;filePrograms.clear();manualProgramReady=false;
    const AudioContextClass=window.AudioContext||window.webkitAudioContext;
    if(!AudioContextClass)throw new Error("Este navegador no admite Web Audio.");
    context=new AudioContextClass({latencyHint:"interactive"});
    const initialResume=context.resume().catch(()=>{});
    reportProgress(3,"Preparando dos instancias independientes de SpessaSynth...");
    await context.audioWorklet.addModule("./vendor/spessasynth_lib/dist/spessasynth_processor.min.js");
    fileSynth=new WorkletSynthesizer(context);
    manualSynth=new WorkletSynthesizer(context);
    midiSequencer=new Sequencer(fileSynth,{skipToFirstNoteOn:false});
    reportProgress(6,"Esperando que ambos motores estén listos...");
    let readyTimer;
    try{
      await Promise.race([
        Promise.all([fileSynth.isReady,manualSynth.isReady]),
        new Promise((_,reject)=>{readyTimer=setTimeout(()=>reject(new Error("Los dos sintetizadores no respondieron a tiempo.")),30000);})
      ]);
    }finally{clearTimeout(readyTimer);}
    reportProgress(8,"Descargando MuseScore General SF3...");
    const response=await fetch(SOUNDFONT_URL,{mode:"cors",credentials:"omit",cache:"force-cache"});
    if(!response.ok)throw new Error("No se pudo cargar MuseScore General SF3 desde R2 (HTTP "+response.status+"). Verifica que el archivo esté publicado y que R2 permita CORS para javierrojas.cl.");
    if(response.type==="opaque")throw new Error("R2 no permite leer el SoundFont por CORS. Configura Access-Control-Allow-Origin para https://javierrojas.cl.");
    const soundFont=await readSoundFont(response);
    reportProgress(80,"Cargando el banco en el sintetizador de archivos...");
    await fileSynth.soundBankManager.addSoundBank(soundFont.slice(0),"musescore-files");
    reportProgress(90,"Cargando el banco en el sintetizador manual...");
    await manualSynth.soundBankManager.addSoundBank(soundFont.slice(0),"musescore-manual");
    reportProgress(96,"Configurando Glockenspiel exclusivamente en el motor manual...");
    manualSynth.programChange(MANUAL_CHANNEL,MANUAL_PROGRAM);
    manualProgramReady=true;
    const volume=Number(document.getElementById("volume")?.value||72)/100;
    fileOutput=connectOutput(fileSynth,volume);
    manualOutput=connectOutput(manualSynth,volume);
    await new Promise(resolve=>setTimeout(resolve,0));
    if(!fileSynth||!manualSynth||!context||context.state==="closed")throw new Error("Uno de los sintetizadores se cerró durante la preparación.");
    initialResume.catch(()=>{});
    reportProgress(100,"¡Los dos sintetizadores están listos!");
    window.dispatchEvent(new CustomEvent("soundfont-ready"));
    return {fileSynth,manualSynth};
  })().catch(async error=>{
    initPromise=null;fileSynth=null;manualSynth=null;midiSequencer=null;
    fileOutput=null;manualOutput=null;manualProgramReady=false;
    if(context&&context.state!=="closed"){try{await context.close();}catch(_){}}
    context=null;
    window.dispatchEvent(new CustomEvent("soundfont-error",{detail:{message:error?.message||String(error)}}));
    throw error;
  });
  return initPromise;
}

export async function noteOn(channel,note,velocity,program=0,scheduledTime,forceProgramChange=false){
  await initSoundFont();if(context.state==="suspended")await context.resume();
  const opts=Number.isFinite(scheduledTime)?{time:scheduledTime}:undefined;
  if(channel!==9){
    const previous=filePrograms.get(channel);
    if(forceProgramChange||previous!==program){fileSynth.programChange(channel,program,opts);filePrograms.set(channel,program);}
  }
  fileSynth.noteOn(channel,note,Math.max(1,Math.min(127,velocity)),opts);
}
export async function noteOff(channel,note,scheduledTime){
  if(!fileSynth)return;
  fileSynth.noteOff(channel,note,Number.isFinite(scheduledTime)?{time:scheduledTime}:undefined);
}
export async function stopAll(){fileSynth?.stopAll(true);manualSynth?.stopAll(true);}
export async function setVolume(value){
  const v=Math.max(0,Math.min(1,value));
  if(fileOutput&&context)fileOutput.gain.setTargetAtTime(v,context.currentTime,.02);
  if(manualOutput&&context)manualOutput.gain.setTargetAtTime(v,context.currentTime,.02);
}

window.midiSoundfontInit=initSoundFont;
window.midiSoundfontResume=async()=>{
  if(!fileSynth||!manualSynth||!context||context.state==="closed")await initSoundFont();
  if(context&&context.state!=="running")await context.resume();
  if(context?.state!=="running")throw new Error("Safari no pudo activar el audio. Toca nuevamente Reproducir.");
  if(!manualProgramReady&&manualSynth){manualSynth.programChange(MANUAL_CHANNEL,MANUAL_PROGRAM);manualProgramReady=true;}
};
window.sfNoteOn=(ch,note,vel,program,time)=>noteOn(ch,note,vel,program,time).catch(error=>{
  console.error("SoundFont Note On:",error);
  const status=document.getElementById("status");if(status)status.textContent="Error de audio: "+error.message;
  throw error;
});
window.sfNoteOff=(ch,note,time)=>noteOff(ch,note,time);
window.sfScheduleNoteOn=(ch,note,vel,program=0,time)=>{
  if(!fileSynth||!context||context.state!=="running")throw new Error("El sintetizador de archivos no está activo.");
  const opts=Number.isFinite(time)?{time}:undefined;
  if(ch!==9&&filePrograms.get(ch)!==program){fileSynth.programChange(ch,program,opts);filePrograms.set(ch,program);}
  fileSynth.noteOn(ch,note,Math.max(1,Math.min(127,vel)),opts);
};
window.sfScheduleNoteOff=(ch,note,time)=>{
  if(!fileSynth)return;
  fileSynth.noteOff(ch,note,Number.isFinite(time)?{time}:undefined);
};
window.sfGetCurrentTime=()=>fileSynth?.currentTime??context?.currentTime??0;

window.sfLoadSequence=async buffer=>{
  await initSoundFont();
  if(!midiSequencer)midiSequencer=new Sequencer(fileSynth,{skipToFirstNoteOn:false});
  return new Promise((resolve,reject)=>{
    const id="metalofono-load-"+Date.now();let timeout;
    const cleanup=()=>{clearTimeout(timeout);midiSequencer.eventHandler.removeEvent("songChange",id);midiSequencer.eventHandler.removeEvent("midiError",id);};
    timeout=setTimeout(()=>{
      cleanup();
      const state=midiSequencer.isLoading?"El motor sigue ocupado procesando la secuencia.":"El motor no confirmó la secuencia.";
      reject(new Error(state+" Comprueba el formato MIDI generado desde MusicXML."));
    },20000);
    midiSequencer.eventHandler.addEvent("songChange",id,data=>{cleanup();resolve(data);});
    midiSequencer.eventHandler.addEvent("midiError",id,data=>{
      cleanup();const detail=data?.message||data?.error?.message||(typeof data==="string"?data:JSON.stringify(data));
      reject(new Error("SpessaSynth rechazó el MIDI: "+detail));
    });
    try{
      let bytes;
      if(buffer instanceof ArrayBuffer)bytes=new Uint8Array(buffer);
      else if(ArrayBuffer.isView(buffer))bytes=new Uint8Array(buffer.buffer,buffer.byteOffset,buffer.byteLength);
      else throw new TypeError("La secuencia no es un ArrayBuffer ni una vista binaria.");
      if(bytes.byteLength<14)throw new Error("La secuencia MIDI está vacía o incompleta ("+bytes.byteLength+" bytes).");
      const signature=String.fromCharCode(...bytes.subarray(0,4));
      if(signature!=="MThd")throw new Error("La secuencia generada no tiene cabecera MIDI válida: "+JSON.stringify(signature)+" ("+bytes.byteLength+" bytes).");
      midiSequencer.loadNewSongList([{binary:bytes.slice().buffer,fileName:"metalofono-sequence.mid"}]);
    }catch(error){cleanup();reject(error);}
  });
};
window.sfPlaySequence=()=>{
  if(!midiSequencer)throw new Error("No hay secuencia cargada.");
  midiSequencer.playbackRate=Number(window.metalofonoTempoRate||1);midiSequencer.play();
};
window.sfPauseSequence=()=>midiSequencer?.pause();
window.sfStopSequence=()=>{
  if(midiSequencer){midiSequencer.pause();try{midiSequencer.currentTime=0;}catch(_){}}
  fileSynth?.stopAll(true);filePrograms.clear();
};
window.sfMuteChannel=(channel,muted)=>{
  if(!fileSynth)return;
  const midiChannel=fileSynth.midiChannels?.[Number(channel)];
  if(!midiChannel||typeof midiChannel.setSystemParameter!=="function")throw new Error("SpessaSynth no expone el canal MIDI "+(Number(channel)+1)+" para silenciarlo.");
  midiChannel.setSystemParameter("isMuted",Boolean(muted));
};
window.sfSeekSequence=time=>{if(midiSequencer)midiSequencer.currentTime=time;};
window.sfSequenceTime=()=>midiSequencer?.currentHighResolutionTime??midiSequencer?.currentTime??0;
window.sfSequenceFinished=()=>!!midiSequencer?.isFinished;

// Compatibilidad con la interfaz existente. El motor manual no recibe MIDI,
// por lo que el programa Glockenspiel no se ve afectado por la secuencia.
window.sfResetManualInstrument=()=>!!(manualSynth&&manualProgramReady);
window.sfPlayMetalNote=async note=>{
  await window.midiSoundfontResume();
  if(!manualSynth||!manualProgramReady)throw new Error("El sintetizador manual Glockenspiel no está preparado.");
  manualSynth.noteOn(MANUAL_CHANNEL,note,112);
  window.setTimeout(()=>manualSynth?.noteOff(MANUAL_CHANNEL,note),1100);
};
window.sfStopAll=stopAll;
window.sfSetVolume=setVolume;

window.dispatchEvent(new Event("soundfont-module-ready"));
initSoundFont().catch(error=>console.error("No se pudieron preparar los dos sintetizadores:",error));
