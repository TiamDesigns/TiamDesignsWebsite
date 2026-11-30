const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

describe('Deploy build', () => {
  let outDir;

  beforeAll(() => {
    outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'site-build-'));
    execFileSync('node', [path.join(__dirname, '..', 'scripts', 'build.js'), outDir]);
  });

  afterAll(() => {
    fs.rmSync(outDir, { recursive: true, force: true });
  });

  it('publishes every page and the deploy config files', () => {
    ['index.html', 'sample-subway.html', 'Titan65.html', 'thesis-project.html', 'dachshund60f.html', '404.html', '_headers', 'robots.txt', 'sitemap.xml', 'llms.txt', 'manifest.webmanifest', '.well-known/ard.json']
      .forEach(file => expect(fs.existsSync(path.join(outDir, file))).toBe(true));
  });

  it('publishes valid llms.txt and ARD manifest files', () => {
    const llms = fs.readFileSync(path.join(outDir, 'llms.txt'), 'utf8');
    expect(llms.startsWith('# ')).toBe(true);

    const ard = JSON.parse(fs.readFileSync(path.join(outDir, '.well-known', 'ard.json'), 'utf8'));
    expect(ard.specVersion).toBeDefined();
    expect(ard.host && ard.host.identifier).toBe('tiamdesigns.com');
    expect(Array.isArray(ard.entries)).toBe(true);
    expect(ard.entries.length).toBeGreaterThan(0);
    ard.entries.forEach((entry) => {
      expect(entry.identifier).toMatch(/^urn:air:tiamdesigns\.com:/);
      expect(Boolean(entry.url) !== Boolean(entry.data)).toBe(true);
    });
  });

  it('keeps project files downloadable, including CAD, spreadsheets, and 3D models', () => {
    ['SampleSubwayCAD.step', 'GNG1103 - Project.xlsx', 'Final Design.pdf', 'SampleSubwayExtremeCompress.glb', 'SampleSubway.glb']
      .forEach(file => expect(fs.existsSync(path.join(outDir, 'assets', 'SampleSubway', file))).toBe(true));
    expect(fs.existsSync(path.join(outDir, 'assets', 'Dachshund60F', 'Dachshund60F-Draco.glb'))).toBe(true);
  });

  it('prunes unreferenced assets from the deploy output', () => {
    function countFiles(dir) {
      let total = 0;
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.isDirectory()) total += countFiles(path.join(dir, entry.name));
        else total += 1;
      }
      return total;
    }
    expect(countFiles(outDir)).toBeLessThan(220);
  });

  it('leaves tooling and tests out of the deploy', () => {
    ['package.json', 'package-lock.json', 'tests', 'node_modules', 'src', 'wrangler.toml', 'assets/__tests__']
      .forEach(file => expect(fs.existsSync(path.join(outDir, file))).toBe(false));
  });
});
