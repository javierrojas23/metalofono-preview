(() => {
  const app=document.getElementById('instrumentApp');
  const panel=document.getElementById('notationPanel');
  const toggleButton=document.getElementById('notationToggle');
  const viewport=document.getElementById('notationViewport');
  const scoreHost=document.getElementById('notationScore');
  const status=document.getElementById('notationStatus');
  const channelSelect=document.getElementById('midiChannel');
  const channelLabel=document.getElementById('notationChannel');
  const midiInput=document.getElementById('midiFile');
  const midiName=document.getElementById('midiName');
  let osmd=null,scoreSteps=[],cursorIndex=0,selectedChannel=0,octaveCompensation=24,hasMidi=false,scoreReady=false,lastHighlightedNotes=[];
  const notePitchToMidi=(note)=>{
    const m=/^([A-G])([#b]?)(-?\d+)$/.exec(note||'');if(!m)return null;
    const pc={C:0,D:2,E:4,F:5,G:7,A:9,B:11}[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0);
    return (Number(m[3])+1)*12+pc;
  };
  function scrollCursorIntoView(){
    const el=osmd?.cursor?.cursorElement;if(!el)return;
    const r=el.getBoundingClientRect(),v=viewport.getBoundingClientRect();
    if(r.left<v.left+95||r.right>v.right-35){
      viewport.scrollTo({left:Math.max(0,viewport.scrollLeft+(r.left-v.left)-viewport.clientWidth*.55),behavior:'auto'});
    }
  }
  let scorePlaybackEvents=[];
  let musicXmlPlaybackEvents=[];
  function parseMusicXmlPlayback(xml){
    const doc=new DOMParser().parseFromString(xml,'application/xml');
    if(doc.querySelector('parsererror'))throw new Error('MusicXML no válido para extraer los canales MIDI.');
    const metadata=new Map();
    doc.querySelectorAll('part-list > score-part').forEach((part,index)=>{
      const id=part.getAttribute('id'),midi=part.querySelector('midi-instrument');
      const channel=Number(midi?.querySelector('midi-channel')?.textContent||index+1)-1;
      const program=Number(midi?.querySelector('midi-program')?.textContent||1)-1;
      const transpose=part.querySelector('transpose');
      const semitones=Number(transpose?.querySelector('chromatic')?.textContent||0)+12*Number(transpose?.querySelector('octave-change')?.textContent||0);
      metadata.set(id,{channel:Math.max(0,Math.min(15,channel)),program:Math.max(0,Math.min(127,program)),semitones});
    });

    const parts=[...doc.documentElement.children].filter(el=>el.localName==='part');
    const scans=parts.map(part=>{
      let divisions=1;
      const measures=[];
      [...part.children].filter(el=>el.localName==='measure').forEach(measure=>{
        let cursor=0,maxCursor=0;
        const localTempos=[];
        for(const child of [...measure.children]){
          const tag=child.localName;
          if(tag==='attributes'){
            const d=Number(child.querySelector('divisions')?.textContent);if(d>0)divisions=d;
          }else if(tag==='backup'||tag==='forward'){
            cursor+=(tag==='backup'?-1:1)*Number(child.querySelector('duration')?.textContent||0)/divisions;
            maxCursor=Math.max(maxCursor,cursor);
          }else if(tag==='direction'||tag==='sound'){
            const sound=tag==='sound'?child:child.querySelector('sound');
            const bpm=Number(sound?.getAttribute('tempo')||child.getAttribute('tempo')||child.querySelector('per-minute')?.textContent||0);
            if(bpm>0){
              const offset=Number(child.querySelector('offset')?.textContent||0)/divisions;
              localTempos.push({offset:cursor+offset,bpm});
            }
          }else if(tag==='note'){
            const duration=Number(child.querySelector('duration')?.textContent||0)/divisions;
            if(!child.querySelector('chord'))cursor+=duration;
            maxCursor=Math.max(maxCursor,cursor);
          }
        }
        measures.push({length:Math.max(0,maxCursor),tempos:localTempos});
      });
      return measures;
    });

    // El inicio de cada compás se calcula una sola vez para toda la partitura.
    // Así, una parte con silencios o compases incompletos no desplaza el resto.
    const measureCount=Math.max(0,...scans.map(x=>x.length));
    const globalMeasureLengths=Array(measureCount).fill(0);
    scans.forEach(measures=>measures.forEach((m,i)=>{
      globalMeasureLengths[i]=Math.max(globalMeasureLengths[i],m.length);
    }));
    // Expandir el orden de reproducción según las barras de repetición.
    // Se toma la primera parte como referencia; en partituras orquestales
    // las marcas de repetición suelen estar replicadas en todas las partes.
    const referenceMeasures=[...parts[0]?.children||[]].filter(el=>el.localName==='measure');
    let repeatStart=0;
    const playOrder=[];
    for(let i=0;i<measureCount;i++){
      const measure=referenceMeasures[i];
      const repeats=[...(measure?.children||[])].filter(el=>el.localName==='barline')
        .map(barline=>barline.querySelector('repeat')).filter(Boolean);
      if(repeats.some(rep=>rep.getAttribute('direction')==='forward'))repeatStart=i;
      playOrder.push(i);
      const backward=repeats.find(rep=>rep.getAttribute('direction')==='backward');
      if(backward){
        const times=Math.max(2,Number(backward.getAttribute('times')||2));
        for(let pass=1;pass<times;pass++){
          for(let j=repeatStart;j<=i;j++)playOrder.push(j);
        }
      }
    }
    const measureOccurrences=new Map();
    let globalBeat=0;
    playOrder.forEach(measureIndex=>{
      if(!measureOccurrences.has(measureIndex))measureOccurrences.set(measureIndex,[]);
      measureOccurrences.get(measureIndex).push(globalBeat);
      globalBeat+=globalMeasureLengths[measureIndex]||0;
    });

    // El tempo es global: se reúnen las indicaciones de todas las partes
    // y se construye un único mapa temporal compartido por todos los canales.
    const tempoByBeat=new Map([[0,80]]);
    scans.forEach(measures=>measures.forEach((m,i)=>{
      const occurrences=measureOccurrences.get(i)||[];
      occurrences.forEach(measureStart=>{
        m.tempos.forEach(t=>{
          const beat=Math.max(0,measureStart+t.offset);
          tempoByBeat.set(Number(beat.toFixed(6)),t.bpm);
        });
      });
    }));
    const tempos=[...tempoByBeat.entries()]
      .map(([beat,bpm])=>({beat:Number(beat),bpm}))
      .sort((a,b)=>a.beat-b.beat);
    const secondsAt=beat=>{
      let seconds=0,last=0,bpm=tempos[0]?.bpm||80;
      for(const t of tempos){
        if(t.beat>beat)break;
        seconds+=(t.beat-last)*60/bpm;
        last=t.beat;bpm=t.bpm;
      }
      return seconds+Math.max(0,beat-last)*60/bpm;
    };

    const all=[];
    const tieDiagnostics={starts:0,stops:0,merged:0,unmatchedStops:0,unmatchedStarts:0};
    parts.forEach((part,index)=>{
      const partId=part.getAttribute('id')||String(index);
      const meta=metadata.get(partId)||{channel:index%16,program:0,semitones:0};
      let divisions=1;
      const raw=[];
      [...part.children].filter(el=>el.localName==='measure').forEach((measure,measureIndex)=>{
        let cursor=0,previousNoteStart=0;
        for(const child of [...measure.children]){
          const tag=child.localName;
          if(tag==='attributes'){
            const d=Number(child.querySelector('divisions')?.textContent);if(d>0)divisions=d;
            const tr=child.querySelector('transpose');
            if(tr)meta.semitones=Number(tr.querySelector('chromatic')?.textContent||0)+12*Number(tr.querySelector('octave-change')?.textContent||0);
          }else if(tag==='backup'||tag==='forward'){
            cursor+=(tag==='backup'?-1:1)*Number(child.querySelector('duration')?.textContent||0)/divisions;
          }else if(tag==='note'){
            const duration=Number(child.querySelector('duration')?.textContent||0)/divisions;
            const chord=!!child.querySelector('chord'),start=chord?previousNoteStart:cursor;
            if(!chord)previousNoteStart=cursor;
            const pitch=child.querySelector('pitch');
            if(pitch){
              const step=pitch.querySelector('step')?.textContent,octave=Number(pitch.querySelector('octave')?.textContent),alter=Number(pitch.querySelector('alter')?.textContent||0);
              const pcs={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
              if(pcs[step]!==undefined&&Number.isFinite(octave)){
                const tieTypes=[...child.querySelectorAll('tie,notations tied')].map(t=>t.getAttribute('type'));
                const tieStart=tieTypes.includes('start'),tieStop=tieTypes.includes('stop');
                if(tieStart)tieDiagnostics.starts++;
                if(tieStop)tieDiagnostics.stops++;
                raw.push({
                  partId,channel:meta.channel,program:meta.program,
                  note:(octave+1)*12+pcs[step]+alter+meta.semitones,
                  velocity:100,startBeat:start,sourceMeasureIndex:measureIndex,
                  durationBeats:Math.max(.03,duration),
                  voice:child.querySelector('voice')?.textContent||'1',
                  staff:child.querySelector('staff')?.textContent||'1',
                  tieStart,tieStop
                });
              }
            }
            if(!chord)cursor+=duration;
          }
        }
      });

      // Primero expandimos cada nota a todas sus apariciones en la secuencia.
      // Luego resolvemos las ligaduras sobre esa línea temporal reproducida:
      // así cada pasada de una repetición conserva su propia continuidad.
      const expandedRaw=[];
      raw.forEach(ev=>{
        const occurrences=measureOccurrences.get(ev.sourceMeasureIndex)||[];
        occurrences.forEach(measureStart=>{
          expandedRaw.push({...ev,startBeat:measureStart+ev.startBeat});
        });
      });
      expandedRaw.sort((a,b)=>a.startBeat-b.startBeat);
      const merged=[],pendingTies=new Map();
      for(const ev of expandedRaw){
        const key=[ev.partId,ev.channel,ev.program,ev.note,ev.voice,ev.staff].join(':');
        const previous=pendingTies.get(key);
        if(ev.tieStop&&previous&&Math.abs(previous.startBeat+previous.durationBeats-ev.startBeat)<0.02){
          previous.durationBeats+=ev.durationBeats;
          previous.tieStart=ev.tieStart;
          tieDiagnostics.merged++;
          if(!ev.tieStart)pendingTies.delete(key);
          continue;
        }
        if(ev.tieStop)tieDiagnostics.unmatchedStops++;
        const clean={...ev};
        delete clean.tieStart;delete clean.tieStop;
        merged.push(clean);
        if(ev.tieStart)pendingTies.set(key,clean);
        else pendingTies.delete(key);
      }
      tieDiagnostics.unmatchedStarts+=pendingTies.size;
      merged.forEach(ev=>{
        all.push({
          ...ev,
          start:secondsAt(ev.startBeat),
          duration:Math.max(.045,secondsAt(ev.startBeat+ev.durationBeats)-secondsAt(ev.startBeat))
        });
      });
    });
    const sorted=all.sort((a,b)=>a.start-b.start);
    // Diagnóstico temporal de la secuencia convertida: permite comparar
    // la duración real entregada al secuenciador con el recorrido MusicXML.
    const lastEventEnd=sorted.reduce((max,ev)=>Math.max(max,ev.start+ev.duration),0);
    window.musicXmlPlaybackDiagnostics={
      sourceMeasures:measureCount,
      playbackMeasures:playOrder.length,
      sourceBeats:globalMeasureLengths.reduce((sum,n)=>sum+n,0),
      playbackBeats:globalBeat,
      eventCount:sorted.length,
      lastEventEndSeconds:Number(lastEventEnd.toFixed(3)),
      repeatedMeasureCount:playOrder.length-measureCount,
      ties:tieDiagnostics
    };
    console.info('[Metalófono MusicXML playback]',window.musicXmlPlaybackDiagnostics);
    return sorted;
  }
  function buildScoreSteps(){
    scoreSteps=[];scorePlaybackEvents=[];cursorIndex=0;
    const c=osmd.cursor;c.reset();c.show();
    const it=c.Iterator;let guard=0,elapsed=0,previousBeat=0,previousBpm=80;
    while(!it.EndReached&&guard++<100000){
      const t=it.CurrentEnrolledTimestamp;
      const beat=Number(t?.RealValue??t?.realValue??0)*4;
      const bpm=Number(it.CurrentBpm||it.CurrentMeasure?.TempoInBPM||80)||80;
      if(guard>1)elapsed+=Math.max(0,beat-previousBeat)*60/previousBpm;
      const notes=c.NotesUnderCursor();
      const pitches=notes.filter(n=>n&&!n.isRest()).map(n=>notePitchToMidi(n.Pitch?.ToStringShort?.(3))).filter(Number.isFinite);
      scoreSteps.push({beat,pitches,time:elapsed});
      for(const note of notes){
        if(!note||note.isRest())continue;
        const pitch=notePitchToMidi(note.Pitch?.ToStringShort?.(3));
        if(!Number.isFinite(pitch))continue;
        const length=Number(note.Length?.RealValue??note.Length?.realValue??0);
        const duration=Math.max(.045,length*4*60/bpm);
        scorePlaybackEvents.push({channel:0,note:pitch+24,velocity:100,program:9,start:elapsed,startBeat:beat,duration});
      }
      previousBeat=beat;previousBpm=bpm;c.next();
    }
    c.reset();c.show();c.hide();
    window.getMusicXmlPlaybackEvents=()=>scorePlaybackEvents.slice();
    window.getMusicXmlScoreTimeline=()=>scoreSteps.map((step,index)=>({index,time:step.time}));
  }
  function advanceToMidiEvent(ev){
    if(!osmd?.cursor||!scoreSteps.length)return;
    const beat=Number(ev.startBeat??0);
    const sounding=Number(ev.note);
    let best=0,bestCost=Infinity;
    for(let i=0;i<scoreSteps.length;i++){
      const step=scoreSteps[i],timeCost=Math.abs(step.beat-beat);
      const pitchMatch=step.pitches.some(p=>p+octaveCompensation===sounding);
      const cost=timeCost+(pitchMatch?0:0.16);
      if(cost<bestCost){bestCost=cost;best=i;}
      if(step.beat>beat+.5&&timeCost>bestCost)break;
    }
    const cursor=osmd.cursor;
    if(cursorIndex>best){cursor.reset();cursorIndex=0;}
    cursor.show();
    while(cursorIndex<best&&!cursor.Iterator.EndReached){cursor.next();cursorIndex++;}
    lastHighlightedNotes.forEach(el=>el.classList.remove('musicxml-current-note'));
    lastHighlightedNotes=[];
    if(typeof cursor.GNotesUnderCursor==='function'){
      lastHighlightedNotes=cursor.GNotesUnderCursor().map(note=>note.getSVGGElement?.()).filter(Boolean);
      lastHighlightedNotes.forEach(el=>el.classList.add('musicxml-current-note'));
    }
    scrollCursorIntoView();
  }
  function advanceToScoreIndex(index){
    if(!osmd?.cursor||!scoreSteps.length)return;
    const target=Math.max(0,Math.min(scoreSteps.length-1,Number(index)||0));
    const cursor=osmd.cursor;
    if(cursorIndex>target){cursor.reset();cursorIndex=0;}
    cursor.show();
    while(cursorIndex<target&&!cursor.Iterator.EndReached){cursor.next();cursorIndex++;}
    lastHighlightedNotes.forEach(el=>el.classList.remove('musicxml-current-note'));
    lastHighlightedNotes=[];
    if(typeof cursor.GNotesUnderCursor==='function'){
      lastHighlightedNotes=cursor.GNotesUnderCursor().map(note=>note.getSVGGElement?.()).filter(Boolean);
      lastHighlightedNotes.forEach(el=>el.classList.add('musicxml-current-note'));
    }
    scrollCursorIntoView();
  }
  function refreshChannel(){selectedChannel=Number(channelSelect.value);channelLabel.textContent='Canal '+(selectedChannel+1);}
  channelSelect.addEventListener('change',()=>{refreshChannel();window.dispatchEvent(new CustomEvent('metalofono:channel',{detail:{channel:selectedChannel}}));});
  async function readMusicXmlFile(file){
    const extension=(file.name.split('.').pop()||'').toLowerCase();
    if(extension!=='mxl') return await file.text();
    const {unzipSync,strFromU8}=await import('./vendor/fflate/esm/browser.js');
    const archive=unzipSync(new Uint8Array(await file.arrayBuffer()));
    const containerBytes=archive['META-INF/container.xml'];
    let xmlPath='';
    if(containerBytes){
      const container=new DOMParser().parseFromString(strFromU8(containerBytes),'application/xml');
      xmlPath=container.querySelector('rootfile')?.getAttribute('full-path')||'';
    }
    const xmlBytes=(xmlPath&&archive[xmlPath])||Object.entries(archive).find(([path])=>/\.xml$/i.test(path)&&!path.startsWith('META-INF/'))?.[1];
    if(!xmlBytes) throw new Error('El archivo MXL no contiene una partitura MusicXML reconocible.');
    return strFromU8(xmlBytes);
  }
  async function loadScore(file){
    if(!file)return;
    try{
      status.textContent='Procesando partitura MusicXML…';
      if(!osmd){
        if(!window.opensheetmusicdisplay?.OpenSheetMusicDisplay)throw new Error('No se pudo cargar el motor de notación musical.');
        osmd=new window.opensheetmusicdisplay.OpenSheetMusicDisplay(scoreHost,{
          backend:'svg',autoResize:true,renderSingleHorizontalStaffline:true,
          followCursor:false,drawTitle:false,drawComposer:false,drawCredits:false,
          drawPartNames:false,drawPartAbbreviations:false,pageBackgroundColor:'#f7f8fa',
          cursorsOptions:[{type:0,color:'#e6ad35',alpha:.38,follow:false}]
        });
        osmd.OnXMLRead=(xml)=>{
          musicXmlPlaybackEvents=parseMusicXmlPlayback(xml);
          const doc=new DOMParser().parseFromString(xml,'application/xml');
          if(doc.querySelector('parsererror'))return xml;
          const hasWrittenTransposition=doc.querySelector('transpose');
          octaveCompensation=24;
          if(!hasWrittenTransposition){
            doc.querySelectorAll('note pitch octave').forEach(node=>{
              const n=Number(node.textContent);if(Number.isFinite(n))node.textContent=String(n-2);
            });
          }
          return new XMLSerializer().serializeToString(doc);
        };
      }
      const xml=await readMusicXmlFile(file);
      if(!xml||!xml.trim())throw new Error('El archivo está vacío o no se pudo leer desde Archivos. Descárgalo primero en el iPhone e inténtalo nuevamente.');
      await osmd.load(xml);
      osmd.render();
      buildScoreSteps();
      viewport.scrollTop=0;viewport.scrollLeft=0;
      scoreReady=true;panel.classList.add('ready');panel.classList.remove('collapsed');app.classList.add('split-mode');
      toggleButton.hidden=false;toggleButton.textContent='Ocultar partitura';
      toggleButton.setAttribute('aria-pressed','true');
      status.textContent='Partitura cargada. '+scoreSteps.length+' posiciones musicales. Canal '+(selectedChannel+1)+'.';
      window.dispatchEvent(new CustomEvent('metalofono:score-ready',{detail:{events:scorePlaybackEvents.length}}));
      scorePlaybackEvents=musicXmlPlaybackEvents.slice();
      window.dispatchEvent(new CustomEvent('metalofono:musicxml-loaded',{detail:{events:scorePlaybackEvents.slice(),positions:scoreSteps.length}}));
    }catch(err){
      scoreReady=false;panel.classList.remove('ready');app.classList.remove('split-mode');
      status.textContent='No se pudo abrir el MusicXML: '+(err?.message||err);
    }
  }
  window.openMusicXmlFile=loadScore;
  window.hideMusicXmlScore=()=>{scoreReady=false;panel.classList.remove('ready','collapsed');app.classList.remove('split-mode');toggleButton.hidden=true;toggleButton.textContent='Ver partitura';toggleButton.setAttribute('aria-pressed','false');scoreSteps=[];scorePlaybackEvents=[];cursorIndex=0;scoreHost.innerHTML='';if(osmd){osmd=null;}status.textContent='Archivo MIDI cargado. La partitura no se muestra para este formato.';};
  toggleButton.addEventListener('click',()=>{
    if(!scoreReady)return;
    const visible=panel.classList.toggle('collapsed')===false;
    app.classList.toggle('split-mode',visible);
    toggleButton.textContent=visible?'Ocultar partitura':'Ver partitura';
    toggleButton.setAttribute('aria-pressed',String(visible));
    if(visible&&osmd){osmd.render();buildScoreSteps();}
  });
    window.addEventListener('metalofono:midi-loaded',e=>{
    hasMidi=true;const events=e.detail?.events||[];
    status.textContent='MIDI cargado: '+events.length+' notas. '+(scoreReady?'Listo para sincronizar.':'Carga también el MusicXML correspondiente.');
  });
  window.addEventListener('metalofono:note',e=>{
    const ev=e.detail?.event;if(!scoreReady||!ev||Number(ev.channel)!==selectedChannel)return;
    advanceToMidiEvent(ev);
  });
  window.addEventListener('metalofono:channel',refreshChannel);
  window.addEventListener('metalofono:score-position',e=>advanceToScoreIndex(e.detail?.index));
  window.addEventListener('metalofono:score-ready',()=>{if(osmd?.cursor){osmd.cursor.reset();osmd.cursor.hide();cursorIndex=0;}});
  window.addEventListener('metalofono:play-start',()=>{lastHighlightedNotes.forEach(el=>el.classList.remove('musicxml-current-note'));lastHighlightedNotes=[];if(osmd?.cursor){osmd.cursor.reset();osmd.cursor.show();cursorIndex=0;viewport.scrollLeft=0;}});
  window.addEventListener('pageshow',()=>{midiInput.value='';panel.classList.remove('ready','collapsed');app.classList.remove('split-mode');toggleButton.hidden=true;toggleButton.textContent='Ver partitura';toggleButton.setAttribute('aria-pressed','false');scoreReady=false;hasMidi=false;scoreSteps=[];cursorIndex=0;scoreHost.innerHTML='';if(osmd){osmd=null;}if(midiName)midiName.textContent='Sin archivo cargado';});
  refreshChannel();
})();