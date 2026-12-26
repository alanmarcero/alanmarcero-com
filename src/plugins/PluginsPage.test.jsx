/**
 * @jest-environment jsdom
 */
import { render, screen, fireEvent } from '@testing-library/react';
import PluginsPage from './PluginsPage';
import { BETA_NOTE, MANAGER, PLUGINS } from './catalog';

describe('PluginsPage', () => {
  it('leads with OpenVST Manager and the beta note', () => {
    render(<PluginsPage />);

    expect(screen.getByRole('heading', { level: 1, name: 'Plugins' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: MANAGER.name })).toBeInTheDocument();
    expect(screen.getByText(MANAGER.summary)).toBeInTheDocument();

    const download = screen.getByRole('link', { name: 'Download OpenVST Manager' });
    expect(download).toHaveAttribute('href', MANAGER.downloadUrl);
    expect(screen.getByText(BETA_NOTE)).toBeInTheDocument();
  });

  it('lists every plugin with its summary, repo, and screenshot', () => {
    render(<PluginsPage />);

    expect(screen.queryByText('Why does this exist?')).not.toBeInTheDocument();

    expect(PLUGINS).toHaveLength(42);

    PLUGINS.forEach((plugin) => {
      expect(screen.getByRole('heading', { name: plugin.name })).toBeInTheDocument();
      expect(screen.getByText(plugin.summary)).toBeInTheDocument();
    });

    PLUGINS.forEach((plugin) => {
      const repo = screen.getByRole('link', { name: `${plugin.name} on GitHub` });
      expect(repo).toHaveAttribute('href', plugin.repoUrl);
      expect(repo).toHaveAttribute('target', '_blank');
      expect(repo).toHaveAttribute('rel', 'noopener noreferrer');

      const release = screen.getByRole('link', { name: `${plugin.name} release notes` });
      expect(release).toHaveAttribute('href', plugin.releasesUrl);
      expect(release).toHaveAttribute('target', '_blank');
      expect(release).toHaveAttribute('rel', 'noopener noreferrer');
    });

    const kicker = screen.getByRole('img', { name: 'openKicker editor' });
    expect(kicker).toHaveAttribute(
      'src',
      'https://raw.githubusercontent.com/alanmarcero/openKicker-releases/main/docs/screenshots/preview.png',
    );
    expect(screen.getByRole('img', { name: 'openSmacker editor' })).toHaveAttribute(
      'src',
      'https://raw.githubusercontent.com/alanmarcero/openSmacker-releases/main/docs/screenshots/preview.png',
    );
    expect(screen.getByRole('img', { name: 'OpenAM-NL3 editor' })).toHaveAttribute(
      'src',
      'https://raw.githubusercontent.com/alanmarcero/OpenAM-NL3-releases/main/docs/screenshots/preview.png',
    );
    expect(screen.getByRole('img', { name: 'OpenAM-ATC1 editor' })).toHaveAttribute(
      'src',
      'https://raw.githubusercontent.com/alanmarcero/OpenAM-ATC1/main/docs/screenshots/preview.png',
    );
    expect(screen.getByRole('img', { name: 'OpenAM-SQ80 editor' })).toHaveAttribute(
      'src',
      'https://raw.githubusercontent.com/alanmarcero/OpenAM-SQ80/main/docs/screenshots/preview.png',
    );
    expect(screen.getByRole('img', { name: 'OpenAM-NL3-HW editor' })).toHaveAttribute(
      'src',
      'https://raw.githubusercontent.com/alanmarcero/OpenAM-NL3-HW/main/docs/screenshots/preview.png',
    );
    expect(screen.getByRole('img', { name: 'OpenAM-DM12 editor' })).toHaveAttribute(
      'src',
      'https://raw.githubusercontent.com/alanmarcero/OpenAM-DM12/main/docs/screenshots/preview.png',
    );
    expect(screen.getByRole('img', { name: 'OpenAM-VirusClassic editor' })).toHaveAttribute(
      'src',
      'https://raw.githubusercontent.com/alanmarcero/OpenAM-VirusClassic/main/docs/screenshots/preview.png',
    );
    expect(screen.getByRole('img', { name: 'OpenAM-VirusA editor' })).toHaveAttribute(
      'src',
      'https://raw.githubusercontent.com/alanmarcero/OpenAM-VirusA/main/docs/screenshots/preview.png',
    );
    const vanguard = screen.getByRole('img', { name: 'openVanguard editor' });
    expect(vanguard).toHaveAttribute(
      'src',
      'https://raw.githubusercontent.com/alanmarcero/openVanguard/main/docs/screenshots/preview.png',
    );
    expect(screen.getByRole('img', { name: 'openZeta editor' })).toHaveAttribute(
      'src',
      'https://raw.githubusercontent.com/alanmarcero/openZeta/main/docs/screenshots/preview.png',
    );
    expect(screen.getByRole('img', { name: 'OpenAM-K3 editor' })).toHaveAttribute(
      'src',
      'https://raw.githubusercontent.com/alanmarcero/OpenAM-K3/main/docs/screenshots/preview.png',
    );
    expect(screen.getByRole('img', { name: 'OpenAM-CZ1 editor' })).toHaveAttribute(
      'src',
      'https://raw.githubusercontent.com/alanmarcero/OpenAM-CZ1/main/docs/screenshots/preview.png',
    );

    fireEvent.error(vanguard);
    expect(screen.getByRole('img', { name: 'openVanguard editor' })).toHaveAttribute(
      'src',
      '/img/plugins/openVanguard.png',
    );
    fireEvent.error(screen.getByRole('img', { name: 'openVanguard editor' }));
    expect(screen.getAllByText('Screenshot unavailable')).toHaveLength(1);

    fireEvent.error(kicker);
    expect(screen.getAllByText('Screenshot unavailable')).toHaveLength(2);
  });

  it('shows latest release version and notes from GitHub when available', async () => {
    window.sessionStorage?.clear();
    const originalFetch = global.fetch;
    global.fetch = jest.fn((url) => {
      if (String(url).includes('/openKicker-releases/releases/latest')) {
        return Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({
              tag_name: 'v3.10.0',
              html_url: 'https://github.com/alanmarcero/openKicker-releases/releases/tag/v3.10.0',
              body: '- Zero-delay feedback SVF filters\n\n![shot](https://example.com/shot.png)',
            }),
        });
      }
      return Promise.resolve({ ok: false });
    });

    try {
      render(<PluginsPage />);
      expect(await screen.findByText('v3.10.0')).toBeInTheDocument();
      expect(screen.getByText('- Zero-delay feedback SVF filters')).toBeInTheDocument();
      expect(screen.queryByText(/example\.com\/shot\.png/)).not.toBeInTheDocument();
    } finally {
      global.fetch = originalFetch;
    }
  });

  it('falls back to plugin.releasesUrl when cached release url has an unsafe scheme', () => {
    const kicker = PLUGINS[0];
    window.sessionStorage?.setItem(
      `plugin-release:${kicker.repo}`,
      JSON.stringify({
        fetchedAt: Date.now(),
        data: { tag: 'v9.9.9', url: 'javascript:alert(1)', notes: '' },
      }),
    );

    render(<PluginsPage />);
    const release = screen.getByRole('link', { name: `${kicker.name} release notes` });
    expect(release).toHaveAttribute('href', kicker.releasesUrl);
    window.sessionStorage?.clear();
  });
});
