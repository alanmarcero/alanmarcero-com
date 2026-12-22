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

export const BETA_NOTE = 'All plugins are in beta. The macOS and Linux builds are not up to date, so Windows is the platform to use for now. A plugin can change dramatically from one release to the next, but the goal is for each one to keep getting better.';

export const PLUGINS = [
  {
    repo: 'openKicker-releases',
    name: 'openKicker',
    summary: 'Pitched trance kicks and layered drum hits. MIDI notes set the kick pitch.',
  },
  {
    repo: 'openClapper-releases',
    name: 'openClapper',
    summary: 'A pitched clap synthesizer with a tuned body, a flam of up to five hands, and a noise tail.',
  },
  {
    repo: 'openHatter-releases',
    name: 'openHatter',
    summary: 'A hi-hat synthesizer for trance and club drums.',
  },
  {
    repo: 'openSmacker-releases',
    name: 'openSmacker',
    shotUrl: '/img/plugins/openSmacker.png',
    summary: 'Pitched trance percussion for snares, bells, toms, and rim smacks.',
  },
  {
    repo: 'openEDMDelay-releases',
    name: 'openEDMDelay',
    summary: 'Beat-synced echoes built from eight taps.',
  },
  {
    repo: 'openEDMFilter-releases',
    name: 'openEDMFilter',
    summary: 'A dual filter for transitions and resonant builds.',
  },
  {
    repo: 'openDucker-releases',
    name: 'openDucker',
    summary: 'Automatic volume ducking and sidechain effects for a bass, pad, lead, or bus.',
  },
  {
    repo: 'openGlitchFX-releases',
    name: 'openGlitchFX',
    summary: 'Beat-synced glitches placed on a 32-step sequencer.',
  },
  {
    repo: 'openSausage-releases',
    name: 'openSausage',
    summary: 'Saturation, reverb, a rising pitch, and stereo width, in that order.',
  },
  {
    repo: 'openWallLimiter-releases',
    name: 'openWallLimiter',
    summary: 'A mastering limiter for peaks and loudness at the end of a mix.',
  },
  {
    repo: 'openTunerEQ-releases',
    name: 'openTunerEQ',
    summary: 'A five-band equalizer with note snapping and a live spectrum.',
  },
  {
    repo: 'openBassSpace-releases',
    name: 'openBassSpace',
    summary: 'Separate stereo width for the bass and for the band above a crossover.',
  },
  {
    repo: 'openFruit-releases',
    name: 'openFruit',
    summary: 'A step sequencer and sample player that arranges four pages into a song.',
  },
  {
    repo: 'OpenAM-01-releases',
    name: 'OpenAM-01',
    summary: 'SH-01A-inspired polysynth pre-loaded with my 64-patch SH-01A bank, with 24 voices, dot-matrix LCD, arpeggio, 100-step sequencer, and .PRM patch loading.',
  },
  {
    repo: 'OpenAM-08-releases',
    name: 'OpenAM-08',
    summary: 'JP-08-inspired dual-part polysynth pre-loaded with my JP-08 patch bank (64 patches, 8 patch presets, 16 patterns), with 24 voices, JUNO-106 and CE-1 choruses, and .PRM backup loading.',
  },
  {
    repo: 'OpenAM-SP-releases',
    name: 'OpenAM-SP',
    summary: 'Slim Phatty-inspired monosynth pre-loaded with my 100-patch Slim Phatty bank, with optional poly mode, dot-matrix LCD, arpeggiator, and hardware SysEx dump loading and saving.',
  },
  {
    repo: 'OpenAM-R2-releases',
    name: 'OpenAM-R2',
    summary: "Prophet Rev2-inspired bi-timbral polysynth pre-loaded with my 128-patch Prophet '08 bank (with '08 mode), 24 voices, and Prophet '08 and Rev2 SysEx patch loading and saving.",
  },
  {
    repo: 'OpenAM-NL3-releases',
    name: 'OpenAM-NL3',
    shotUrl: '/img/plugins/OpenAM-NL3.png',
    summary: 'Nord Lead 3-inspired clean-room VA, FM, and morphing polysynth pre-loaded with 256 patches (my NL3 and NL2-for-NL3 banks), Dual Unison, Chord Memory, arpeggiator, and bit-exact OS v1.20 .syx/.mid loading and saving.',
  },
  {
    repo: 'OpenAM-NL3-HW',
    name: 'OpenAM-NL3-HW',
    summary: 'Hardware-level Clavia Nord Lead 3 emulator running OS v1.20 firmware on emulated MC68331 and 6x DSP56362 silicon, with 26 LED-ring encoders, .syx import, and Silicon Hardware Inspector. Bring your own Nord Lead 3 OS v1.20 ROM.',
  },
  {
    repo: 'OpenAM-NL1',
    name: 'OpenAM-NL1',
    summary: 'Hardware-level Clavia Nord Lead 1 emulator running v2.70 EPROM firmware on an emulated MC68331 and 1x (4-voice) or 3x (12-voice) DSP56002 chain, with .syx import and 24C16 EEPROM recall. Bring your own Nord Lead 1 EPROM.',
  },
  {
    repo: 'OpenAM-ProphetVS',
    name: 'OpenAM-ProphetVS',
    summary: 'Hardware-level Sequential Circuits Prophet VS emulator running OS r1.2 firmware on an emulated MC68000 with 4x I-625 digital oscillators, 8x CEM3379 analog voices, dual BBD chorus, and 2D vector joystick. Bring your own Prophet VS EPROM.',
  },
  {
    repo: 'OpenAM-PSS480',
    name: 'OpenAM-PSS480',
    summary: 'Hardware-level Yamaha PortaSound PSS-480/580 emulator running 65C02 firmware and YM3420 2-op FM plus YM3419 PCM drums, Stereo Symphonic chorus, 100 voices, and 100 rhythms. Bring your own PSS-480/580 ROMs.',
  },
  {
    repo: 'OpenAM-PSS680',
    name: 'OpenAM-PSS680',
    summary: 'Hardware-level Yamaha PortaSound PSS-680 emulator running 65C02 firmware on emulated YM3420 FM, YM3419 32-wave PCM drums, Deep FM SysEx Matrix, and stereo chorus. Bring your own PSS-680 ROMs.',
  },
  {
    repo: 'OpenAM-Pulse',
    name: 'OpenAM-Pulse',
    summary: 'Hardware-level Waldorf Pulse and Pulse+ emulator running dual MC68HC11E1 microcontrollers in lockstep with a 24 dB/oct transistor ladder filter, 3 oscillators, and live Pulse/Pulse+ OS switching. Bring your own Pulse EPROM.',
  },
  {
    repo: 'OpenAM-SX240',
    name: 'OpenAM-SX240',
    summary: 'Hardware-level Kawai SX-240 emulator with the 1984 front panel, running dual 8031 microcontrollers in lockstep with 8x SSM2044 analog voices, ST-17 triple-phase BBD ensemble, and Stock/Tauntek OS switching. Bring your own SX-240 EPROMs.',
  },
  {
    repo: 'OpenAM-TX802',
    name: 'OpenAM-TX802',
    summary: 'Hardware-level Yamaha TX802 8-part, 16-voice, 6-operator FM emulator running XB224 firmware on an emulated HD63B03Y with YM3609/YM2604 synthesis, PCM54HP 16-bit DAC, and live FM scope. Bring your own TX802 XB224 ROM.',
  },
  {
    repo: 'OpenAM-TX81Z',
    name: 'OpenAM-TX81Z',
    summary: 'Hardware-level 1987 Yamaha TX81Z 8-voice, 8-part, 4-operator, 8-waveform FM emulator with an integrated DTronics DT-81Z programmer, DX11-inspired keybed deck, and YM2414 OPZ core. Plays out of the box via a built-in standalone engine with bundled factory and 128 converted 4-op DX7 banks; drop in your own 64 KB TX81Z v1.6 EPROM for genuine HD63B03XP firmware emulation.',
  },
  {
    repo: 'OpenAM-AN1x',
    name: 'OpenAM-AN1x',
    summary: 'Hardware-level Yamaha AN1x 10-voice virtual-analog emulator running v1.04 firmware on an emulated H8/3002 CPU with dual YSS236 VOP3 DSPs, YSS233 multi-effects, and ribbon controller. Bring your own AN1x v1.04 ROM.',
  },
  {
    repo: 'OpenAM-JX8P',
    name: 'OpenAM-JX8P',
    summary: 'Hardware-level Roland JX-8P 6-voice analog emulator running dual HD6303R and 8031 v2.1 firmware ROMs in lockstep with IR3R05 filters, BBD stereo chorus, virtual M-16C cartridge, and docked PG-800 programmer. Bring your own JX-8P v2.1 EPROMs.',
  },
  {
    repo: 'OpenAM-AlphaJuno2',
    name: 'OpenAM-AlphaJuno2',
    summary: 'Hardware-level 1985 Roland Alpha Juno-2 (JU-2) 6-voice hybrid polyphonic emulator with an integrated PG-300 programmer, MB87123 DCO, IR3R05 filters, dual MN3009 BBD stereo chorus, and virtual M-64C cartridge. Plays out of the box via a built-in standalone engine with 1,220 bundled factory and vintage tones; drop in your own 16 KB Alpha Juno-2 EPROM for cycle-timed Intel 8032 firmware emulation.',
  },
  {
    repo: 'OpenAM-QS61',
    name: 'OpenAM-QS61',
    summary: 'Hardware-level Alesis QS6.1 64-voice emulator running Hitachi H8/510 firmware with SG/FX/Keyscan ASICs, custom HD44780 LCD, Silicon Hardware Inspector, and optional 16 MB Sound ROM support. Bring your own QS6.1 EPROM.',
  },
  {
    repo: 'OpenAM-VirusClassic',
    name: 'OpenAM-VirusClassic',
    summary: 'Hardware-level Access Virus Classic Keyboard emulator executing unmodified OS 4.90 Build 061 firmware on emulated SAB 80C535-N and DSP56362 silicon, pre-loaded out of the box with all 1,024 factory Single and 128 Multi presets, 24 voices, 16-part multitimbral engine, Reverb, 17 pattern delays, 6-stage phaser, and 32-band vocoder.',
  },
  {
    repo: 'OpenAM-VirusA',
    name: 'OpenAM-VirusA',
    summary: 'Hardware-level Access Virus A Keyboard emulator executing unmodified OS 2.80 (v280g) firmware on emulated SAB 80C535-N and DSP56303 silicon, pre-loaded out of the box with all 512 Single (256 ROM presets plus 256 writable RAM slots initialized from ROM) and 128 Multi presets plus the built-in Demo Song, 12 voices, 16-part multitimbral engine, LFO 3, Arpeggiator, Analog Boost, and Delay Color.',
  },
  {
    repo: 'OpenAM-DM12',
    name: 'OpenAM-DM12',
    summary: 'Clean-room 36-voice DeepMind 12-inspired analog polyphonic synthesizer with dual DCOs, 12/24 dB ZDF VCF, variable-curve ADSRs, 8-slot mod matrix, 32-step control sequencer, arpeggiator, 128 factory patches, and bit-exact .syx bank loading.',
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
