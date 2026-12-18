import { WorkletSynthesizer, Sequencer } from "spessasynth_lib";

let context = null;
let synth = null;
let midiSequencer = null;
let output = null;
let initPromise = null;
const SOUNDFONT_URL = "https://recursos.javierrojas.cl/metalofono/MuseScore_General.sf3";
const channelPrograms = new Map();
// Canal MIDI adicional (índice 16 = canal 17) reservado para las notas manuales.
// Los archivos MIDI conservan disponibles sus 16 canales estándar.
const MANUAL_CHANNEL = 16;
const MANUAL_PROGRAM = 9;

async function ensureManualChannel() {
  if (!synth) throw new Error("El sintetizador no está inicializado.");
  if (synth.midiChannels.length > MANUAL_CHANNEL) {
    if (channelPrograms.get(MANUAL_CHANNEL) !== MANUAL_PROGRAM) {
      synth.programChange(MANUAL_CHANNEL, MANUAL_PROGRAM);
      channelPrograms.set(MANUAL_CHANNEL, MANUAL_PROGRAM);
    }
    return;
  }
  await new Promise((resolve, reject) => {
    const id = "metalofono-manual-channel";
    let timeout;
    const cleanup = () => {
      clearTimeout(timeout);
      synth?.eventHandler.removeEvent("channelAdded", id);
    };
    synth.eventHandler.addEvent("channelAdded", id, () => {
      if (synth && synth.midiChannels.length > MANUAL_CHANNEL) {
        cleanup();
        resolve();
      } else {
        synth?.addNewChannel();
      }
    });
    timeout = setTimeout(() => {
      cleanup();
      reject(new Error("SpessaSynth no confirmó la creación del canal adicional para las notas manuales."));
    }, 10000);
    synth.addNewChannel();
  });
  if (!synth || synth.midiChannels.length <= MANUAL_CHANNEL) {
    throw new Error("El canal adicional del metalófono no está disponible.");
  }
  synth.programChange(MANUAL_CHANNEL, MANUAL_PROGRAM);
  channelPrograms.set(MANUAL_CHANNEL, MANUAL_PROGRAM);
}

function reportProgress(percent, message) {
  window.dispatchEvent(new CustomEvent("soundfont-progress", {
    detail: { percent, message }
  }));
}

async function readSoundFont(response) {
  const total = Number(response.headers.get("content-length")) || 0;
  if (!response.body?.getReader) {
    reportProgress(total ? 8 : null, "Descargando MuseScore General SF3...");
    const buffer = await response.arrayBuffer();
    reportProgress(85, "Descarga completa. Preparando el banco de sonidos...");
    return buffer;
  }

  const reader = response.body.getReader();
  const chunks = [];
  let loaded = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    loaded += value.byteLength;
    const mb = (loaded / 1048576).toFixed(1);
    if (total > 0) {
      const percent = 8 + (loaded / total) * 77;
      reportProgress(percent, `Descargando MuseScore General SF3... ${mb} MB de ${(total / 1048576).toFixed(1)} MB`);
    } else {
      reportProgress(null, `Descargando MuseScore General SF3... ${mb} MB recibidos`);
    }
  }

  const bytes = new Uint8Array(loaded);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  reportProgress(85, "Descarga completa. Preparando el banco de sonidos...");
  return bytes.buffer;
}

export async function initSoundFont() {
  if (synth) return synth;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    reportProgress(1, "Iniciando el motor de audio...");
    if (context && context.state !== "closed") {
      try { await context.close(); } catch (_) {}
    }
    context = null;
    synth = null;
    output = null;
    channelPrograms.clear();

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) throw new Error("Este navegador no admite Web Audio.");

    context = new AudioContextClass({ latencyHint: "interactive" });
    // Iniciar la reanudación inmediatamente al crear el contexto; en iOS
    // también se vuelve a solicitar desde el gesto explícito de Reproducir.
    const initialResume = context.resume().catch(() => {});
    reportProgress(3, "Preparando el sintetizador Glockenspiel...");
    await context.audioWorklet.addModule("./vendor/spessasynth_lib/dist/spessasynth_processor.min.js");
    synth = new WorkletSynthesizer(context);
    midiSequencer = new Sequencer(synth, { skipToFirstNoteOn: false });
    reportProgress(7, "Conectando con el banco de sonidos MuseScore General SF3...");

    const response = await fetch(SOUNDFONT_URL, {
      mode: "cors",
      credentials: "omit",
      cache: "force-cache"
    });
    if (!response.ok) {
      throw new Error("No se pudo cargar MuseScore General SF3 desde R2 (HTTP " + response.status + "). Verifica que el archivo esté publicado y que R2 permita CORS para javierrojas.cl.");
    }
    if (response.type === "opaque") {
      throw new Error("R2 no permite leer el SoundFont por CORS. Configura Access-Control-Allow-Origin para https://javierrojas.cl.");
    }

    const soundFont = await readSoundFont(response);
    reportProgress(88, "Preparando el decodificador de audio...");
    // Esperar a que el AudioWorklet confirme que su núcleo está listo ANTES
    // de transferir el SoundFont. Así evitamos quedar esperando en 95 % si
    // la inicialización del decodificador aún no terminó.
    let readyTimer;
    try {
      await Promise.race([
        synth.isReady,
        new Promise((_, reject) => {
          readyTimer = setTimeout(() => reject(new Error("El motor de audio no respondió a tiempo al preparar el decodificador SF3.")), 20000);
        })
      ]);
    } finally {
      clearTimeout(readyTimer);
    }
    reportProgress(92, "Cargando muestras e instrumentos del SoundFont...");
    await synth.soundBankManager.addSoundBank(soundFont, "musescore-general");
    reportProgress(96, "Preparando un canal independiente para las láminas...");
    await ensureManualChannel();
    reportProgress(97, "Finalizando la preparación del Glockenspiel...");
    // La carga del instrumento no debe esperar el desbloqueo de audio.
    // En Safari/iOS resume() puede quedar pendiente hasta un gesto del usuario.
    // El audio se reanudará desde midiSoundfontResume()/noteOn al tocar o reproducir.
    initialResume.catch(() => {});

    reportProgress(97.5, "Conectando la salida de audio...");
    await new Promise(resolve => setTimeout(resolve, 0));
    output = context.createGain();
    output.gain.value = Number(document.getElementById("volume")?.value || 72) / 100;
    synth.connect(output);
    output.connect(context.destination);

    reportProgress(98.5, "Configurando el instrumento...");
    await new Promise(resolve => setTimeout(resolve, 0));
    // El canal manual ya quedó configurado como Glockenspiel al cargar el SoundFont.
    // Conservamos el estado para no enviar Program Change en cada pulsación.

    reportProgress(99.5, "Verificando el motor de audio...");
    await new Promise(resolve => setTimeout(resolve, 0));
    if (!synth || !context || context.state === "closed") {
      throw new Error("El motor de audio se cerró durante la preparación final.");
    }

    reportProgress(100, "¡Glockenspiel listo! Ya puedes tocar.");
    window.dispatchEvent(new CustomEvent("soundfont-ready"));
    return synth;
  })().catch(async error => {
    initPromise = null;
    synth = null;
    output = null;
    if (context && context.state !== "closed") {
      try { await context.close(); } catch (_) {}
    }
    context = null;
    window.dispatchEvent(new CustomEvent("soundfont-error", {
      detail: { message: error?.message || String(error) }
    }));
    throw error;
  });

  return initPromise;
}

export async function noteOn(channel, note, velocity, program = 0, scheduledTime, forceProgramChange = false) {
  const engine = await initSoundFont();
  if (context.state === "suspended") await context.resume();
  const eventOptions = Number.isFinite(scheduledTime) ? { time: scheduledTime } : undefined;
  if (channel !== 9) {
    const previous = channelPrograms.get(channel);
    if (forceProgramChange || previous !== program) {
      engine.programChange(channel, program, eventOptions);
      channelPrograms.set(channel, program);
    }
  }
  engine.noteOn(channel, note, Math.max(1, Math.min(127, velocity)), eventOptions);
}

export async function noteOff(channel, note, scheduledTime) {
  if (!synth) return;
  const eventOptions = Number.isFinite(scheduledTime) ? { time: scheduledTime } : undefined;
  synth.noteOff(channel, note, eventOptions);
}

export async function stopAll() {
  if (synth) synth.stopAll(true);
}

export async function setVolume(value) {
  if (output && context) {
    output.gain.setTargetAtTime(Math.max(0, Math.min(1, value)), context.currentTime, 0.02);
  }
}

window.midiSoundfontInit = initSoundFont;
// Debe invocarse directamente desde un click/tap para desbloquear audio en Safari iOS.
window.midiSoundfontResume = async () => {
  if (!context || context.state === "closed") await initSoundFont();
  if (context && context.state !== "running") await context.resume();
  if (context?.state !== "running") throw new Error("Safari no pudo activar el audio. Toca nuevamente Reproducir.");
  if (synth && (synth.midiChannels.length <= MANUAL_CHANNEL || channelPrograms.get(MANUAL_CHANNEL) !== MANUAL_PROGRAM)) {
    await ensureManualChannel();
  }
};
window.sfNoteOn = (channel, note, velocity, program, scheduledTime) => noteOn(channel, note, velocity, program, scheduledTime).catch(error => {
  console.error("SoundFont Note On:", error);
  const status = document.getElementById("status");
  if (status) status.textContent = "Error de audio: " + error.message;
  throw error;
});
window.sfNoteOff = (channel, note, scheduledTime) => noteOff(channel, note, scheduledTime);
window.sfScheduleNoteOn = (channel, note, velocity, program = 0, scheduledTime) => {
  if (!synth || !context || context.state !== "running") throw new Error("El sintetizador no está activo.");
  const eventOptions = Number.isFinite(scheduledTime) ? { time: scheduledTime } : undefined;
  if (channel !== 9) {
    const previous = channelPrograms.get(channel);
    if (previous !== program) {
      synth.programChange(channel, program, eventOptions);
      channelPrograms.set(channel, program);
    }
  }
  synth.noteOn(channel, note, Math.max(1, Math.min(127, velocity)), eventOptions);
};
window.sfScheduleNoteOff = (channel, note, scheduledTime) => {
  if (!synth) return;
  const eventOptions = Number.isFinite(scheduledTime) ? { time: scheduledTime } : undefined;
  synth.noteOff(channel, note, eventOptions);
};
window.sfGetCurrentTime = () => synth?.currentTime ?? context?.currentTime ?? 0;

window.sfLoadSequence = async buffer => {
  await initSoundFont();
  if (!midiSequencer) midiSequencer = new Sequencer(synth, { skipToFirstNoteOn: false });
  return new Promise((resolve, reject) => {
    const id = "metalofono-load-" + Date.now();
    const cleanup = () => {
      clearTimeout(timeout);
      midiSequencer.eventHandler.removeEvent("songChange", id);
      midiSequencer.eventHandler.removeEvent("midiError", id);
    };
    const timeout = setTimeout(() => {
      cleanup();
      const state = midiSequencer.isLoading ? "El motor sigue ocupado procesando la secuencia." : "El motor no confirmó la secuencia.";
      reject(new Error(state + " Comprueba el formato MIDI generado desde MusicXML."));
    }, 20000);
    midiSequencer.eventHandler.addEvent("songChange", id, data => {
      cleanup();
      resolve(data);
    });
    midiSequencer.eventHandler.addEvent("midiError", id, data => {
      cleanup();
      const detail = data?.message || data?.error?.message || (typeof data === "string" ? data : JSON.stringify(data));
      reject(new Error("SpessaSynth rechazó el MIDI: " + detail));
    });
    try {
      // Normalizar el buffer y aislar exactamente sus bytes antes de transferirlo al worker.
      let bytes;
      if (buffer instanceof ArrayBuffer) bytes = new Uint8Array(buffer);
      else if (ArrayBuffer.isView(buffer)) bytes = new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
      else throw new TypeError("La secuencia no es un ArrayBuffer ni una vista binaria.");
      if (bytes.byteLength < 14) throw new Error("La secuencia MIDI está vacía o incompleta (" + bytes.byteLength + " bytes).");
      const signature = String.fromCharCode(...bytes.subarray(0, 4));
      if (signature !== "MThd") throw new Error("La secuencia generada no tiene cabecera MIDI válida: " + JSON.stringify(signature) + " (" + bytes.byteLength + " bytes).");
      const sequenceBuffer = bytes.slice().buffer;
      midiSequencer.loadNewSongList([{ binary: sequenceBuffer, fileName: "metalofono-sequence.mid" }]);
    }
    catch (error) { cleanup(); reject(error); }
  });
};
window.sfPlaySequence = () => { if (!midiSequencer) throw new Error("No hay secuencia cargada."); midiSequencer.playbackRate = Number(window.metalofonoTempoRate || 1); midiSequencer.play(); };
window.sfPauseSequence = () => midiSequencer?.pause();
window.sfStopSequence = () => {
  if (midiSequencer) {
    midiSequencer.pause();
    try { midiSequencer.currentTime = 0; } catch (_) {}
  }
  if (synth) synth.stopAll(true);
  // Detener reinicia la posición del secuenciador y puede restablecer
  // todos los canales MIDI. Reafirmar el Glockenspiel del canal manual
  // después de completar el reset, sin afectar la reproducción ni la pausa.
  window.sfResetManualInstrument?.();
};
window.sfMuteChannel = (channel, muted) => {
  if (!synth) return;
  const midiChannel = synth.midiChannels?.[Number(channel)];
  if (!midiChannel || typeof midiChannel.setSystemParameter !== "function") {
    throw new Error("SpessaSynth no expone el canal MIDI " + (Number(channel) + 1) + " para silenciarlo.");
  }
  midiChannel.setSystemParameter("isMuted", Boolean(muted));
};
window.sfSeekSequence = time => { if (midiSequencer) midiSequencer.currentTime = time; };
window.sfSequenceTime = () => midiSequencer?.currentHighResolutionTime ?? midiSequencer?.currentTime ?? 0;
window.sfSequenceFinished = () => !!midiSequencer?.isFinished;

window.sfResetManualInstrument = () => {
  if (!synth || !context || context.state === "closed") return false;
  if (synth.midiChannels.length <= MANUAL_CHANNEL) return false;
  synth.programChange(MANUAL_CHANNEL, MANUAL_PROGRAM);
  channelPrograms.set(MANUAL_CHANNEL, MANUAL_PROGRAM);
  return true;
};

window.sfPlayMetalNote = note => {
  // Ruta rápida: canal adicional exclusivo, fuera de los 16 canales MIDI estándar.
  // El secuenciador de archivos no puede cambiar su programa ni sus notas.
  if (synth && context?.state === "running" && synth.midiChannels.length > MANUAL_CHANNEL) {
    // El canal 17 se prepara como Glockenspiel durante la inicialización.
    // Solo corregimos el programa si el estado interno indica que cambió;
    // nunca enviamos Program Change en cada pulsación normal.
    if (channelPrograms.get(MANUAL_CHANNEL) !== MANUAL_PROGRAM) {
      synth.programChange(MANUAL_CHANNEL, MANUAL_PROGRAM);
      channelPrograms.set(MANUAL_CHANNEL, MANUAL_PROGRAM);
    }
    synth.noteOn(MANUAL_CHANNEL, note, 112);
    window.setTimeout(() => synth?.noteOff(MANUAL_CHANNEL, note), 1100);
    return Promise.resolve();
  }
  // Primera activación o recuperación tras suspensión de audio.
  return window.midiSoundfontResume().then(() => {
    if (channelPrograms.get(MANUAL_CHANNEL) !== MANUAL_PROGRAM) {
      synth.programChange(MANUAL_CHANNEL, MANUAL_PROGRAM);
      channelPrograms.set(MANUAL_CHANNEL, MANUAL_PROGRAM);
    }
    synth.noteOn(MANUAL_CHANNEL, note, 112);
    window.setTimeout(() => synth?.noteOff(MANUAL_CHANNEL, note), 1100);
  });
};
window.sfStopAll = stopAll;
window.sfSetVolume = setVolume;

// La carga comienza al abrir la aplicación. Las láminas permanecen bloqueadas
// hasta que el motor y el SoundFont estén completamente preparados.
window.dispatchEvent(new Event("soundfont-module-ready"));
initSoundFont().catch(error => {
  console.error("No se pudo precargar MuseScore General SF3:", error);
});
