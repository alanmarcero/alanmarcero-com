const MANAGER_RELEASE = 'https://github.com/alanmarcero/alan-m-OpenVSTManager-releases/releases/latest';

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
    repo: 'openKicker-releases',
    name: 'openKicker',
    summary: '12-model pitched trance kick drum synth across Kick and Effects pages with note-snapped 3-band EQ, velocity HP/LP filters, Beat-4 reverse, and drag-out WAV export.',
  },
  {
    repo: 'openClapper-releases',
    name: 'openClapper',
    summary: 'Pitched clap synthesizer with a tuned body, multi-burst flam of up to five hands, impact distortion, gated reverb, Patch Library, and lookahead brickwall limiter.',
  },
  {
    repo: 'openHatter-releases',
    name: 'openHatter',
    summary: 'Tunable spun-bronze and air hi-hat synth for electronic and trance drums with a 10-model air engine, modal bronze shell resonators, pitch-tracking multi-bounce stick strikes, Hold notes ADSR, gated shimmer reverb, dotted-sixteenth echo, reverse swell, Patch Library, and Extended Setup.',
  },
  {
    repo: 'openSmacker-releases',
    name: 'openSmacker',
    summary: 'Tunable percussion synthesizer (v3) with four dedicated engines (Snare, Tom, Bell, Rim), 56 factory presets, 5-stage master chain, and WAV lock-in.',
  },
  {
    repo: 'openEDMDelay-releases',
    name: 'openEDMDelay',
    summary: 'Beat-synced eight-tap delay with ping-pong, digital, tape, BBD, and lo-fi modes, high/low-pass filters, ducking, and glitch effects.',
  },
  {
    repo: 'openEDMFilter-releases',
    name: 'openEDMFilter',
    summary: 'Dual multimode filters with tempo-synced modulation, envelope followers, and analog-style drive for transitions and resonant builds.',
  },
  {
    repo: 'openDucker-releases',
    name: 'openDucker',
    summary: 'Host-synced, MIDI, and audio-triggered rhythmic volume ducking with 16 editable curves, optional low-band ducking, lookahead, and an effects rack.',
  },
  {
    repo: 'openGlitchFX-releases',
    name: 'openGlitchFX',
    summary: 'Beat-synced 32-step glitch sequencer for buffer stutters, reverse slices, tape stops, and pitch shifts.',
  },
  {
    repo: 'openSausage-releases',
    name: 'openSausage',
    summary: 'Saturation, reverb, rising pitch, and stereo width in series with selectable algorithm sets.',
  },
  {
    repo: 'openWallLimiter-releases',
    name: 'openWallLimiter',
    summary: 'Mastering limiter with five character modes, pre-limiter high/low-pass filters, true-peak protection, and BS.1770 LUFS loudness metering.',
  },
  {
    repo: 'openTunerEQ-releases',
    name: 'openTunerEQ',
    summary: 'Five-band musical equalizer with chromatic note snapping and a live interactive spectrum analyzer.',
  },
  {
    repo: 'openBassSpace-releases',
    name: 'openBassSpace',
    summary: 'Dual-band crossover stereo shaper with separate width control for sub-bass mono tightening and upper-band stereo expansion.',
  },
  {
    repo: 'openFruit-releases',
    name: 'openFruit',
    summary: '16-track sample sequencer and Song arranger with pitch detection, per-track key tuning, MIDI root note tracking, root-tone sample browser filtering, and four pattern pages.',
  },
  {
    repo: 'OpenAM-01-releases',
    name: 'OpenAM-01',
    summary: '24-voice SH-01A virtual-analog polysynth pre-loaded with my 64-patch SH-01A bank, Analog Unison Models, dot-matrix LCD, arpeggio, 100-step sequencer, and .PRM patch loading.',
  },
  {
    repo: 'OpenAM-08-releases',
    name: 'OpenAM-08',
    summary: '24-voice dual-part JP-08 virtual-analog polysynth pre-loaded with my JP-08 patch bank (64 patches, 8 presets, 16 patterns), Analog Unison Models, JUNO-106 and CE-1 choruses, and .PRM backup loading.',
  },
  {
    repo: 'OpenAM-SP-releases',
    name: 'OpenAM-SP',
    summary: 'Monophonic and polyphonic Slim Phatty virtual-analog synthesizer pre-loaded with my 100-patch Slim Phatty bank, Analog Unison Models, dot-matrix LCD, arpeggiator, and hardware SysEx dump loading and saving.',
  },
  {
    repo: 'OpenAM-R2-releases',
    name: 'OpenAM-R2',
    summary: "24-voice bi-timbral Prophet '08 and Rev2 virtual-analog polysynth pre-loaded with my 128-patch Prophet '08 bank (with '08 mode), Analog Unison Models, and Prophet '08 / Rev2 SysEx patch loading and saving.",
  },
  {
    repo: 'OpenAM-NL3-releases',
    name: 'OpenAM-NL3',
    summary: 'Clean-room 24-voice Lead 3 virtual-analog, deep-FM, and morphing polysynth pre-loaded with 256 patches (my NL3 and NL2-for-NL3 banks), Analog Unison Models, Dual Unison, Chord Memory, arpeggiator, and OS v1.20 .syx/.mid support.',
  },
  {
    repo: 'OpenAM-ATC1',
    name: 'OpenAM-ATC1',
    summary: 'Clean-room 16-voice ATC-1 analog synthesizer with all 4 switchable filter cartridges (MINI, S.E.M., 303, 2600), Analog Unison and Poly modes, 640 bundled patches (128 in Alan M Bank A plus all 512 factory patches), 49-key deck, and collapsible 77-parameter editor.',
  },
  {
    repo: 'OpenAM-DM12',
    name: 'OpenAM-DM12',
    summary: 'Clean-room 36-voice DeepMind 12 analog-modeled polyphonic synthesizer pre-loaded with 640 bundled preset slots (led by 128 Alan M Bank A startup patches), Analog Unison Models, dual DCOs, 12/24 dB ZDF VCF, 8-slot mod matrix, 32-step control sequencer, arpeggiator, and bit-exact .syx bank loading.',
  },
  {
    repo: 'openVanguard',
    name: 'openVanguard',
    summary: "Clean-room 32-voice, 3-oscillator trancegate synthesizer with 42 waveforms, Fatness/VCS stereo sub-oscillators, 27-mode ZDF resonant filter, integrated 16/32-step stereo audio trancegate, 5-mode arpeggiator, Analog Unison, tempo delay, lush hall reverb, native 'VGRD' .fxb/.fxp bank manager, and 128-patch Alan M Bank A.",
    fallbackShotUrl: '/img/plugins/openVanguard.png',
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
    summary: 'Hardware-level Lead 3 emulator running OS v1.20 firmware on emulated MC68331 and 6x DSP56362 silicon, with Analog Unison, 256 bundled Alan M Lead 3 programs, 26 LED-ring encoders, and Silicon Hardware Inspector. Bring your own Lead 3 OS v1.20 ROM.',
  },
  {
    repo: 'OpenAM-NL1',
    name: 'OpenAM-NL1',
    summary: 'Hardware-level Lead 1 emulator running v2.70 EPROM firmware on an emulated MC68331 and 1x (4-voice) or 3x (12-voice) DSP56002 chain, with Analog Unison, 40 bundled Alan M Bank A startup programs, and 24C16 EEPROM recall. Bring your own Lead 1 EPROM.',
  },
  {
    repo: 'OpenAM-ProphetVS',
    name: 'OpenAM-ProphetVS',
    summary: 'Hardware-level Prophet VS emulator running OS r1.2 firmware on an emulated MC68000 with 4x I-625 digital oscillators, 8x CEM3379 analog voices, Analog Unison, dual BBD chorus, 2D vector joystick, and 100-program Alan M Bank A + 32 custom user waves. Bring your own Prophet VS EPROM.',
  },
  {
    repo: 'OpenAM-PSS480',
    name: 'OpenAM-PSS480',
    summary: 'Hardware-level PSS-480/580 emulator running 65C02 firmware with YM3420 2-op FM, YM3419 PCM drums, Stereo Symphonic chorus, 100 bundled Alan M Bank A FM voices, and 100 rhythms. Bring your own PSS-480/580 ROMs.',
  },
  {
    repo: 'OpenAM-PSS680',
    name: 'OpenAM-PSS680',
    summary: 'Hardware-level PSS-680 emulator with standalone YM3420BF FM playback across 359 bundled voices (led by 100 Alan M Bank A startup voices), Full FM Parameter Editor deck, and stereo chorus; drop in your own PSS-680 ROMs for full 65C02 firmware and 32-wave PCM drum emulation.',
  },
  {
    repo: 'OpenAM-Pulse',
    name: 'OpenAM-Pulse',
    summary: 'Hardware-level Pulse and Pulse+ emulator running dual MC68HC11E1 microcontrollers in lockstep with a 24 dB/oct transistor ladder filter, 3 oscillators, Analog Unison, 40 bundled Alan M Bank A startup programs, and live Pulse/Pulse+ OS switching. Bring your own Pulse EPROM.',
  },
  {
    repo: 'OpenAM-SX240',
    name: 'OpenAM-SX240',
    summary: 'Hardware-level SX-240 emulator with the 1984 front panel, running dual 8031 microcontrollers in lockstep with 8x SSM2044 analog voices, Analog Unison, ST-17 triple-phase BBD ensemble, bundled Alan M Bank A startup patches, and Stock/Tauntek OS switching. Bring your own SX-240 EPROMs.',
  },
  {
    repo: 'OpenAM-TX802',
    name: 'OpenAM-TX802',
    summary: 'Hardware-level TX802 8-part, 16-voice, 6-operator FM emulator running XB224 firmware on an emulated HD63B03Y with YM3609/YM2604 synthesis, 64 bundled Alan M Bank A voices, PCM54HP 16-bit DAC, and live FM scope. Bring your own TX802 XB224 ROM.',
  },
  {
    repo: 'OpenAM-TX81Z',
    name: 'OpenAM-TX81Z',
    summary: 'Hardware-level 1987 TX81Z 8-voice, 8-part, 4-operator, 8-waveform FM emulator with an integrated DT-81Z programmer, DX11-style keybed deck, and YM2414 OPZ core. Plays out of the box via a built-in standalone engine with 32-voice Alan M Bank A, factory, and 128 converted 4-op DX7 voices; drop in your own 64 KB TX81Z v1.6 EPROM for HD63B03XP firmware emulation.',
  },
  {
    repo: 'OpenAM-AN1x',
    name: 'OpenAM-AN1x',
    summary: 'Hardware-level AN1x 10-voice virtual-analog emulator running v1.04 firmware on an emulated H8/3002 CPU with dual YSS236 VOP3 DSPs, YSS233 multi-effects, Analog Unison, ribbon controller, and 128 bundled Alan M Bank A startup voices. Bring your own AN1x v1.04 ROM.',
  },
  {
    repo: 'OpenAM-JX8P',
    name: 'OpenAM-JX8P',
    summary: 'Hardware-level JX-8P 6-voice analog emulator with standalone DCO/IR3R05/BBD stereo chorus playback, Analog Unison, bundled Alan M Bank A and factory patches, virtual M-16C cartridge, and docked PG-800 programmer; supply your own JX-8P v2.1 EPROMs for dual HD6303R / 8031 firmware emulation.',
  },
  {
    repo: 'OpenAM-AlphaJuno2',
    name: 'OpenAM-AlphaJuno2',
    summary: 'Hardware-level 1985 Alpha Juno-2 (JU-2) 6-voice hybrid polyphonic emulator with an integrated PG-300 programmer, MB87123 DCO, IR3R05 filters, Analog Unison, dual MN3009 BBD stereo chorus, and virtual M-64C cartridge. Plays 1,284 bundled tones out of the box (led by the 64-tone Alan M Bank A startup bank); drop in your own 16 KB Alpha Juno-2 EPROM for cycle-timed Intel 8032 firmware emulation.',
  },
  {
    repo: 'OpenAM-SQ80',
    name: 'OpenAM-SQ80',
    summary: 'Hardware-level 1987 SQ-80 8-voice, 8-track Cross-Wave hybrid synthesizer emulator with MC68B09E CPU, ES5503 DOC, 8x CEM3379 analog voices, Analog Unison, and collapsible voice programmer deck. Includes a 75-wave synthesized fallback engine and bundled 40-patch Alan M Bank A + factory v1.80 banks out of the box; supply your own SQ-80 OS and wave ROMs for authentic hardware ROM emulation.',
  },
  {
    repo: 'OpenAM-K3',
    name: 'OpenAM-K3',
    summary: 'Hardware-level 1986 K3 / K3m 6-voice hybrid digital wave, 128-harmonic user additive, SSM2044 4-pole analog VCF, and MN3009 stereo BBD chorus synthesizer emulator with Analog Unison, 39-knob studio programmer, interactive 128-harmonic drawbar deck, and SysEx .syx bank manager. Plays 100 bundled Alan M Bank A & B patches out of the box via a standalone zero-ROM engine; supply your own K3 / K3m ROMs for cycle-accurate 8031 firmware emulation.',
    fallbackShotUrl: '/img/plugins/OpenAM-K3.png',
  },
  {
    repo: 'OpenAM-CZ1',
    name: 'OpenAM-CZ1',
    summary: 'Hardware-level 1986 CZ-1 16-oscillator velocity and aftertouch Phase Distortion flagship synthesizer emulator with dual uPD7810 MCUs, dual uPD933 PD ASICs, RC-10/RC-30 cartridge bus, Analog Unison, 3-phase stereo BBD chorus, live d(phi) scope, multi-node 8-stage envelope studio, and SysEx .syx bank manager. Plays bundled 64-patch Alan M Bank A and Studio Classics banks out of the box via a standalone 16-oscillator PD engine; supply your own CZ-1 ROMs for firmware emulation.',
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
    summary: 'Hardware-level Virus Classic Keyboard emulator executing unmodified OS 4.90 Build 061 firmware on emulated SAB 80C535-N and DSP56362 silicon, pre-loaded out of the box with Alan M Bank A plus all 1,024 factory Single and 128 Multi presets, 24 voices, Analog Unison, 16-part multitimbral engine, Reverb, 17 pattern delays, 6-stage phaser, and 32-band vocoder.',
  },
  {
    repo: 'OpenAM-VirusA',
    name: 'OpenAM-VirusA',
    summary: 'Hardware-level Virus A Keyboard emulator executing unmodified OS 2.80 (v280g) firmware on emulated SAB 80C535-N and DSP56303 silicon, pre-loaded out of the box with two Alan M banks in RAM A/B plus the 256 factory Single and 128 Multi presets and the built-in Demo Song, 12 voices, Analog Unison, 16-part multitimbral engine, LFO 3, Arpeggiator, Analog Boost, and Delay Color.',
  },
  {
    repo: 'winamp-classic-equalizer-vst-releases',
    name: 'Winamp Classic Equalizer',
    summary: "Ten-band graphic equalizer modeled on Winamp's classic 275x116 EQ window with 4Front EQ10 and Constant-Q engines, Windowshade mode, skin loading, and .eqf presets. Private use only.",
  },
  {
    repo: 'winamp-classic-visualizer-vst-releases',
    name: 'Winamp Classic Visualizer',
    summary: 'Classic 76x16 Winamp spectrum analyzer and oscilloscope VST3 with zero-latency audio passthrough, peak falloff controls, refresh rate options, and viscolor.txt skin palettes. Private use only.',
  },
].map((plugin) => ({
  ...plugin,
  repoUrl: repoUrl(plugin.repo),
  releasesUrl: releasesUrl(plugin.repo),
  latestReleaseApiUrl: latestReleaseApiUrl(plugin.repo),
  shotUrl: plugin.shotUrl ?? shotUrl(plugin.repo),
}));
