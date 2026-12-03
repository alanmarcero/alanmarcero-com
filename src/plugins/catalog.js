const MANAGER_RELEASE = 'https://github.com/alanmarcero/alan-m-OpenVSTManager-releases/releases/latest';

const repoUrl = (repo) => `https://github.com/alanmarcero/${repo}`;
const releasesUrl = (repo) => `https://github.com/alanmarcero/${repo}/releases/latest`;
const latestReleaseApiUrl = (repo) =>
  `https://api.github.com/repos/alanmarcero/${repo}/releases/latest`;
const shotUrl = (repo) =>
  `https://raw.githubusercontent.com/alanmarcero/${repo}/main/docs/screenshots/preview.png`;

// Facts are taken from each repo's README. openKicker's repository is openEDMKick.
export const MANAGER = {
  name: 'OpenVST Manager',
  summary: 'Installs, updates, and manages the plugins.',
  downloadUrl: MANAGER_RELEASE,
};

export const BETA_NOTE = 'All plugins are in beta. The macOS and Linux builds are not up to date, so Windows is the platform to use for now. A plugin can change dramatically from one release to the next, but the goal is for each one to keep getting better.';

export const PLUGINS = [
  {
    repo: 'openEDMKick-releases',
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
    repo: 'OpenAM01-releases',
    name: 'OpenAM-01',
    summary: 'SH-01A-inspired polysynth pre-loaded with my 64-patch SH-01A bank, with 24 voices, dot-matrix LCD, arpeggio, 100-step sequencer, and .PRM patch loading.',
  },
  {
    repo: 'OpenAM08-releases',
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
].map((plugin) => ({
  ...plugin,
  repoUrl: repoUrl(plugin.repo),
  releasesUrl: releasesUrl(plugin.repo),
  latestReleaseApiUrl: latestReleaseApiUrl(plugin.repo),
  shotUrl: shotUrl(plugin.repo),
}));
