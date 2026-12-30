const MANAGER_RELEASE = 'https://github.com/alanmarcero/alan-m-OpenVSTManager/releases/latest';

const repoUrl = (repo) => `https://github.com/alanmarcero/${repo}`;
const releasesUrl = (repo) => `https://github.com/alanmarcero/${repo}/releases/latest`;
const latestReleaseApiUrl = (repo) =>
  `https://api.github.com/repos/alanmarcero/${repo}/releases/latest`;
const shotUrl = (repo) =>
  `https://raw.githubusercontent.com/alanmarcero/${repo}/main/docs/screenshots/preview.png`;

// Facts are taken from each repo's README.
export const MANAGER = {
  name: 'OpenVST Manager',
  summary: 'Installs, updates, and manages the plugins.',
  downloadUrl: MANAGER_RELEASE,
};

export const BETA_NOTE = 'All plugins are in beta. A plugin can change dramatically from one release to the next, and the goal is for each one to keep getting better.';

export const PLUGINS = [
  {
    repo: 'openKicker',
    name: 'openKicker',
    summary: '24-voice 15-model pitched trance kick drum synth across Kick and Effects pages with 6 transient sources, 375 Hz box-cut sculpting, note-snapped 3-band EQ, velocity HP/LP filters, 128 sample-calibrated club, trance, uplifting, and psy factory presets, Beat-4 reverse, and drag-out WAV export.',
  },
  {
    repo: 'openClapper',
    name: 'openClapper',
    summary: '24-voice pitched clap synthesizer with a tuned body, dual-cavity palm formant, granular noise and snap transient layers, multi-burst and up-to-16-hand crowd flam with 0-85 ms pre-beat shift lead-in, impact distortion, gated reverb, 128 sample-calibrated club, trance, uplifting, and psy factory presets, Patch Library, and lookahead brickwall limiter.',
  },
  {
    repo: 'openHatter',
    name: 'openHatter',
    summary: '24-voice tunable spun-bronze and air hi-hat and cymbal synth for club and trance drums with a 14-model air engine, 2.5 s reverse-cymbal riser attack, color/density/grain shaping, modal bronze shell resonators, pitch-tracking multi-bounce stick strikes, Hold notes ADSR, gated shimmer reverb, dotted-sixteenth echo, 128 sample-calibrated club, trance, uplifting, and psy factory presets, Patch Library, and Extended Setup.',
  },
  {
    repo: 'openSmacker',
    name: 'openSmacker',
    summary: '24-voice tunable percussion synthesizer (v3) with four dedicated engines (Snare, Tom, Bell, Rim), 6 body shell voicings, 6 wire sources, key-tracked box cut, pre-shift scoop, 128 sample-calibrated club, trance, uplifting, and psy factory presets, 5-stage master chain, and WAV lock-in.',
  },
  {
    repo: 'openEDMDelay',
    name: 'openEDMDelay',
    summary: 'Beat-synced eight-tap delay with ping-pong, digital, tape, BBD, and lo-fi modes, high/low-pass filters, ducking, and glitch effects.',
  },
  {
    repo: 'openEDMFilter',
    name: 'openEDMFilter',
    summary: 'Dual multimode filters with tempo-synced modulation, envelope followers, and analog-style drive for transitions and resonant builds.',
  },
  {
    repo: 'openDucker',
    name: 'openDucker',
    summary: 'Host-synced, MIDI, and audio-triggered rhythmic volume ducking with 16 editable curves, optional low-band ducking, lookahead, and an effects rack.',
  },
  {
    repo: 'openGlitchFX',
    name: 'openGlitchFX',
    summary: 'Beat-synced 32-step glitch sequencer for buffer stutters, reverse slices, tape stops, and pitch shifts.',
  },
  {
    repo: 'openSausage',
    name: 'openSausage',
    summary: 'Saturation, reverb, rising pitch, and stereo width in series with selectable algorithm sets.',
  },
  {
    repo: 'openWallLimiter',
    name: 'openWallLimiter',
    summary: 'Mastering limiter with five character modes, pre-limiter high/low-pass filters, true-peak protection, and BS.1770 LUFS loudness metering.',
  },
  {
    repo: 'openTunerEQ',
    name: 'openTunerEQ',
    summary: 'Five-band musical equalizer with chromatic note snapping and a live interactive spectrum analyzer.',
  },
  {
    repo: 'openBassSpace',
    name: 'openBassSpace',
    summary: 'Dual-band crossover stereo shaper with separate width control for sub-bass mono tightening and upper-band stereo expansion.',
  },
  {
    repo: 'openFruit',
    name: 'openFruit',
    summary: '16-track drum sampler and step sequencer (defaulting to 4 MIDI Input tracks) with Octaves and Channels MIDI routing, time-preserving Pitch Lock and polyphonic Transpose (Auto/Lock/Shift), per-track Tempo Match (1/2x, 1x, 2x) with seamless Loop hold, filename and beat-1 loop tonic detection, live waveform playhead, inline sample-stepping arrows, and four pattern pages.',
  },
  {
    repo: 'OpenAM-01',
    name: 'OpenAM-01',
    summary: '24-voice hardware-calibrated SH-01A virtual-analog polysynth pre-loaded with my 64-patch SH-01A bank, IR3109 4-pole ladder, BA662 VCA, fast ORIGINAL and audio-rate ADVANCED LFOs, Analog Unison Models, dot-matrix LCD, arpeggio, 100-step sequencer, and .PRM patch loading.',
  },
  {
    repo: 'OpenAM-08',
    name: 'OpenAM-08',
    summary: '24-voice hardware-calibrated dual-part JP-08 virtual-analog polysynth pre-loaded with my JP-08 patch bank (64 patches, 8 presets, 16 patterns), IR3109 4-pole ladder with BA662 feedback knee, bipolar/unipolar Cross-Mod, fast per-sample 6-wave LFO, Analog Unison Models, JUNO-106 and CE-1 choruses, and .PRM backup loading.',
  },
  {
    repo: 'OpenAM-SP',
    name: 'OpenAM-SP',
    summary: '24-voice polyphonic and monophonic Slim Phatty virtual-analog synthesizer pre-loaded with my 100-patch Slim Phatty bank, Analog Unison Models, dot-matrix LCD, arpeggiator, and hardware SysEx dump loading and saving.',
  },
  {
    repo: 'OpenAM-R2',
    name: 'OpenAM-R2',
    summary: "24-voice hardware-calibrated bi-timbral Prophet '08 and Rev2 virtual-analog polysynth pre-loaded with my 128-patch Prophet '08 bank (with '08 mode), PA397 4-pole ladder (HF GBW Q & swept-cutoff substeps), waveshapers, Pin-6 hard sync, VCA attack thump, and 8-voice tolerances, Analog Unison Models, and Prophet '08 / Rev2 SysEx patch loading and saving.",
  },
  {
    repo: 'OpenAM-NL3',
    name: 'OpenAM-NL3',
    summary: 'Clean-room 24-voice hardware-calibrated Lead 3 virtual-analog, deep-FM, and morphing polysynth pre-loaded with 256 patches (my NL3 and NL2-for-NL3 banks), Analog Unison Models, Dual Unison, Chord Memory, arpeggiator, and OS v1.20 .syx/.mid support.',
  },
  {
    repo: 'OpenAM-ATC1',
    name: 'OpenAM-ATC1',
    summary: 'Clean-room 24-voice ATC-1 analog synthesizer with all 4 switchable filter cartridges (MINI, S.E.M., 303, 2600), Analog Unison and Poly modes, 640 bundled patches (128 in Alan M Bank A plus all 512 factory patches), 49-key deck, and collapsible 77-parameter editor.',
  },
  {
    repo: 'OpenAM-DM12',
    name: 'OpenAM-DM12',
    summary: 'Clean-room 36-voice DeepMind 12 analog-modeled polyphonic synthesizer pre-loaded with 640 bundled preset slots (led by 128 Alan M Bank A startup patches), Analog Unison Models, dual DCOs, 12/24 dB ZDF VCF, 8-slot mod matrix, 32-step control sequencer, arpeggiator, and bit-exact .syx bank loading.',
  },
  {
    repo: 'openValkyrie',
    name: 'openValkyrie',
    summary: "Clean-room 32-voice, 3-oscillator trancegate synthesizer with 42 waveforms, Fatness/VCS stereo sub-oscillators, 27-mode ZDF resonant filter, integrated 16/32-step stereo audio trancegate, 5-mode arpeggiator, Analog Unison, tempo delay, lush hall reverb, native 'VGRD' .fxb/.fxp bank manager, and 128-patch Alan M Bank A.",
    fallbackShotUrl: '/img/plugins/openValkyrie.png',
  },
  {
    repo: 'openZeta',
    name: 'openZeta',
    summary: 'Clean-room 32-voice, 6-oscillator real-time FFT-bandlimited waveshaping synthesizer with 60 factory waves + 6 user WAV slots, 14 waveshapers, 48-saw MULTI stereo stacks, Dual 36 dB/oct Separation ZDF filters (up to 72 dB/oct serial), Analog Unison, 8x 6-stage sloped envelopes, 16-row curved mod matrix, 6-stage FX + 7-band EQ/cabinet simulator, native .fxb/.fxp bank manager, and 128-patch Alan M Bank A.',
    fallbackShotUrl: '/img/plugins/openZeta.png',
  },
  {
    repo: 'OpenAM-NL3-HW',
    name: 'OpenAM-NL3-HW',
    summary: 'Hardware-calibrated Lead 3 emulator running OS v1.20 firmware on emulated MC68331 and 6x DSP56362 silicon, with Analog Unison, 256 bundled Alan M Lead 3 programs pre-installed in emulated User Flash, 26 LED-ring encoders, and Silicon Hardware Inspector. Bring your own Lead 3 OS v1.20 ROM.',
  },
  {
    repo: 'OpenAM-NL1',
    name: 'OpenAM-NL1',
    summary: 'Hardware-level Lead 1 24-voice emulator running v2.70 EPROM firmware on dual stacked MC68331 + 3x DSP56002 boards, with Analog Unison, 40 bundled Alan M Bank A startup programs, and 24C16 EEPROM recall. Bring your own Lead 1 EPROM.',
  },
  {
    repo: 'OpenAM-ProphetVS',
    name: 'OpenAM-ProphetVS',
    summary: 'Hardware-level Prophet VS 24-voice emulator running OS r1.2 firmware across 3 stacked MC68000 boards with 4x I-625 digital oscillators, 24x CEM3379 analog voices, Analog Unison, integrated 3U 45-pot Synth Programmer, dual BBD chorus, 2D vector joystick, and 100-program Alan M Bank A + 32 custom user waves. Bring your own Prophet VS EPROM.',
  },
  {
    repo: 'OpenAM-PSS480',
    name: 'OpenAM-PSS480',
    summary: 'Hardware-level PSS-480/580 24-voice emulator running 65C02 firmware on dual stacked boards with YM3420 2-op FM, YM3419 PCM drums, Stereo Symphonic chorus, 100 bundled Alan M Bank A FM voices, and 100 rhythms. Bring your own PSS-480/580 ROMs.',
  },
  {
    repo: 'OpenAM-PSS680',
    name: 'OpenAM-PSS680',
    summary: 'Hardware-level PSS-680 24-voice emulator with standalone 24-voice YM3420BF FM playback across 359 bundled voices (led by 100 Alan M Bank A startup voices), Full FM Parameter Editor deck, and stereo chorus; drop in your own PSS-680 ROMs for dual stacked 65C02 firmware and 32-wave PCM drum emulation.',
  },
  {
    repo: 'OpenAM-Pulse',
    name: 'OpenAM-Pulse',
    summary: 'Hardware-level Pulse and Pulse+ 24-voice polyphonic rack and monosynth emulator running dual MC68HC11E1 microcontrollers in lockstep with 24 dB/oct transistor ladder filters, 3 oscillators, Analog Unison, 40 bundled Alan M Bank A startup programs, and live Pulse/Pulse+ OS switching. Bring your own Pulse EPROM.',
  },
  {
    repo: 'OpenAM-SX240',
    name: 'OpenAM-SX240',
    summary: 'Hardware-level SX-240 24-voice emulator with the 1984 front panel, running dual 8031 microcontrollers across 3 stacked boards with 24x SSM2044 analog voices, Analog Unison, ST-17 triple-phase BBD ensemble, bundled Alan M Bank A startup patches, and Stock/Tauntek OS switching. Bring your own SX-240 EPROMs.',
  },
  {
    repo: 'OpenAM-TX802',
    name: 'OpenAM-TX802',
    summary: 'Hardware-level TX802 8-part, 32-voice, 6-operator FM emulator running XB224 firmware on dual stacked HD63B03Y boards with YM3609/YM2604 synthesis, 64 bundled Alan M Bank A voices, PCM54HP 16-bit DAC, and live FM scope. Bring your own TX802 XB224 ROM.',
  },
  {
    repo: 'OpenAM-TX81Z',
    name: 'OpenAM-TX81Z',
    summary: 'Hardware-level 1987 TX81Z 24-voice, 8-part, 4-operator, 8-waveform FM emulator with an integrated DT-81Z programmer, DX11-style keybed deck, and YM2414 OPZ core. Plays out of the box via a 24-voice standalone engine with 32-voice Alan M Bank A, factory, and 128 converted 4-op DX7 voices; drop in your own 64 KB TX81Z v1.6 EPROM for 3 stacked HD63B03XP firmware boards.',
  },
  {
    repo: 'OpenAM-AN1x',
    name: 'OpenAM-AN1x',
    summary: 'Hardware-level AN1x 30-voice virtual-analog emulator running v1.04 firmware across 3 stacked H8/3002 boards with YSS236 VOP3 DSPs, YSS233 multi-effects, Analog Unison, ribbon controller, and 128 bundled Alan M Bank A startup voices. Bring your own AN1x v1.04 ROM.',
  },
  {
    repo: 'OpenAM-JX8P',
    name: 'OpenAM-JX8P',
    summary: 'Hardware-level JX-8P 24-voice analog emulator with standalone 24-voice DCO/IR3R05/BBD stereo chorus playback, Analog Unison, bundled Alan M Bank A and factory patches, virtual M-16C cartridge, integrated 50-control PG-800 hardware programmer above the keybed, and collapsible silicon monitor; supply your own JX-8P v2.1 EPROMs for 4 stacked dual HD6303R / 8031 firmware boards.',
  },
  {
    repo: 'OpenAM-AlphaJuno2',
    name: 'OpenAM-AlphaJuno2',
    summary: 'Hardware-level 1985 Alpha Juno-2 (JU-2) 24-voice hybrid polyphonic emulator with an integrated PG-300 programmer, MB87123 DCO, IR3R05 filters, Analog Unison, dual MN3009 BBD stereo chorus, and virtual M-64C cartridge. Plays 1,284 bundled tones out of the box via a 24-voice standalone engine (led by the 64-tone Alan M Bank A startup bank); drop in your own 16 KB Alpha Juno-2 EPROM for 4 stacked Intel 8032 firmware boards.',
  },
  {
    repo: 'OpenAM-SQ80',
    name: 'OpenAM-SQ80',
    summary: 'Hardware-level 1987 SQ-80 24-voice, 8-track Cross-Wave hybrid synthesizer emulator with MC68B09E CPU, ES5503 DOC, 24x CEM3379 analog voices across 3 stacked boards, Analog Unison, and collapsible voice programmer deck. Includes a 24-voice 75-wave synthesized fallback engine and bundled 40-patch Alan M Bank A + factory v1.80 banks out of the box; supply your own SQ-80 OS and wave ROMs for authentic hardware ROM emulation.',
  },
  {
    repo: 'OpenAM-K3',
    name: 'OpenAM-K3',
    summary: 'Hardware-level 1986 K3 / K3m 24-voice hybrid digital wave, 128-harmonic user additive, SSM2044 4-pole analog VCF, and MN3009 stereo BBD chorus synthesizer emulator with Analog Unison, 39-knob studio programmer, interactive 128-harmonic drawbar deck, and SysEx .syx bank manager. Plays 100 bundled Alan M Bank A & B patches out of the box via a 24-voice standalone zero-ROM engine; supply your own K3 / K3m ROMs for 4 stacked 8031 firmware boards.',
    fallbackShotUrl: '/img/plugins/OpenAM-K3.png',
  },
  {
    repo: 'OpenAM-CZ1',
    name: 'OpenAM-CZ1',
    summary: 'Hardware-level 1986 CZ-1 24-voice (48-oscillator) velocity and aftertouch Phase Distortion flagship synthesizer emulator with 3 stacked dual-uPD7810 / uPD933 PD ASIC boards, RC-10/RC-30 cartridge bus, Analog Unison, 3-phase stereo BBD chorus, live d(phi) scope, multi-node 8-stage envelope studio, and SysEx .syx bank manager. Plays bundled 64-patch Alan M Bank A and Studio Classics banks out of the box via a 24-voice standalone PD engine; supply your own CZ-1 ROMs for firmware emulation.',
    fallbackShotUrl: '/img/plugins/OpenAM-CZ1.png',
  },
  {
    repo: 'OpenAM-QS61',
    name: 'OpenAM-QS61',
    summary: 'Hardware-level QS6.1 64-voice emulator running Hitachi H8/510 firmware with SG/FX/Keyscan ASICs, custom HD44780 LCD, 128 bundled Alan M Bank A startup programs, Silicon Hardware Inspector, and optional 16 MB Sound ROM support. Bring your own QS6.1 EPROM.',
  },
  {
    repo: 'OpenAM-VirusClassic',
    name: 'OpenAM-VirusClassic',
    summary: 'Hardware-level Virus Classic Keyboard emulator executing unmodified OS 4.90 Build 061 firmware on emulated SAB 80C535-N and DSP56362 silicon, with bundled Alan M Bank A presets, 24 voices, Analog Unison, 16-part multitimbral engine, Reverb, 17 pattern delays, 6-stage phaser, and 32-band vocoder. Bring your own Virus Classic OS 4.90 ROM.',
  },
  {
    repo: 'OpenAM-VirusA',
    name: 'OpenAM-VirusA',
    summary: 'Hardware-level Virus A Keyboard emulator executing unmodified OS 2.80 (v280g) firmware on dual stacked SAB 80C535-N and DSP56303 boards, with two bundled Alan M RAM banks, 24 voices, Analog Unison, 16-part multitimbral engine, LFO 3, Arpeggiator, Analog Boost, and Delay Color. Bring your own Virus A OS 2.80 ROM.',
  },
  {
    repo: 'openClassicEQ',
    name: 'openClassicEQ',
    summary: 'Ten-band graphic equalizer modeled on the classic 275x116 desktop EQ window with 4Front-style EQ10 and Constant-Q engines, Windowshade mode, skin loading, and .eqf presets.',
  },
  {
    repo: 'openClassicVis',
    name: 'openClassicVis',
    summary: 'Classic 76x16 desktop spectrum analyzer and oscilloscope VST3 with zero-latency audio passthrough, peak falloff controls, refresh rate options, and viscolor.txt skin palettes.',
  },
].map((plugin) => ({
  ...plugin,
  repoUrl: repoUrl(plugin.repo),
  releasesUrl: releasesUrl(plugin.repo),
  latestReleaseApiUrl: latestReleaseApiUrl(plugin.repo),
  shotUrl: plugin.shotUrl ?? shotUrl(plugin.repo),
}));
