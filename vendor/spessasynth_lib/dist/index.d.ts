import { BasicMIDI, BasicSoundBank, ChannelMIDIParameter, ChannelSystemParameter, GSReverbProcessor, GlobalMIDIParameter, GlobalSystemParameter, MIDIController, MIDIMessage, MIDIPatchFull, MIDITrack, RMIDIWriteOptions, SFeWriteOptions, SequencerEvent, SequencerEventCallback as SequencerEventCallback$1, SoundBankWriteOptions, SoundFont2WriteOptions, SpessaSynthProcessor, SpessaSynthSequencer, SynthMethodOptions, SynthProcessorOptions, SynthesizerEvent, SynthesizerSnapshot, WaveWriteOptions, XGReverbBlock } from "spessasynth_core";
/**
 * A simplified version of the {@link MIDITrack}, accessible at all times from the {@link Sequencer}.
 * This data does not contain any events.
 *
 * @group Sequencer.MIDI Data
 */
export declare class MIDIDataTrack extends MIDITrack {
  /**
   * THIS DATA WILL BE EMPTY! USE {@link Sequencer.getMIDI} TO GET THE ACTUAL DATA!
   */
  events: never[];
  constructor(track: MIDITrack);
}
/**
 * A simplified version of {@link BasicMIDI}, accessible at all times from the {@link Sequencer}.
 * Use {@link Sequencer.getMIDI} to get the actual sequence.
 * This class contains all properties that {@link BasicMIDI} does, except for tracks, timeline and the embedded sound bank.
 *
 * @group Sequencer.MIDI Data
 */
export declare class MIDIData extends BasicMIDI {
  tracks: MIDIDataTrack[];
  /**
   * THIS DATA WILL BE EMPTY! USE {@link Sequencer.getMIDI} TO GET THE ACTUAL DATA!
   */
  timeline: never[];
  /**
   * THIS DATA WILL BE EMPTY! USE {@link Sequencer.getMIDI} TO GET THE ACTUAL DATA!
   */
  embeddedSoundBank: undefined;
  /**
   * The byte length of the sound bank if it exists.
   */
  readonly embeddedSoundBankSize?: number;
  /**
   * If the embedded sound bank is an SFe bank, for example the one of a converted tracker module.
   * Writing such a bank as SF2 may lose data.
   */
  readonly embeddedSoundBankIsSFe: boolean;
  constructor(mid: BasicMIDI);
}
/**
 * Optional configuration for the {@link Sequencer}.
 *
 * @group Sequencer
 */
export interface SequencerOptions {
  /**
   * If true, the sequencer will skip to the first note-on event when the time is set before it.
   * Defaults to `true`.
   */
  skipToFirstNoteOn: boolean;
  /**
   * The initial playback rate, defaults to 1.0 (normal speed).
   */
  initialPlaybackRate: number;
}
export type SequencerMessage = { [K in keyof SequencerMessageData]: {
  type: K;
  data: SequencerMessageData[K];
  id: number;
}; }[keyof SequencerMessageData];
export interface SequencerMessageData {
  loadNewSongList: SuppliedMIDIData[];
  pause: null;
  play: null;
  setTime: number;
  changeMIDIMessageSending: boolean;
  setPlaybackRate: number;
  setLoopCount: number;
  changeSong: {
    changeType: "shuffleOn" | "shuffleOff" | "index";
    data?: number;
  };
  getMIDI: null;
  setSkipToFirstNote: boolean;
  setAutoNextSong: boolean;
}
export type SequencerReturnMessage = (Exclude<SequencerEventCallback$1, {
  type: "songListChange" | "songEnded";
}> & {
  id: number;
}) | (Extract<SequencerEventCallback$1, {
  type: "songListChange";
}> & {
  data: {
    shuffledSongIndexes: number[];
  };
  id: number;
}) | {
  type: "songEnded";
  data: {
    playCount: number;
    noSong: boolean;
    refused: boolean;
    songIndex: number;
  };
  id: number;
} | {
  type: "getMIDI";
  data: BasicMIDI;
  id: number;
} | {
  type: "getMIDIError";
  data: Error;
  id: number;
} | {
  type: "midiError";
  data: Error;
  id: number;
} | {
  type: "sync";
  data: number;
  id: number;
} | {
  type: "paused";
  data: number;
  id: number;
};
/**
 * A MIDI file to play, either a {@link BasicMIDI} or an object with two properties (the two can be mixed in a song list):
 * - `binary` - The `ArrayBuffer` representation of the file.
 * - `fileName` - An optional fallback name for the sequence if it doesn't have one (like the file name).
 *
 * > **Tip**
 * >
 * > For performance reasons, it is recommended to pass the binary data rather than the parsed {@link BasicMIDI} instance.
 *
 * @group Sequencer.MIDI Data
 */
export type SuppliedMIDIData = BasicMIDI | {
  /**
   * The binary data of the file.
   */
  binary: ArrayBuffer;
  /**
   * The file name of this file as a fallback.
   */
  fileName?: string;
};
/**
 * All event types which get emitted by {@link Sequencer}.
 *
 * @group Sequencer.Events
 */
export interface LibSequencerEvent extends Omit<SequencerEvent, "midiMessage" | "songListChange"> {
  /**
   * This event is triggered when the current song changes.
   */
  songChange: {
    /**
     * The index of the new song in the playlist.
     * If shuffle mode is enabled, this is the index of the shuffled song list.
     */
    songIndex: number;
    /**
     * The data of the new song.
     */
    midiData: MIDIData;
  };
  /**
   * This event is triggered when a Text Event is encountered.
   */
  textEvent: {
    /**
     * The raw event.
     */
    event: MIDIMessage;
    /**
     * If the text is a lyric, the index of the lyric in {@link BasicMIDI.lyrics}, otherwise -1.
     */
    lyricsIndex: number;
  };
  /**
   * This event is triggered when a MIDI parsing error is encountered,
   * or when the embedded sound bank of a song is refused, also when the playlist reaches that song.
   * In the second case the sequencer is paused shortly after this event.
   */
  midiError: Error;
}
/**
 * The shared event handling of {@link SynthEventHandler} and {@link SeqEventHandler}.
 */
declare abstract class BasicEventHandler<Events extends object> {
  /**
   * The time delay before an event is called, in seconds.
   * Set to 0 to disable it.
   */
  timeDelay: number;
  /**
   * The callbacks for each event type, by their ID.
   */
  private readonly events;
  /**
   * Adds a new event listener.
   * @param event The event type to listen for.
   * @param id The unique identifier for the event. It can be used to overwrite an existing callback with the same ID.
   * @param callback The callback for the event.
   */
  addEvent<T extends keyof Events>(event: T, id: string, callback: (callbackData: Events[T]) => unknown): void;
  /**
   * Removes an event listener.
   * @param event The event type to remove a listener from.
   * @param id The unique identifier for the event to remove.
   */
  removeEvent<T extends keyof Events>(event: T, id: string): void;
}
/**
 * A callback for a given {@link LibSequencerEvent} type.
 *
 * @group Sequencer.Events
 */
type SequencerEventCallback<T extends keyof LibSequencerEvent> = (callbackData: LibSequencerEvent[T]) => unknown;
/**
 * The {@link Sequencer} supports event handling.
 * For example, the lyrics window in the SpessaSynth web app uses it to show lyrics in real time.
 *
 * It is accessible via the {@link Sequencer.eventHandler} property.
 *
 * Event types can be found in {@link LibSequencerEvent}.
 * @group Sequencer.Events
 */
export declare class SeqEventHandler extends BasicEventHandler<LibSequencerEvent> {}
/**
 * Passthrough for capturing reverb (convolver mode).
 * Pass {@link gsReverb} and {@link xgReverb} to the synthesizer.
 * Both write into the same stereo capture, as only one of them is active at a time.
 */
declare class ReverbCapture {
  readonly capturedLeft: Float32Array<ArrayBuffer>;
  readonly capturedRight: Float32Array<ArrayBuffer>;
  readonly gsReverb: GSReverbProcessor;
  readonly xgReverb: XGReverbBlock;
  constructor(sampleRate: number);
  /**
   * Copies the captured data into the output and clears the capture.
   * Clearing ensures that the last block does not repeat when the reverb is not processed (e.g. effects are disabled).
   * @param outputLeft The left output buffer.
   * @param outputRight The right output buffer.
   * @param startIndex The index to start writing at in the output buffers.
   * @param sampleCount The amount of samples to move.
   */
  moveCapturedData(outputLeft: Float32Array, outputRight: Float32Array, startIndex: number, sampleCount: number): void;
}
/**
 * Configuration options for the synthesizer.
 *
 * @group Synthesizer.Basic
 */
export interface SynthConfig {
  /**
   * Custom audio node creation functions for Web Audio wrappers, such as `standardized-audio-context`.
   * Pass undefined to use the Web Audio API.
   */
  audioNodeCreators?: AudioNodeCreators;
  /**
   * If the event system should be enabled.
   * It can be changed later with the `eventsEnabled` {@link GlobalSystemParameter}.
   *
   * If false, no event will be emitted by the {@link SynthEventHandler}.
   * The synthesizer state, such as {@link BasicSynthesizer.presetList} and {@link BasicSynthesizer.midiChannels},
   * and the {@link Sequencer} keep working, as the core still sends the data it needs to sync them.
   */
  eventsEnabled: boolean;
  /**
   * If the convolver mode should be enabled.
   * In the convolver mode, the synthesizer captures its reverb output and feeds it into a Web Audio `ConvolverNode`.
   * This lets you use a custom impulse response for the synth's reverb tail instead of the built-in reverb engine.
   *
   * - When enabled, the reverb is removed from the main output and exposed as a separate stream that is processed by the `ConvolverNode`.
   * - The impulse response is loaded internally from the library and can be replaced by assigning a new buffer to the {@link BasicSynthesizer.convolverNode}.
   */
  convolverMode: boolean;
  /**
   * The most decoded sample data the synthesizer keeps, in bytes.
   * When over it, the least recently played samples drop their decoded data and decode again when played.
   * Defaults to Infinity, which keeps everything.
   * See {@link SynthProcessorOptions.decodedSampleBudget}.
   *
   * > **Tip**
   * >
   * > Set it for very large sound banks, especially on devices with little memory.
   */
  decodedSampleBudget: number;
}
/**
 * The initialization data for the {@link BasicSynthesizerCore}.
 * For the {@link WorkerSynthesizer}, it is the data of the first message posted to the worker.
 *
 * @group Synthesizer.Worker
 */
export interface SynthCoreConfig {
  /**
   * The sample rate of the audio context, in Hertz.
   */
  sampleRate: number;
  /**
   * The audio context's time when the synthesizer was created, in seconds.
   */
  initialTime: number;
  /**
   * If the convolver mode is enabled. See {@link SynthConfig.convolverMode}.
   */
  convolverMode: boolean;
  /**
   * The options passed to the `spessasynth_core` {@link SpessaSynthProcessor}.
   */
  processorConfig: Partial<SynthProcessorOptions>;
}
/**
 * Custom audio node creation functions for Web Audio wrappers, such as `standardized-audio-context`.
 *
 * @group Synthesizer.Basic
 */
export interface AudioNodeCreators {
  /**
   * A custom creator for an `AudioWorkletNode`.
   * This is the exact same signature as the `AudioWorkletNode` constructor.
   *
   * @example
   * An example function that creates the standard worklet node looks like this:
   *
   * ```ts
   * (context: BaseAudioContext, name: string, options: AudioWorkletNodeOptions) => {
   *     return new AudioWorkletNode(context, name, options);
   * };
   * ```
   *
   * @param context The context of the node.
   * @param workletName The name of the registered processor.
   * @param options `AudioWorkletNodeOptions`.
   */
  worklet: (context: BaseAudioContext, workletName: string, options?: AudioWorkletNodeOptions & {
    processorOptions: SynthCoreConfig;
  }) => AudioWorkletNode;
}
type PostMessageSynthCore = (data: BasicSynthesizerReturnMessage[], transfer?: Transferable[]) => unknown;
/**
 * The interface for the audio processing code that uses `spessasynth_core` and runs on a separate thread.
 * It runs in a Web Worker for {@link WorkerSynthesizer} and in an AudioWorklet for {@link WorkletSynthesizer}.
 *
 * It provides raw access to `spessasynth_core` {@link SpessaSynthProcessor} and {@link SpessaSynthSequencer} instances.
 * @group Synthesizer.Basic
 */
export declare abstract class BasicSynthesizerCore {
  /**
   * The synthesizer instance.
   * This property allows for direct access to the audio engine.
   */
  readonly synthesizer: SpessaSynthProcessor;
  /**
   * The array of sequencers to use with the synthesizer.
   * This property allows for direct access to the sequencers and their MIDI data.
   */
  readonly sequencers: SpessaSynthSequencer[];
  protected readonly postInternal: PostMessageSynthCore;
  protected readonly reverbCapture: ReverbCapture | undefined;
  protected lastSequencerSync: number;
  protected lastVoiceCountSync: number;
  protected constructor(synthCoreConfig: SynthCoreConfig, postMessage: PostMessageSynthCore);
  /**
   * Starts processing an audio block: queues the messages and advances the sequencers.
   * Call before rendering the block.
   */
  protected startBlock(): void;
  /**
   * Logs a sequencer error and reports it to the main thread as a `midiError`.
   * @param id The ID of the sequencer.
   * @param error The error.
   * @param stop If the sequencer should be paused, for an error while loading a song.
   * The main thread may think it plays, for example after a play message sent right after the load,
   * so it is always told that the song ended.
   */
  protected handleSequencerError(id: number, error: Error, stop: boolean): void;
  /**
   * Tells the main thread that a sequencer is not playing anymore.
   * Without a song (for example after a refused embedded bank) or after a refused play, the main thread only stops
   * its clock and does not call the `songEnded` listeners, as they may play the next song.
   * @param id The ID of the sequencer.
   * @param refused If the core refused a play call.
   */
  protected postSongEnded(id: number, refused?: boolean): void;
  /**
   * Finishes processing an audio block: syncs the sequencers and voice counts, then sends the queued messages.
   * Call after rendering the block.
   */
  protected finishBlock(): void;
  protected post(data: BasicSynthesizerReturnMessage, transfer?: Transferable[]): void;
  protected createNewSequencer(): void;
  protected postReady<K extends keyof SynthesizerReturn>(type: K, data: SynthesizerReturn[K], transferable?: Transferable[]): void;
  /**
   * Rejects the main thread promise waiting for the given response type.
   * @param type The response type that will not arrive.
   * @param error The reason of the failure.
   */
  protected postError(type: keyof SynthesizerReturn, error: Error): void;
  protected postProgress<K extends keyof SynthesizerProgress>(type: K, data: SynthesizerProgress[K]): void;
  protected destroy(): void;
  protected handleMessage(m: BasicSynthesizerMessage): void;
  private flushMessageQueue;
  private processMessage;
}
/**
 * The core audio engine for the worker synthesizer.
 *
 * This part of the synthesizer runs in the Web Worker and contains the actual audio engine.
 *
 * @group Synthesizer.Worker
 */
export declare class WorkerSynthesizerCore extends BasicSynthesizerCore {
  protected readonly compressionFunction?: WorkerSampleEncodingFunction;
  /**
   * If the audio loop is running. It is stopped while rendering or writing files.
   */
  private audioLoopRunning;
  /**
   * The rendered block, encoded into a single array as follows, each part being `BLOCK_SIZE` long:
   * - OutLeft, OutRight
   * - ConvolverL, ConvolverR
   * - Dry1L, Dry1R ... Dry16L, Dry16R
   *
   * It is copied into a transferable buffer after rendering.
   */
  private readonly renderData;
  /**
   * The views into {@link renderData} that the synthesizer renders to.
   */
  private readonly renderViews;
  /**
   * Buffers returned by the playback worklet, ready to be reused.
   */
  private readonly freeBuffers;
  /**
   * Creates a new worker synthesizer core: the synthesizer that runs in the worker.
   * Most parameters here are provided with the first message that is posted to the worker by the {@link WorkerSynthesizer}.
   *
   * > **Tip**
   * >
   * > For an example of setting up a worker synthesizer, see the [Worker Synthesizer Example](../../../docs/getting-started/worker-synth-example.md).
   *
   * @param synthCoreConfig The data from the first message sent from {@link WorkerSynthesizer}.
   * Listen for the first event and use its data to initialize this class.
   * @param workletMessagePort The first port from the first message sent from {@link WorkerSynthesizer}.
   * @param mainThreadCallback The function to post a message back to the main thread. Usually `postMessage`.
   * @param compressionFunction Optional function for compressing SF3 banks.
   */
  constructor(synthCoreConfig: SynthCoreConfig, workletMessagePort: MessagePort, mainThreadCallback: typeof Worker.prototype.postMessage, compressionFunction?: WorkerSampleEncodingFunction);
  /**
   * Handles a message received from the main thread.
   *
   * > **Tip**
   * >
   * > For an example of setting up a worker synthesizer, see the [Worker Synthesizer Example](../../../docs/getting-started/worker-synth-example.md).
   *
   * @param m The message received.
   */
  handleMessage(m: BasicSynthesizerMessage): void;
  protected getBank(opts: WorkerBankWriteOptions): BasicSoundBank;
  /**
   * Runs an offline operation with the audio loop stopped.
   * The loop is always restarted, and a failure rejects the main thread promise waiting for the response.
   * @param responseType The response type the main thread is waiting for.
   * @param operation The operation, which posts the response itself on success.
   */
  protected runOffline(responseType: keyof SynthesizerReturn, operation: () => unknown): Promise<void>;
  protected stopAudioLoop(): void;
  protected startAudioLoop(): void;
  protected destroy(): void;
  protected process(): void;
}
/**
 * Options for rendering audio in a {@link WorkerSynthesizer}.
 * The public methods accept {@link RenderAudioOptions}, which omits `separateChannels`.
 *
 * @group Synthesizer.Worker
 */
interface WorkerRenderAudioOptions {
  /**
   * Extra fade-out time after the song finishes, in seconds.
   */
  extraTime: number;
  /**
   * If channels should be rendered separately.
   * This is set automatically by {@link WorkerSynthesizer.renderAudio} and {@link WorkerSynthesizer.renderAudioSplit}.
   */
  separateChannels: boolean;
  /**
   * The number of times to loop the song.
   */
  loopCount: number;
  /**
   * The function that tracks the rendering progress.
   * @param progress The progress, from 0 to 1.
   * @param stage Always 0, as the output and visuals are rendered in a single pass.
   */
  progressCallback?: (progress: number, stage: number) => unknown;
  /**
   * If the current parameters of the synthesizer should be preserved.
   */
  preserveSynthParams: boolean;
  /**
   * If the effects should be enabled.
   */
  enableEffects: boolean;
  /**
   * Which sequencer to render. Defaults to the first one (0).
   */
  sequencerID: number;
}
type StereoAudioChunk = [Float32Array, Float32Array];
interface RenderedAudioWorkerChunks {
  /**
   * The complete output from spessasynth_core, with effects mixed in.
   */
  output: StereoAudioChunk;
  /**
   * The dry channel outputs for visualization only.
   */
  visual: StereoAudioChunk[];
  /**
   * The convolver dry output for rendering in the main thread (optional).
   */
  convolver?: StereoAudioChunk;
}
/**
 * An extension of `spessasynth_core`'s {@link SynthesizerSnapshot}.
 *
 * @group Synthesizer.Basic
 */
export interface LibSynthesizerSnapshot extends SynthesizerSnapshot {
  /**
   * Optional convolver impulse response stored on the main thread.
   */
  convolverImpulseResponse?: AudioBuffer;
}
/**
 * Options for rendering the audio using {@link WorkletSynthesizer}.
 *
 * @group Synthesizer.Worklet
 */
export interface OfflineRenderWorkletData<T extends SynthesizerSnapshot> {
  /**
   * The MIDI sequence to render.
   */
  midiSequence: BasicMIDI;
  /**
   * Optional, the snapshot to apply before starting the render.
   *
   * > **Warning**
   * >
   * > {@link GlobalSystemParameter}s and {@link ChannelSystemParameter}s will be replaced with the snapshot's ones.
   */
  snapshot?: T;
  /**
   * The number of times to loop the song.
   */
  loopCount: number;
  /**
   * The list of sound banks to render this file with.
   */
  soundBankList: {
    /**
     * The bank MSB offset for this sound bank.
     */
    bankOffset: number;
    /**
     * The binary representation of the sound bank file.
     */
    soundBankBuffer: ArrayBuffer;
  }[];
  /**
   * The options to pass to the playback sequencer.
   */
  sequencerOptions?: Partial<SequencerOptions>;
}
export interface WorkletSBKManagerData {
  addSoundBank: {
    soundBankBuffer: ArrayBuffer;
    id: string;
    bankOffset: number;
  };
  deleteSoundBank: string;
  rearrangeSoundBanks: string[];
}
/**
 * A message sent from the main thread {@link BasicSynthesizer} to the {@link BasicSynthesizerCore}.
 *
 * > **Tip**
 * >
 * > These messages can be intercepted in the worker before passing them to {@link WorkerSynthesizerCore.handleMessage}.
 * > The message structure is internal and may change between versions.
 *
 * @group Synthesizer.Worker
 */
export type BasicSynthesizerMessage = { [K in keyof BasicSynthesizerMessageData]: {
  channelNumber: number;
  type: K;
  data: BasicSynthesizerMessageData[K];
}; }[keyof BasicSynthesizerMessageData];
/**
 * Configuration for writing a sound bank in a {@link WorkerSynthesizer}.
 *
 * @group Synthesizer.Worker
 */
export interface WorkerBankWriteOptions {
  /**
   * Trim the sound bank to only include samples used in the current MIDI file.
   */
  trim: boolean;
  /**
   * Which sequencer to grab the MIDI from if trimming. Defaults to the first one (0).
   */
  sequencerID: number;
  /**
   * The sound bank ID in the sound bank manager to write.
   */
  bankID: string;
  /**
   * If the embedded sound bank should be written instead if it exists.
   */
  writeEmbeddedSoundBank: boolean;
}
/**
 * Configuration for writing the DLS file.
 *
 * @group Synthesizer.Worker
 */
export type WorkerDLSWriteOptions = Omit<SoundBankWriteOptions, "progressFunction"> & WorkerBankWriteOptions;
/**
 * Configuration for writing the SFe file.
 *
 * @group Synthesizer.Worker
 */
export type WorkerSFeWriteOptions = Omit<SFeWriteOptions, "progressFunction"> & WorkerBankWriteOptions & {
  /**
   * If the samples should be changed. The values are:
   * - `keep` - keep samples as-is. SFe files keep the container of each sample (WAV, Ogg Vorbis). Only WAV data in a format SFe doesn't list but core can play changes: A-law becomes 16-bit, and 32-bit integers and 64-bit floats become 32-bit floats.
   * - `compress` - compress the samples with your compression function provided to the {@link WorkerSynthesizerCore} into Ogg Vorbis.
   * - `decompress` - decode the compressed samples, which are then written as 32-bit floats.
   * Samples that are not compressed and samples that can't be decoded are left as they are.
   * Defaults to `keep`.
   */
  compressionAction: "keep" | "compress" | "decompress";
  /**
   * The compression quality to call your provided {@link WorkerSampleEncodingFunction} with, if compressing.
   */
  compressionQuality: number;
};
/**
 * Configuration for writing the SF2 file.
 *
 * @group Synthesizer.Worker
 */
export type WorkerSoundFont2WriteOptions = Omit<SoundFont2WriteOptions, "progressFunction"> & WorkerBankWriteOptions & {
  /**
   * If the samples should be changed. The values are:
   * - `keep` - write SF3 if any sample is compressed, keeping those samples as they are. Otherwise write SF2.
   * - `compress` - compress the samples with your compression function provided to the {@link WorkerSynthesizerCore} and write SF3.
   * Compressed samples are kept as they are.
   * - `decompress` - write SF2, decoding every sample. Samples that can't be decoded become silent.
   *
   * Uncompressed samples are always written as 16-bit.
   */
  compressionAction: "keep" | "compress" | "decompress";
  /**
   * The compression quality to call your provided {@link WorkerSampleEncodingFunction} with, if compressing.
   */
  compressionQuality: number;
};
/**
 * A function which compresses samples into Ogg Vorbis for SF3 writing in the {@link WorkerSynthesizer}.
 * The stream must have the same sample rate and length as the audio. A sample that fails to compress stays uncompressed.
 * @param audioData The PCM audio data. It's a copy, so it may be transferred.
 * @param sampleRate The sample rate, in Hertz.
 * @param quality The quality of the encoding.
 * This parameter will have the value passed from {@link WorkerSynthesizer.writeSF2} so it can be ignored if that is not needed.
 * @returns The binary compressed audio data.
 *
 * @group Synthesizer.Worker
 */
export type WorkerSampleEncodingFunction = (audioData: Float32Array, sampleRate: number, quality: number) => Promise<Uint8Array>;
/**
 * Configuration for writing the RMIDI file.
 *
 * @group Synthesizer.Worker
 */
export type WorkerRMIDIWriteOptions = Omit<RMIDIWriteOptions, "soundBank"> & {
  /**
   * If a snapshot of the current synthesizer instance should be applied to the MIDI file.
   */
  applySnapshot: boolean;
} & (({
  /**
   * Format to save the sound bank in.
   */
  format: "sf2";
} & WorkerSoundFont2WriteOptions) | ({
  /**
   * Format to save the sound bank in.
   */
  format: "dls";
} & WorkerDLSWriteOptions) | ({
  /**
   * Format to save the sound bank in.
   * SFe keeps everything the bank holds, but only SFe readers can play the embedded bank.
   * It is always written with 32-bit chunk sizes, RMIDI can't hold an RF64 bank.
   */
  format: "sfe";
} & Omit<WorkerSFeWriteOptions, "rf64">));
interface BasicSynthesizerMessageData {
  workerInitialization: SynthCoreConfig;
  renderAudio: {
    sampleRate: number;
    options: WorkerRenderAudioOptions;
  };
  writeSF2: WorkerSoundFont2WriteOptions;
  writeDLS: WorkerDLSWriteOptions;
  writeSFe: WorkerSFeWriteOptions;
  writeRMIDI: WorkerRMIDIWriteOptions;
  startOfflineRender: OfflineRenderWorkletData<SynthesizerSnapshot>;
  midiMessage: {
    messageData: Uint8Array;
    channelOffset: number;
    options: SynthMethodOptions;
  };
  ccReset: null;
  stopAll: number;
  addNewChannel: null;
  setDrums: boolean;
  lockController: {
    controller: MIDIController;
    isLocked: boolean;
  };
  sequencerSpecific: SequencerMessage;
  requestSynthesizerSnapshot: null;
  requestNewSequencer: null;
  setLogLevel: {
    enableInfo: boolean;
    enableWarning: boolean;
    enableGroup: boolean;
  };
  lockChannelMIDIParameter: { [K in keyof ChannelMIDIParameter]: {
    parameter: K;
    isLocked: boolean;
  }; }[keyof ChannelMIDIParameter];
  setChannelSystemParameter: { [K in keyof ChannelSystemParameter]: {
    parameter: K;
    value: ChannelSystemParameter[K];
  }; }[keyof ChannelSystemParameter];
  lockGlobalMIDIParameter: { [K in keyof GlobalMIDIParameter]: {
    parameter: K;
    isLocked: boolean;
  }; }[keyof GlobalMIDIParameter];
  setGlobalSystemParameter: { [K in keyof GlobalSystemParameter]: {
    parameter: K;
    value: GlobalSystemParameter[K];
  }; }[keyof GlobalSystemParameter];
  soundBankManager: { [K in keyof WorkletSBKManagerData]: {
    type: K;
    data: WorkletSBKManagerData[K];
  }; }[keyof WorkletSBKManagerData];
  destroyWorklet: null;
}
/**
 * All event types which get emitted by {@link BasicSynthesizer}.
 *
 * They can be listened for in {@link SynthEventHandler}.
 * @group Synthesizer.Events
 */
export interface LibSynthesizerEvent extends SynthesizerEvent {
  /**
   * This event is triggered when the loaded sound bank was invalid.
   *
   * The data is the error message from the parser, a JavaScript `Error` object.
   */
  soundBankError: Error;
}
export type LibSynthesizerEventCallback = { [K in keyof LibSynthesizerEvent]: {
  type: K;
  data: LibSynthesizerEvent[K];
}; }[keyof LibSynthesizerEvent];
interface BasicSynthesizerReturnMessageData {
  eventCall: LibSynthesizerEventCallback;
  sequencerReturn: SequencerReturnMessage;
  isFullyInitialized: { [K in keyof SynthesizerReturn]: {
    type: K;
    data: SynthesizerReturn[K];
  }; }[keyof SynthesizerReturn];
  coreResponseError: {
    type: keyof SynthesizerReturn;
    error: Error;
  };
  soundBankError: Error;
  voiceCountChange: number[];
  renderingProgress: { [K in keyof SynthesizerProgress]: {
    type: K;
    data: SynthesizerProgress[K];
  }; }[keyof SynthesizerProgress];
}
/**
 * A message sent from the {@link BasicSynthesizerCore} back to the main thread {@link BasicSynthesizer}.
 *
 * > **Tip**
 * >
 * > These messages can be intercepted on the main thread before passing them to {@link WorkerSynthesizer.handleWorkerMessage}.
 * > The message structure is internal and may change between versions.
 *
 * @group Synthesizer.Worker
 */
export type BasicSynthesizerReturnMessage = { [K in keyof BasicSynthesizerReturnMessageData]: {
  type: K;
  data: BasicSynthesizerReturnMessageData[K];
  currentTime: number;
}; }[keyof BasicSynthesizerReturnMessageData];
export interface SynthesizerProgress {
  renderAudio: number;
  /**
   * Progress amount (0-1)
   */
  workerSynthWriteFile: number;
}
export interface SynthesizerReturn {
  sf3Decoder: null;
  soundBankManager: null;
  startOfflineRender: null;
  synthesizerSnapshot: SynthesizerSnapshot;
  renderAudio: RenderedAudioWorkerChunks;
  workerSynthWriteFile: {
    /**
     * The binary data of the file.
     */
    binary: ArrayBuffer;
    /**
     * The suggested name of the file.
     */
    fileName: string;
  };
}
/**
 * Represents a single MIDI channel within a {@link BasicSynthesizer}.
 *
 * @group Synthesizer.Basic
 */
export declare class LibMIDIChannel {
  /**
   * This channel's number.
   */
  private readonly channel;
  private readonly synth;
  private readonly _systemParameters;
  private readonly lockedMIDIParameters;
  private _patch;
  /**
   * The currently selected MIDI patch of the channel.
   * Note that the exact matching preset may not be available, but this represents exactly what MIDI asks for.
   */
  get patch(): Readonly<MIDIPatchFull>;
  private _midiParameters;
  /**
   * The {@link ChannelMIDIParameter}s of this channel.
   * These are only editable via MIDI messages.
   */
  get midiParameters(): Readonly<ChannelMIDIParameter>;
  /**
   * The {@link ChannelSystemParameter}s of this channel.
   * These are only editable via the API.
   */
  get systemParameters(): Readonly<ChannelSystemParameter>;
  private _voiceCount;
  /**
   * The channel's current voice count.
   */
  get voiceCount(): number;
  /**
   * Locks or unlocks a given {@link ChannelMIDIParameter}.
   * This prevents any changes to it until it's unlocked.
   * @param parameter The channel MIDI parameter to lock.
   * @param isLocked If the parameter should be locked.
   */
  lockMIDIParameter<P extends keyof ChannelMIDIParameter>(parameter: P, isLocked: boolean): void;
  /**
   * Sets a {@link ChannelSystemParameter} of the channel.
   * @param parameter The type of the parameter to set.
   * @param value The value to set for the parameter.
   */
  setSystemParameter<P extends keyof ChannelSystemParameter>(parameter: P, value: ChannelSystemParameter[P]): void;
  /**
   * Causes this MIDI channel to ignore controller messages for the given controller number.
   * @param controller 0-127 MIDI CC number.
   * @param isLocked True if locked, false if unlocked.
   */
  lockController(controller: MIDIController, isLocked: boolean): void;
  /**
   * Toggles drums on this channel.
   * @param isDrum If the channel should be drums.
   */
  setDrums(isDrum: boolean): void;
}
/**
 * The sound bank manager allows for handling multiple sound banks with a single synthesizer instance.
 *
 * It is accessible via the {@link BasicSynthesizer.soundBankManager} property.
 *
 * Every operation sends a new {@link LibSynthesizerEvent.presetListChange `presetListChange`} event.
 * @group Synthesizer.Basic
 */
export declare class SoundBankManager {
  private synth;
  /**
   * The IDs of the sound banks in the current order (from the most important to the least).
   * This can be used to set or retrieve the current order.
   * Presets in the first bank override the second bank if they have the same MIDI patch and so on.
   */
  get priorityOrder(): string[];
  /**
   * Rearranges the sound banks in a given order.
   * @param newList The order of sound banks, a list of identifiers. The first one overrides the second.
   */
  set priorityOrder(newList: string[]);
  /**
   * Adds a new sound bank with a given ID to the list,
   * or replaces an existing one.
   *
   * > **Warning**
   * >
   * > This method detaches the provided `ArrayBuffer` by transferring it to the synthesizer.
   * > It can't be used after passing it to the object!
   *
   * @param soundBankBuffer The new sound bank to add, the binary data of the file.
   * @param id The sound bank's unique identifier. If it already exists, it will be replaced.
   * @param bankOffset The sound bank's bank MSB offset. Default is 0.
   * @throws Error If the sound bank could not be loaded. The {@link LibSynthesizerEvent.soundBankError `soundBankError`} event is also emitted.
   */
  addSoundBank(soundBankBuffer: ArrayBuffer, id: string, bankOffset?: number): Promise<void>;
  /**
   * Removes a sound bank with a given ID from the sound bank list.
   *
   * > **Note**
   * >
   * > The last remaining sound bank cannot be removed. The call is ignored with a warning instead.
   * @param id The ID of the sound bank to remove.
   */
  deleteSoundBank(id: string): Promise<void>;
  private awaitResponse;
  private sendToWorklet;
}
/**
 * A callback for a given {@link LibSynthesizerEvent} type.
 *
 * @group Synthesizer.Events
 */
type ProcessorEventCallback<T extends keyof LibSynthesizerEvent> = (callbackData: LibSynthesizerEvent[T]) => unknown;
/**
 * The synthesizer supports event handling.
 * For example, the MIDI keyboard in the SpessaSynth web app uses it to visualize key presses.
 *
 * It is accessible via the {@link BasicSynthesizer.eventHandler} property.
 *
 * Event types can be found in {@link LibSynthesizerEvent}.
 * @group Synthesizer.Events
 */
export declare class SynthEventHandler extends BasicEventHandler<LibSynthesizerEvent> {}
/**
 * This abstract class contains shared methods between {@link WorkletSynthesizer} and {@link WorkerSynthesizer}.
 *
 * > **Warning**
 * >
 * > The synthesizer internally sends commands to the {@link BasicSynthesizerCore} where all the processing happens. (This can be a worklet or a worker depending on your synthesizer of choice.)
 * > Keep that in mind as not all methods will immediately report values!
 * > (E.g. {@link BasicSynthesizer.noteOn `noteOn`} won't instantly increase the voice count in {@link BasicSynthesizer.midiChannels `midiChannels`})
 *
 * ### Features
 *
 * The synthesizer uses `spessasynth_core`'s synthesizer as the core audio engine, providing extensive support for all supported audio formats and various MIDI extensions.
 *
 * [MIDI implementation chart can be found here](https://spessasus.github.io/spessasynth_core/extra/midi-implementation/).
 *
 * [Comparison of both synthesizers can be found here.](../../../docs/extra/comparing-synthesizers.md)
 * @group Synthesizer.Basic
 */
export declare abstract class BasicSynthesizer {
  /**
   * The synthesizer's sound bank manager.
   * It allows managing the sound bank list.
   */
  readonly soundBankManager: SoundBankManager;
  /**
   * The synthesizer's event handler.
   * It allows setting up custom event listeners for the synthesizer.
   */
  readonly eventHandler: SynthEventHandler;
  /**
   * Synthesizer's parent audio context instance.
   */
  readonly context: BaseAudioContext;
  /**
   * The synthesizer's (virtual) MIDI channels.
   *
   * > **Note**
   * >
   * > The real channels live in {@link BasicSynthesizerCore}.
   */
  readonly midiChannels: LibMIDIChannel[];
  /**
   * The current preset list of the synthesizer,
   * including all sound banks with their offsets set through the {@link SoundBankManager}.
   *
   * > **Tip**
   * >
   * > It is still recommended to use the {@link LibSynthesizerEvent.presetListChange `presetListChange`} event as the data may not be immediately available.
   */
  presetList: MIDIPatchFull[];
  /**
   * A promise that gets resolved when the synthesizer gets fully initialized.
   *
   * > **Warning**
   * >
   * > Remember to wait for this promise before playing anything or rendering audio!
   */
  readonly isReady: Promise<unknown>;
  /**
   * The `AudioNode` that processes the synthesizer's captured reverb tail through a Web Audio `ConvolverNode`.
   *
   * > **Warning**
   * >
   * > This property is only defined when {@link SynthConfig.convolverMode} is enabled.
   */
  readonly convolverNode: ConvolverNode | undefined;
  protected readonly worklet: AudioWorkletNode;
  protected readonly lockedMIDIParameters: Record<keyof GlobalMIDIParameter, boolean>;
  protected renderingProgressTracker: Map<keyof SynthesizerProgress, ((args: number) => unknown) | ((args: number) => unknown)>;
  /**
   * The current amount of voices (notes) being synthesized. A real-time value.
   */
  get voiceCount(): number;
  protected _midiParameters: GlobalMIDIParameter;
  /**
   * The {@link GlobalMIDIParameter}s of the synthesizer.
   * These are only editable via MIDI messages.
   */
  get midiParameters(): Readonly<GlobalMIDIParameter>;
  /**
   * The connected `BaseAudioContext`'s time.
   */
  get currentTime(): number;
  /**
   * The {@link GlobalSystemParameter}s of the synthesizer.
   * These are only editable via the API.
   */
  get systemParameters(): Readonly<GlobalSystemParameter>;
  /**
   * Connects the synthesizer to a given AudioNode.
   * @param destinationNode The node to connect to.
   * @returns The destination node.
   */
  connect(destinationNode: AudioNode): AudioNode;
  /**
   * Disconnects the synthesizer from a given AudioNode.
   * @param destinationNode The node to disconnect from.
   * @returns The destination node.
   */
  disconnect(destinationNode: AudioNode): AudioNode;
  /**
   * Properly disposes of the synthesizer along with its audio nodes and the core.
   * All pending operations (such as loading a sound bank) are rejected.
   *
   * > **Warning**
   * >
   * > Remember, you **MUST** call this method after you're done with the synthesizer!
   * > Otherwise it will keep processing and the performance will greatly suffer.
   *
   * > **Note**
   * >
   * > For {@link WorkerSynthesizer}, the `Worker` itself is owned by you.
   * > Terminate it after calling this method if it is no longer needed.
   */
  destroy(): void;
  /**
   * Sets `spessasynth_core`'s log level in the processor.
   * @example
   * ```js
   * // Enable all logs
   * synth.setLogLevel(true, true, true);
   * ```
   *
   * @param enableInfo Enable info (verbose)
   * @param enableWarning Enable warnings (unrecognized messages)
   * @param enableGroup Enable groups (to group a lot of logs)
   */
  setLogLevel(enableInfo: boolean, enableWarning: boolean, enableGroup: boolean): void;
  /**
   * Locks or unlocks a given {@link GlobalMIDIParameter}.
   * This prevents any changes to it until it's unlocked.
   * @example
   * ```js
   * // Lock the MIDI system to GS
   * synth.lockMIDIParameter("system", "gs");
   * ```
   *
   * @param parameter The Global MIDI Parameter to lock.
   * @param isLocked If the parameter should be locked.
   */
  lockMIDIParameter<P extends keyof GlobalMIDIParameter>(parameter: P, isLocked: boolean): void;
  /**
   * Sets a {@link GlobalSystemParameter} to a given value.
   * @example
   * ```js
   * // Set the master gain to 200%
   * synth.setSystemParameter("gain", 2);
   * ```
   *
   * @param parameter The parameter to set.
   * @param value The value to set.
   */
  setSystemParameter<K extends keyof GlobalSystemParameter>(parameter: K, value: GlobalSystemParameter[K]): void;
  /**
   * Gets the current {@link SynthesizerSnapshot} of the synthesizer.
   */
  getSnapshot(): Promise<import("spessasynth_core").SynthesizerSnapshot>;
  /**
   * Adds a new channel to the synthesizer.
   * The channel appears in {@link BasicSynthesizer.midiChannels} once the core confirms it with a
   * {@link LibSynthesizerEvent.channelAdded `channelAdded`} event.
   */
  addNewChannel(): void;
  /**
   * Connects a given channel output to the given audio node.
   * Note that this output is only meant for visualization and may be silent when an insertion effect for this channel is enabled.
   * @example
   * ```js
   * // Create an analyzer for channel 1
   * const analyzer = context.createAnalyser();
   * synth.connectChannel(analyzer, 0);
   * ```
   *
   * @param targetNode The node to connect to.
   * @param channelNumber The channel number to connect to, will be rolled over if value is greater than 15.
   * @returns The target node.
   */
  connectChannel(targetNode: AudioNode, channelNumber: number): AudioNode;
  /**
   * Disconnects a given channel output from the given audio node.
   * @example
   * ```js
   * // Disconnect the analyzer from earlier
   * synth.disconnectChannel(analyzer, 0);
   * ```
   *
   * @param targetNode The node to disconnect from.
   * @param channelNumber The channel number to disconnect, will be rolled over if value is greater than 15.
   */
  disconnectChannel(targetNode: AudioNode, channelNumber: number): void;
  /**
   * Sends a raw MIDI message to the synthesizer.
   * @example
   * ```js
   * // Send a MIDI note on message for channel 2 with note 61 (C#) and velocity 120
   * synth.sendMessage([0x92, 0x3d, 0x78]);
   * ```
   *
   * @param message  The MIDI message to process.
   * @param channelOffset Adds to the channel number of the message. It defaults to 0.
   * @param eventOptions Additional options for this command.
   */
  sendMessage(message: Iterable<number>, channelOffset?: number, eventOptions?: SynthMethodOptions): void;
  /**
   * Starts playing a note.
   *
   * > **Note**
   * >
   * > A velocity of 0 is treated like a Note Off message.
   * @example
   * ```js
   * // Start the note 64 (E) on channel 0 with velocity of 120
   * synth.noteOn(0, 64, 120);
   * ```
   *
   * @param channel The MIDI channel to use. It usually ranges from 0 to 15, but it depends on the channel count.
   * @param midiNote The MIDI note number to play. Ranges from 0 to 127.
   * @param velocity Controls how loud the note is. Ranges from 0 to 127, where 127 is the loudest and 1 is the quietest.
   * @param eventOptions Additional options for this command.
   */
  noteOn(channel: number, midiNote: number, velocity: number, eventOptions?: SynthMethodOptions): void;
  /**
   * Stops playing a note.
   * @example
   * ```js
   * // Stop the note 77 (F) on channel 15
   * synth.noteOff(15, 77);
   * ```
   *
   * @param channel The MIDI channel to use. It usually ranges from 0 to 15, but it depends on the channel count.
   * @param midiNote The MIDI note number to stop. Ranges from 0 to 127.
   * @param eventOptions Additional options for this command.
   */
  noteOff(channel: number, midiNote: number, eventOptions?: SynthMethodOptions): void;
  /**
   * Stop all notes. Equivalent of MIDI "panic".
   * @param force If the notes should immediately be stopped, defaults to false.
   */
  stopAll(force?: boolean): void;
  /**
   * Set a given MIDI controller to a given value.
   *
   * > **Tip**
   * >
   * > Refer to [this table](https://spessasus.github.io/spessasynth_core/extra/midi-implementation#default-supported-controllers)
   * > for the list of controllers supported by default.
   * @example
   * ```js
   * // Set controller 10 (Channel Pan) on channel 2 to 127 (hard right)
   * synth.controllerChange(2, 10, 127);
   * ```
   *
   * @param channel The MIDI channel to use. It usually ranges from 0 to 15, but it depends on the channel count.
   * @param controller The MIDI CC number of the controller to change.
   * @param value The value to set the given controller to. Ranges from 0 to 127.
   * @param eventOptions Additional options for this command.
   */
  controllerChange(channel: number, controller: MIDIController, value: number, eventOptions?: SynthMethodOptions): void;
  /**
   * Fully resets the synthesizer to GS mode.
   */
  reset(): void;
  /**
   * Apply pressure to the given channel. It usually controls the vibrato amount.
   * @example
   * ```js
   * // Set channel 1 pressure to 64 (middle)
   * synth.channelPressure(1, 64);
   * ```
   *
   * @param channel The MIDI channel to use. It usually ranges from 0 to 15, but it depends on the channel count.
   * @param pressure The pressure to apply. Ranges from 0 to 127. 0 means no pressure, 127 means max.
   * @param eventOptions Additional options for this command.
   */
  channelPressure(channel: number, pressure: number, eventOptions?: SynthMethodOptions): void;
  /**
   * Apply pressure to the given note on a given channel.
   * It may be bound to specific parameters with system exclusive messages to allow for
   * extra controls, such as per-note pitch wheel.
   * @example
   * ```js
   * // Set channel 11 pressure on note 60 (C) to 127 (max)
   * synth.polyPressure(11, 60, 127);
   * ```
   *
   * @param channel The MIDI channel to use. It usually ranges from 0 to 15, but it depends on the channel count.
   * @param midiNote The MIDI note number to apply pressure to. Ranges from 0 to 127.
   * @param pressure The pressure to apply. Ranges from 0 to 127.
   * @param eventOptions Additional options for this command.
   */
  polyPressure(channel: number, midiNote: number, pressure: number, eventOptions?: SynthMethodOptions): void;
  /**
   * Change the channel's pitch, including the currently playing notes.
   * @example
   * ```js
   * // Set pitch bend on channel 1 to middle (no change)
   * synth.pitchWheel(1, 8192);
   * ```
   *
   * @param channel The MIDI channel to use. It usually ranges from 0 to 15, but it depends on the channel count.
   * @param value The 14-bit pitch value. Ranges from 0 to 16383 where 8192 is no pitch change.
   * @param eventOptions Additional options for this command.
   */
  pitchWheel(channel: number, value: number, eventOptions?: SynthMethodOptions): void;
  /**
   * Change the channel's pitch bend range in semitones.
   * It uses Registered Parameter Number controllers internally.
   *
   * > **Tip**
   * >
   * > The pitch bend range can be decimal, for example, 0.5 means +- half a semitone.
   * > The fractional part is sent through the Data Entry LSB with a precision of 1/128 of a semitone.
   *
   * @example
   * ```js
   * // Set the pitch bend range on channel 0 to +-12 semitones (one octave)
   * synth.pitchWheelRange(0, 12);
   * ```
   *
   * @param channel The MIDI channel to use. It usually ranges from 0 to 15, but it depends on the channel count.
   * @param range The bend range in semitones.
   * @param eventOptions Additional options for this command.
   */
  pitchWheelRange(channel: number, range: number, eventOptions?: SynthMethodOptions): void;
  /**
   * Changes the program for the given channel.
   * @example
   * ```js
   * // Change the program on channel 0 to 16 (drawbar organ)
   * synth.programChange(0, 16);
   * ```
   *
   * @param channel The MIDI channel to use. It usually ranges from 0 to 15, but it depends on the channel count.
   * @param programNumber The MIDI program number to use. Ranges from 0 to 127.
   * @param eventOptions Additional options for this command.
   */
  programChange(channel: number, programNumber: number, eventOptions?: SynthMethodOptions): void;
  /**
   * Sends a MIDI Sysex message to the synthesizer.
   *
   * > **Tip**
   * >
   * > Refer to the
   * > [MIDI Implementation](https://spessasus.github.io/spessasynth_core/extra/midi-implementation/#system-exclusives)
   * > for the list of supported System Exclusives.
   *
   * @example
   * ```js
   * // Send a GS DT1 Use Drums On Channel 10 (turn channel 10 into a drum channel)
   * synth.systemExclusive([
   *     0x41, 0x10, 0x42, 0x12, 0x40, 0x1a, 0x15, 0x01, 0x10, 0xf7
   * ]);
   *
   * // Send the same message with a channel offset of 10 (turn channel 20 into a drum channel)
   * synth.systemExclusive(
   *     [0x41, 0x10, 0x42, 0x12, 0x40, 0x1a, 0x15, 0x01, 0x10, 0xf7],
   *     10
   * );
   * ```
   *
   * @param messageData The message's data, excluding the F0 byte, but including the F7 at the end.
   * @param channelOffset The channel offset for the message as they usually can only address the first 16 channels.
   *   For example, to send a system exclusive on channel 16 (0-based),
   *   send a system exclusive for channel 0 and specify the channel offset to be 16.
   * @param eventOptions Additional options for this command.
   */
  systemExclusive(messageData: number[] | Iterable<number> | Uint8Array, channelOffset?: number, eventOptions?: SynthMethodOptions): void;
  /**
   * Tunes individual MIDI key numbers on a given program using the MIDI Tuning Standard.
   * Think of it as a pitch wheel but for individual notes.
   *
   * > **Warning**
   * >
   * > This tuning is not applied per channel, but per MIDI program number.
   *
   * @param program The MIDI program to tune. Ranges from 0 to 127.
   * @param tunings An array of tunings, each containing two properties:
   * - `sourceKey` - The MIDI note number to tune.
   * - `targetPitch` - The MIDI note number of the target pitch.
   *   Fractional values are allowed, for example, 60.5 is C plus 50 cents.
   *   A `targetPitch` of `-1` restores the default tuning.
   */
  tuneKeys(program: number, tunings: {
    sourceKey: number;
    targetPitch: number;
  }[]): void;
  /**
   * Yes please!
   *
   * Cranks the reverb up to the max and returns a string that says: `That's the spirit!`
   */
  reverbateEverythingBecauseWhyNot(): "That's the spirit!";
  protected addNewChannelInternal(): void;
  /**
   * Sends a channel voice message.
   * @param statusByte The status byte without the channel.
   * @param channel The channel number, which may be above 15.
   * @param data The data bytes.
   * @param eventOptions Additional options for this command.
   */
  private sendChannelMessage;
  /**
   * Handles the received event from core.
   * @param event The event received from the core.
   */
  private receiveEventCallback;
}
/**
 * The sequencer plays MIDI sequences using a {@link WorkletSynthesizer} or {@link WorkerSynthesizer}.
 *
 * @group Sequencer
 */
export declare class Sequencer {
  /**
   * The data of all the sequences, stored like the {@link Sequencer.midiData} property, but for all songs.
   * Allows creating playlists with the decoded titles and metadata.
   */
  songListData: MIDIData[];
  /**
   * The sequencer's event handler.
   * It allows setting up custom event listeners for the sequencer.
   */
  eventHandler: SeqEventHandler;
  /**
   * Indicates whether the sequencer has finished playing a sequence.
   */
  isFinished: boolean;
  /**
   * The synthesizer attached to this sequencer.
   */
  readonly synth: BasicSynthesizer;
  /**
   * The data of the current sequence.
   * Undefined if the data is currently loading or if no song is playing.
   *
   * The {@link BasicMIDI.embeddedSoundBank} and {@link BasicMIDI.timeline} properties
   * and {@link MIDITrack.events} in the tracks are all empty to avoid copying the entire file between threads.
   *
   * > **Tip**
   * >
   * > To get the actual MIDI data, use the {@link Sequencer.getMIDI} method.
   *
   * > **Danger**
   * >
   * > The sequencer doesn't instantly get the new MIDI information.
   * > Make sure to listen for the {@link LibSequencerEvent.songChange `songChange`} event instead of waiting or assuming that the data is available instantly.
   * > Also keep in mind that the sequencer _preloads_ the samples for the MIDI.
   * > This can be disabled with `spessasynth_core`'s {@link SpessaSynthSequencer.preload}, accessible through {@link BasicSynthesizerCore.sequencers}.
   */
  midiData?: MIDIData;
  /**
   * The MIDI ports to play to.
   * Key is channel offset, value is the port.
   */
  private midiOutputs;
  private isLoading;
  /**
   * How many play messages were sent.
   * A `songEnded` message with a lower count is late, as a newer play is on its way.
   */
  private playCount;
  /**
   * Indicates if the sequencer is paused.
   * Paused if a number, undefined if playing.
   */
  private pausedTime?;
  /**
   * Pending {@link Sequencer.getMIDI} calls, in the order they were requested.
   */
  private readonly pendingMIDIRequests;
  private highResTimeOffset;
  /**
   * Absolute playback start time, based on the synth's time.
   */
  private absoluteStartTime;
  /**
   * For sending the messages to the correct `SpessaSynthSequencer` in core.
   */
  private readonly sequencerID;
  /**
   * Creates a new MIDI sequencer for playing back MIDI files.
   *
   * > **Tip**
   * >
   * > As of `v4.1.0` you can connect more than 1 {@link Sequencer} to a synthesizer!
   *
   * @param synth The synthesizer instance to play back to.
   * @param options Optional configuration for the sequencer.
   */
  constructor(synth: BasicSynthesizer, options?: Partial<SequencerOptions>);
  private _shuffledSongIndexes;
  /**
   * The shuffled song indexes, pointing to songs in {@link Sequencer.songListData}.
   * This is used when {@link Sequencer.shuffleSongs} is enabled.
   */
  get shuffledSongIndexes(): number[];
  /**
   * Internal loop count marker (`Infinity` loops forever).
   */
  private _loopCount;
  /**
   * The number of loops remaining until the loop is disabled.
   */
  get loopCount(): number;
  /**
   * The number of loops remaining until the loop is disabled.
   * Set to `Infinity` to loop forever.
   * It will automatically decrease by one every loop.
   * Set to 0 to disable loops.
   * @param val The new loop count.
   */
  set loopCount(val: number);
  private _autoNextSong;
  /**
   * If the sequencer moves on to the next song in the list when a song ends.
   * When off, every song ends like the only song in a list: the sequencer pauses at its end and calls `songEnded`.
   *
   * Defaults to true.
   */
  get autoNextSong(): boolean;
  /**
   * If the sequencer moves on to the next song in the list when a song ends.
   * @param val The new value for this parameter.
   */
  set autoNextSong(val: boolean);
  private _songIndex;
  /**
   * The current song number in the playlist.
   * If shuffle mode is enabled, this is the index of the shuffled song list.
   */
  get songIndex(): number;
  /**
   * Sets the current song number in the playlist.
   * If shuffle mode is enabled, this is the index of the shuffled song list.
   * @param value The new song index to set.
   */
  set songIndex(value: number);
  private _currentTempo;
  /**
   * The current song's tempo in BPM.
   */
  get currentTempo(): number;
  /**
   * The current song's length, in seconds.
   * 0 if no track is currently loaded.
   */
  get duration(): number;
  private _songCount;
  /**
   * The number of songs in the playlist.
   */
  get songCount(): number;
  private _skipToFirstNoteOn;
  /**
   * Indicates if the sequencer should skip to the first note-on event when the time is set before it.
   */
  get skipToFirstNoteOn(): boolean;
  /**
   * Indicates if the sequencer should skip to the first note-on event when the time is set before it.
   * @param val The new value for this parameter.
   */
  set skipToFirstNoteOn(val: boolean);
  /**
   * Controls the playback's rate.
   */
  private _playbackRate;
  /**
   * Controls how fast the song plays (1 is normal, 0.5 is half speed, etc.).
   */
  get playbackRate(): number;
  /**
   * Controls how fast the song plays (1 is normal, 0.5 is half speed, etc.).
   * @param value The new playback rate.
   */
  set playbackRate(value: number);
  private _shuffleSongs;
  /**
   * Controls if the sequencer should shuffle the songs in the song list.
   * If true, the sequencer will play the songs in a random order.
   *
   * Songs are shuffled on a {@link Sequencer.loadNewSongList} call.
   */
  get shuffleSongs(): boolean;
  /**
   * Controls if the sequencer should shuffle the songs in the song list.
   * If true, the sequencer will play the songs in a random order.
   *
   * Songs are shuffled on a {@link Sequencer.loadNewSongList} call.
   * @param value The new value for this parameter.
   */
  set shuffleSongs(value: boolean);
  private _externalMIDIPlayback;
  /**
   * Enables or disables sending MIDI messages to the attached MIDI ports.
   *
   * > **Tip**
   * >
   * > Also see {@link MIDIDeviceHandler}.
   */
  get externalMIDIPlayback(): boolean;
  /**
   * Enables or disables sending MIDI messages to the attached MIDI ports.
   *
   * > **Tip**
   * >
   * > Also see {@link MIDIDeviceHandler}.
   * @param value The new value for this parameter.
   */
  set externalMIDIPlayback(value: boolean);
  /**
   * The current playback time of the song in seconds.
   */
  get currentTime(): number;
  /**
   * Seeks to the specified time.
   * @param time The new time in seconds.
   */
  set currentTime(time: number);
  /**
   * A smoothed version of {@link Sequencer.currentTime}.
   * Use for visualization as it's not affected by the `AudioContext` stutter.
   */
  get currentHighResolutionTime(): number;
  /**
   * True if paused or stopped (including before the first {@link Sequencer.play} call and after the song ends), false if playing.
   */
  get paused(): boolean;
  /**
   * Gets the actual {@link BasicMIDI} sequence, complete with track data.
   * @throws Error If no MIDI is loaded.
   */
  getMIDI(): Promise<BasicMIDI>;
  /**
   * Loads a new song list.
   * Note that this does not start playing the songs automatically.
   * @param midiBuffers The MIDI files to play.
   */
  loadNewSongList(midiBuffers: SuppliedMIDIData[]): void;
  /**
   * Connects a given MIDI output port and plays the sequence to it.
   *
   * > **Note**
   * >
   * > You can also use the {@link MIDIDeviceHandler}.
   *
   * > **Warning**
   * >
   * > Remember to enable {@link Sequencer.externalMIDIPlayback}!
   *
   * @param output The output to connect.
   * @param channelOffset The channel offset of this output for multi-port files. For example 0 means the first port, 16 means the second port and so on.
   */
  connectMIDIOutput(output: {
    send: (data: number[]) => unknown;
  }, channelOffset?: number): void;
  /**
   * Disconnects a given MIDI output port from the sequencer.
   *
   * > **Warning**
   * >
   * > Remember to disable {@link Sequencer.externalMIDIPlayback}
   * > if you want to use the synthesizer for playback.
   *
   * @param output The output to disconnect.
   */
  disconnectMIDIOutput(output: {
    send: (data: number[]) => unknown;
  }): void;
  /**
   * Pauses the playback of the sequence.
   */
  pause(): void;
  /**
   * Starts playing or resumes the sequence.
   */
  play(): void;
  /**
   * Resets the connected MIDI outputs when the page is closed.
   */
  private readonly resetOnUnload;
  private handleMessage;
  private callEventInternal;
  private resetMIDIOutput;
  private recalculateStartTime;
  private sendMessage;
}
/**
 * Midi_handler.js
 * purpose: handles the connection between MIDI devices and synthesizer/sequencer via Web MIDI API
 */
/**
 * Wrapper around the Web MIDI API's `MIDIPort`.
 *
 * @group Web MIDI
 */
export declare class LibMIDIPort {
  /**
   * The actual Web MIDI API port.
   */
  readonly port: MIDIPort;
  protected constructor(port: MIDIPort);
  /**
   * The `id` read-only property of the MIDIPort interface returns the unique ID of the port.
   */
  get id(): string;
  /**
   * The `name` read-only property of the MIDIPort interface returns the system name of the port.
   */
  get name(): string | null;
  /**
   * The `manufacturer` read-only property of the MIDIPort interface returns the manufacturer of the port.
   */
  get manufacturer(): string | null;
  /**
   * The `version` read-only property of the MIDIPort interface returns the version of the port.
   */
  get version(): string | null;
}
/**
 * Wrapper around the Web MIDI API's `MIDIInput`.
 *
 * @group Web MIDI
 */
export declare class LibMIDIInput extends LibMIDIPort {
  /**
   * The actual Web MIDI API port.
   */
  readonly port: MIDIInput;
  private readonly connectedSynths;
  /**
   * Connects the input to a given synth, listening for all incoming events.
   * @param synth The synth to connect to.
   */
  connect(synth: BasicSynthesizer): void;
  /**
   * Disconnects the input from a given synth.
   * @param synth The synth to disconnect from.
   */
  disconnect(synth: BasicSynthesizer): void;
}
/**
 * Wrapper around the Web MIDI API's `MIDIOutput`.
 *
 * @group Web MIDI
 */
export declare class LibMIDIOutput extends LibMIDIPort {
  /**
   * The actual Web MIDI API port.
   */
  readonly port: MIDIOutput;
  /**
   * Connects a given sequencer to the output, playing back the MIDI file to it.
   * @param seq The sequencer to connect.
   * @param channelOffset The channel offset of this output for multi-port files.
   * For example 0 means the first port, 16 means the second port and so on.
   */
  connect(seq: Sequencer, channelOffset?: number): void;
  /**
   * Disconnects a sequencer from the output.
   * @param seq The sequencer to disconnect.
   */
  disconnect(seq: Sequencer): void;
}
/**
 * Provides an easy way to connect physical MIDI devices
 * to the synthesizer and sequencer using the Web MIDI API.
 *
 * @group Web MIDI
 */
export declare class MIDIDeviceHandler {
  /**
   * The available MIDI inputs. ID maps to the input.
   */
  readonly inputs: Map<string, LibMIDIInput>;
  /**
   * The available MIDI outputs. ID maps to the output.
   */
  readonly outputs: Map<string, LibMIDIOutput>;
  /**
   * Called after a device was connected or disconnected, once {@link MIDIDeviceHandler.inputs} and {@link MIDIDeviceHandler.outputs} are updated.
   *
   * > **Note**
   * >
   * > A device that gets reconnected gets a new {@link LibMIDIInput} or {@link LibMIDIOutput} wrapper,
   * > so it needs to be connected again. The previous wrapper stops working.
   */
  onDeviceChange?: () => unknown;
  private constructor();
  /**
   * Initializes the connection to physical MIDI devices.
   * @param requestSysEx If the System Exclusive access should be requested.
   * If it is denied, the access without System Exclusive messages is requested instead.
   * @returns The MIDI device handler.
   * @throws Error If the MIDI devices fail to initialize or the Web MIDI API is not supported.
   */
  static createMIDIDeviceHandler(requestSysEx?: boolean): Promise<MIDIDeviceHandler>;
}
/**
 * This class adds [Web MIDI Link](https://www.g200kg.com/en/docs/webmidilink/) support to the synthesizer.
 *
 * Web MIDI Link allows other web pages (for example, online MIDI editors) to control the synthesizer by sending MIDI messages to its window.
 *
 * @group Web MIDI
 */
export declare class WebMIDILinkHandler {
  private readonly listener;
  /**
   * Initializes support for [Web MIDI Link](https://www.g200kg.com/en/docs/webmidilink/).
   *
   * Once created, the handler listens for `postMessage` events from the parent window.
   * When it receives a MIDI message in the format `"midi,xx,yy,zz"` (hex bytes), it forwards it to the synthesizer.
   * @param synth The synthesizer instance to connect the link to.
   */
  constructor(synth: BasicSynthesizer);
  /**
   * Stops listening for Web MIDI Link messages.
   */
  close(): void;
}
/**
 * The default {@link SequencerOptions} used by the {@link Sequencer}.
 *
 * @group Sequencer
 */
export declare const DEFAULT_SEQUENCER_OPTIONS: SequencerOptions;
/**
 * The default {@link SynthConfig} used by the synthesizers.
 *
 * @group Synthesizer.Basic
 */
export declare const DEFAULT_SYNTH_CONFIG: SynthConfig;
/**
 * Options for writing a file with the {@link WorkerSynthesizer}.
 *
 * @group Synthesizer.Worker
 */
export type WorkerSynthWriteOptions<K> = K & {
  /**
   * The function that tracks the writing progress, called with a value from 0 to 1.
   */
  progressFunction?: (args: SynthesizerProgress["workerSynthWriteFile"]) => unknown;
};
/**
 * Result of split rendered audio.
 *
 * @group Synthesizer.Worker
 */
export interface RenderAudioResult {
  /**
   * The complete stereo mix, including the effects and convolver.
   */
  output: AudioBuffer;
  /**
   * An array of 16 `AudioBuffer`s, one for each MIDI channel.
   * These are the dry channel outputs and are intended for visualization only.
   */
  visual: AudioBuffer[];
}
/**
 * Options for rendering the audio data in {@link WorkerSynthesizer}.
 *
 * @group Synthesizer.Worker
 */
export type RenderAudioOptions = Omit<Partial<WorkerRenderAudioOptions>, "separateChannels">;
/**
 * This synthesizer uses a Worker communicating with an AudioWorklet to provide real-time playback along with methods to export the data in various formats.
 *
 * > **Tip**
 * >
 * > A comparison of both synthesizers [can be found here](../../../docs/extra/comparing-synthesizers.md).
 *
 * > **Note**
 * >
 * > An example demonstrating the capabilities of this synthesizer [can be found here](../../../docs/getting-started/worker-synth-example.md).
 *
 * @group Synthesizer.Worker
 */
export declare class WorkerSynthesizer extends BasicSynthesizer {
  /**
   * Time offset for syncing with the synth.
   */
  private timeOffset;
  /**
   * Creates a new instance of a Worker-based synthesizer.
   *
   * > **Warning**
   * >
   * > Make sure to {@link WorkerSynthesizer.registerPlaybackWorklet}!
   *
   * > **Important**
   * >
   * > Also see {@link WorkerSynthesizerCore} for initializing the worker side of the synthesizer.
   *
   * @example
   * Below is a simple example of creating a new synthesizer.
   * Note that the two snippets are two files, one for the worker and one in the main thread.
   *
   * ```js
   * // Worker
   * let workerSynthCore;
   * // Wait for the first message with parameters
   * onmessage = (e) => {
   *     if (e.ports[0]) {
   *         // Initialize
   *         workerSynthCore = new WorkerSynthesizerCore(
   *             e.data,
   *             e.ports[0],
   *             postMessage.bind(globalThis)
   *         );
   *     } else {
   *         // Handle all other messages
   *         void workerSynthCore.handleMessage(e.data);
   *     }
   * };
   * ```
   *
   * ```ts
   * // Main thread
   * // Create the audio context
   * const context = new AudioContext({
   *     sampleRate: 44100
   * });
   * // Register the worklet
   * await WorkerSynthesizer.registerPlaybackWorklet(context);
   * // Create the worker
   * const worker = new Worker(
   *     // Make sure that your path is correct
   *     new URL("worker.js", import.meta.url)
   * );
   * // Create the synthesizer and bind it to the worker
   * const synth = new WorkerSynthesizer(context, worker.postMessage.bind(worker));
   * worker.onmessage = (e) => synth.handleWorkerMessage(e.data);
   * ```
   *
   * @param context The audio context for the synthesizer to use.
   * @param workerPostMessage The `postMessage` function of the Worker that the synthesizer will use.
   * The raw `Worker.postMessage` can be passed here.
   * This can be used for intercepting messages.
   * @param config Optional configuration for the synthesizer.
   */
  constructor(context: AudioContext, workerPostMessage: typeof Worker.prototype.postMessage, config?: Partial<SynthConfig>);
  /**
   * Returns the adjusted time, in sync with the worker's internal time which may differ from the `AudioContext` time.
   */
  get currentTime(): number;
  /**
   * Registers an audio worklet for the WorkerSynthesizer.
   * @param context The context to register the worklet for.
   * @param maxQueueSize The maximum number of 128-sample chunks to store in the worklet.
   * Higher values result in fewer dropouts but higher latency.
   */
  static registerPlaybackWorklet(context: BaseAudioContext, maxQueueSize?: number): Promise<void>;
  /**
   * Handles a return message from the worker.
   *
   * Usually you're going to do
   * ```ts
   * yourWorker.onmessage = (e) => synth.handleWorkerMessage(e.data);
   * ```
   * but this can also be used to intercept return messages if needed.
   * @param events The events received from the Worker.
   */
  handleWorkerMessage(events: BasicSynthesizerReturnMessage[]): void;
  /**
   * Writes a DLS file directly in the worker.
   * This pauses the playback if it is playing.
   *
   * @param options Optional configuration for writing the DLS file.
   * @returns The file array buffer and its suggested name.
   */
  writeDLS(options?: Partial<WorkerSynthWriteOptions<WorkerDLSWriteOptions>>): Promise<SynthesizerReturn["workerSynthWriteFile"]>;
  /**
   * Writes an SFe file directly in the worker.
   * This pauses the playback if it is playing.
   *
   * @param options Optional configuration for writing the SFe file.
   * @returns The file array buffer and its suggested name.
   */
  writeSFe(options?: Partial<WorkerSynthWriteOptions<WorkerSFeWriteOptions>>): Promise<SynthesizerReturn["workerSynthWriteFile"]>;
  /**
   * Writes an SF2/SF3 file directly in the worker.
   * This pauses the playback if it is playing.
   *
   * @param options Optional configuration for writing the SF2 file.
   * @returns The file array buffer and its suggested name.
   */
  writeSF2(options?: Partial<WorkerSynthWriteOptions<WorkerSoundFont2WriteOptions>>): Promise<SynthesizerReturn["workerSynthWriteFile"]>;
  /**
   * Writes an embedded MIDI (RMIDI) file directly in the worker.
   * This pauses the playback if it is playing.
   *
   * @param options Optional configuration for writing the RMIDI file.
   * @returns The file array buffer.
   */
  writeRMIDI(options?: Partial<WorkerSynthWriteOptions<WorkerRMIDIWriteOptions>>): Promise<ArrayBuffer>;
  /**
   * Renders the current song in the connected sequencer to a single stereo `AudioBuffer`.
   * This pauses the playback if it is playing.
   * @param sampleRate The sample rate to use, in Hertz.
   * @param renderOptions Options for rendering the audio data.
   * @returns The complete stereo output, including the effects and convolver.
   */
  renderAudio(sampleRate: number, renderOptions?: RenderAudioOptions): Promise<AudioBuffer>;
  /**
   * Renders the current song in the connected sequencer to the complete stereo output plus separate channel buffers.
   * This pauses the playback if it is playing.
   * @param sampleRate The sample rate to use, in Hertz.
   * @param renderOptions Options for rendering the audio data.
   * @returns The complete stereo output and the separate visualization channels.
   */
  renderAudioSplit(sampleRate: number, renderOptions?: RenderAudioOptions): Promise<RenderAudioResult>;
  /**
   * Writes a file in the worker, reporting the progress.
   * @param type The message type of the file to write.
   * @param options The complete write options, including the progress function.
   */
  private writeFile;
  private renderAudioInternal;
  /**
   * Renders the convolver buffer with the current impulse response.
   */
  private renderConvolverBuffer;
}
/**
 * This synthesizer uses an AudioWorklet node to provide real-time playback.
 *
 * > **Tip**
 * >
 * > A comparison of both synthesizers [can be found here](../../../docs/extra/comparing-synthesizers.md).
 *
 * > **Note**
 * >
 * > An example demonstrating the capabilities of this synthesizer [can be found here](../../../docs/getting-started/advanced-example.md).
 *
 * @group Synthesizer.Worklet
 */
export declare class WorkletSynthesizer extends BasicSynthesizer {
  /**
   * Creates a new instance of an AudioWorklet-based synthesizer.
   *
   * > **Warning**
   * >
   * > Avoid using multiple synthesizer instances.
   * > The {@link SoundBankManager} and one instance should be sufficient, especially when using more than 16 channels.
   * > See [this comment for more info](https://github.com/spessasus/SpessaSynth/issues/74#issuecomment-2452600985).
   *
   * @param context The audio context.
   * @param config Optional configuration for the synthesizer.
   */
  constructor(context: BaseAudioContext, config?: Partial<SynthConfig>);
  /**
   * Starts an offline audio render.
   *
   * > **Warning**
   * >
   * > Call this method immediately after you've set up the synthesizer.
   * > Do NOT call any other methods after initializing before this one.
   * > Chromium seems to ignore worklet messages for `OfflineAudioContext`.
   *
   * @param config The configuration to use for rendering.
   */
  startOfflineRender(config: OfflineRenderWorkletData<LibSynthesizerSnapshot>): Promise<void>;
  /**
   * Returns a `ChannelMergerNode` with all 16 channel outputs merged into a single one, with multiple channels, layered as follows:
   *
   * - Channel1L, Channel1R
   * - ...
   * - Channel16L, Channel16R
   *
   * This is intended for offline audio rendering via `OfflineAudioContext` to allow extraction of separate channels.
   *
   * > **Note**
   * >
   * > The main output is not included in the merged output,
   * > as Web Audio caps the number of channels at 32 (16 stereo pairs).
   *
   * > **Warning**
   * >
   * > Make sure the `OfflineAudioContext` is created with 32 channels, otherwise the channels will be downmixed.
   *
   * > **Tip**
   * >
   * > An example demonstrating this [can be found here](../../../docs/getting-started/render-split-example.md).
   */
  getMergedOutput(): ChannelMergerNode;
  private stripConvolverFromSnapshot;
}
/**
 * Options for writing a WAV file.
 *
 * @group Writing WAV
 */
export interface LibWaveWriteOptions extends WaveWriteOptions {
  /**
   * The channel offset in the AudioBuffer. Defaults to 0.
   * If the buffer has more than two channels, you can specify the channel offset to use.
   * This is especially useful when extracting a stereo pair from a multichannel audio buffer.
   */
  channelOffset: number;
  /**
   * This option limits the channel count to a given number.
   * Otherwise, all channels starting from {@link LibWaveWriteOptions.channelOffset `channelOffset`} are used.
   */
  channelCount: number;
}
/**
 * Converts an `AudioBuffer` into a fully valid WAVE (.wav) file.
 *
 * > **Important**
 * >
 * > The audio is saved as 16-bit integers by default. Use the `format` option for 8-bit, 24-bit or 32-bit float.
 * >
 * > The metadata uses the `INFO` chunk to write the information. It is encoded with `utf-8`.
 *
 * @param audioBuffer The buffer to write. Multiple channels are allowed.
 * @param options Additional options for writing the file.
 * @returns The binary file.
 *
 * @group Writing WAV
 */
export declare function audioBufferToWav(audioBuffer: AudioBuffer, options?: Partial<LibWaveWriteOptions>): Blob;
export type { ProcessorEventCallback, SequencerEventCallback, WorkerRenderAudioOptions };