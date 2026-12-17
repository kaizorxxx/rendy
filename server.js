const express = require('express');
const multer = require('multer');
const AdmZip = require('adm-zip');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const UPLOADS_DIR = path.join(__dirname, 'uploads');
const WORKSPACES_DIR = path.join(__dirname, 'workspaces');

[UPLOADS_DIR, WORKSPACES_DIR].forEach((dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

// Konfigurasi Multer untuk upload file .zip
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e4);
    cb(null, `${unique}-${file.originalname}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 200 * 1024 * 1024 }, // Maks 200MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/zip' || file.originalname.toLowerCase().endsWith('.zip')) {
      cb(null, true);
    } else {
      cb(new Error('Hanya file .zip yang diperbolehkan!'));
    }
  }
});

// Menyimpan state proses render aktif
const activeProcesses = new Map();

// Helper: Membaca struktur file secara rekursif untuk File Explorer
function buildFileTree(dir, baseDir = dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const items = [];

  for (const entry of entries) {
    if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === '.DS_Store') {
      continue;
    }
    const fullPath = path.join(dir, entry.name);
    const relPath = path.relative(baseDir, fullPath).replace(/\\/g, '/');
    if (entry.isDirectory()) {
      items.push({
        name: entry.name,
        path: relPath,
        type: 'directory',
        children: buildFileTree(fullPath, baseDir)
      });
    } else {
      items.push({
        name: entry.name,
        path: relPath,
        type: 'file',
        size: fs.statSync(fullPath).size
      });
    }
  }

  // Urutkan folder di atas, lalu file secara alfabetis
  return items.sort((a, b) => {
    if (a.type !== b.type) return a.type === 'directory' ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
}

// Helper: Mencari root project sebenarnya di dalam zip (jika terbungkus 1 folder utama)
function findProjectRoot(extractDir) {
  const entries = fs.readdirSync(extractDir).filter((e) => e !== '__MACOSX' && e !== '.DS_Store');
  if (entries.length === 1) {
    const singlePath = path.join(extractDir, entries[0]);
    if (fs.statSync(singlePath).isDirectory()) {
      return singlePath;
    }
  }
  return extractDir;
}

// API: Upload & Ekstrak Project ZIP
app.post('/api/upload', upload.single('projectZip'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Tidak ada file ZIP yang diunggah.' });
    }

    const projectId = 'proj-' + Date.now();
    const extractPath = path.join(WORKSPACES_DIR, projectId);
    fs.mkdirSync(extractPath, { recursive: true });

    const zip = new AdmZip(req.file.path);
    zip.extractAllTo(extractPath, true);

    // Hapus file zip sementara setelah diekstrak
    fs.unlinkSync(req.file.path);

    const projectRoot = findProjectRoot(extractPath);
    const projectName = path.basename(req.file.originalname, '.zip');
    const tree = buildFileTree(projectRoot);

    // Deteksi script dari package.json jika ada
    let scripts = {};
    let defaultCommand = 'npm run render';
    const pkgPath = path.join(projectRoot, 'package.json');
    if (fs.existsSync(pkgPath)) {
      try {
        const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
        scripts = pkg.scripts || {};
        if (scripts.render) {
          defaultCommand = 'npm run render';
        } else if (scripts.build) {
          defaultCommand = 'npm run build';
        } else if (scripts.start) {
          defaultCommand = 'npm start';
        }
      } catch (e) {
        // abaikan jika package.json rusak
      }
    }

    res.json({
      projectId,
      projectName,
      rootPath: projectRoot,
      tree,
      scripts,
      defaultCommand
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Gagal mengekstrak ZIP: ' + err.message });
  }
});

// API: Refresh struktur file project
app.get('/api/project/:projectId/files', (req, res) => {
  const { projectId } = req.params;
  const extractPath = path.join(WORKSPACES_DIR, projectId);
  if (!fs.existsSync(extractPath)) {
    return res.status(404).json({ error: 'Project tidak ditemukan.' });
  }
  const projectRoot = findProjectRoot(extractPath);
  const tree = buildFileTree(projectRoot);
  res.json({ tree });
});

// API: Baca isi file untuk preview di area editor
app.get('/api/project/:projectId/file-content', (req, res) => {
  const { projectId } = req.params;
  const relPath = req.query.path;
  if (!relPath) return res.status(400).json({ error: 'Parameter path wajib diisi.' });

  const extractPath = path.join(WORKSPACES_DIR, projectId);
  if (!fs.existsSync(extractPath)) return res.status(404).json({ error: 'Project tidak ditemukan.' });

  const projectRoot = findProjectRoot(extractPath);
  const safePath = path.normalize(path.join(projectRoot, relPath));

  if (!safePath.startsWith(projectRoot) || !fs.existsSync(safePath)) {
    return res.status(404).json({ error: 'File tidak ditemukan.' });
  }

  const stat = fs.statSync(safePath);
  if (stat.isDirectory()) return res.status(400).json({ error: 'Path adalah folder.' });

  const ext = path.extname(safePath).toLowerCase();
  const binaryExts = ['.mp4', '.webm', '.mov', '.png', '.jpg', '.jpeg', '.gif', '.zip', '.woff', '.woff2', '.ttf'];
  if (binaryExts.includes(ext)) {
    return res.json({
      isBinary: true,
      ext,
      url: `/api/project/${projectId}/raw?path=${encodeURIComponent(relPath)}`,
      size: stat.size
    });
  }

  if (stat.size > 2 * 1024 * 1024) {
    return res.json({
      isBinary: false,
      content: '// File terlalu besar untuk ditampilkan di preview (>2MB).',
      size: stat.size
    });
  }

  const content = fs.readFileSync(safePath, 'utf-8');
  res.json({ isBinary: false, content, size: stat.size });
});

// API: Stream file raw (video/gambar) atau download output
app.get('/api/project/:projectId/raw', (req, res) => {
  const { projectId } = req.params;
  const relPath = req.query.path;
  const extractPath = path.join(WORKSPACES_DIR, projectId);
  if (!fs.existsSync(extractPath) || !relPath) return res.status(404).end();

  const projectRoot = findProjectRoot(extractPath);
  const safePath = path.normalize(path.join(projectRoot, relPath));
  if (!safePath.startsWith(projectRoot) || !fs.existsSync(safePath)) return res.status(404).end();

  res.sendFile(safePath);
});

// API: Jalankan Render di Server (Server-Sent Events / SSE untuk live terminal output)
app.get('/api/project/:projectId/render', (req, res) => {
  const { projectId } = req.params;
  const cmd = req.query.cmd || 'npm run render';
  const autoInstall = req.query.install === 'true';

  const extractPath = path.join(WORKSPACES_DIR, projectId);
  if (!fs.existsSync(extractPath)) {
    return res.status(404).json({ error: 'Project tidak ditemukan.' });
  }
  const projectRoot = findProjectRoot(extractPath);

  // Set header SSE untuk streaming log real-time
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const sendEvent = (type, data) => {
    res.write(`data: ${JSON.stringify({ type, data, timestamp: new Date().toLocaleTimeString('id-ID') })}\n\n`);
  };

  // Susun command yang akan dieksekusi di server
  let fullCommand = cmd;
  if (autoInstall && !fs.existsSync(path.join(projectRoot, 'node_modules'))) {
    fullCommand = `npm install && ${cmd}`;
  }

  sendEvent('info', `[server] Menjalankan perintah di server: ${fullCommand}`);
  sendEvent('info', `[server] Direktori kerja: ${projectRoot}`);

  const shell = process.platform === 'win32' ? 'cmd.exe' : '/bin/sh';
  const shellArgs = process.platform === 'win32' ? ['/c', fullCommand] : ['-c', fullCommand];

  const child = spawn(shell, shellArgs, {
    cwd: projectRoot,
    env: { ...process.env, FORCE_COLOR: '0' }
  });

  activeProcesses.set(projectId, child);

  child.stdout.on('data', (chunk) => {
    sendEvent('stdout', chunk.toString());
  });

  child.stderr.on('data', (chunk) => {
    sendEvent('stderr', chunk.toString());
  });

  child.on('error', (err) => {
    sendEvent('error', `Gagal menjalankan proses: ${err.message}`);
  });

  child.on('close', (code) => {
    activeProcesses.delete(projectId);
    sendEvent('exit', { code });
    res.end();
  });

  req.on('close', () => {
    if (activeProcesses.has(projectId)) {
      activeProcesses.get(projectId).kill('SIGTERM');
      activeProcesses.delete(projectId);
    }
  });
});

// API: Hentikan proses render yang sedang berjalan
app.post('/api/project/:projectId/stop', (req, res) => {
  const { projectId } = req.params;
  if (activeProcesses.has(projectId)) {
    activeProcesses.get(projectId).kill('SIGTERM');
    activeProcesses.delete(projectId);
    return res.json({ stopped: true });
  }
  res.json({ stopped: false });
});

app.listen(PORT, () => {
  console.log(`\n🚀 Cloud Render Studio berjalan di http://localhost:${PORT}`);
  console.log(`   Semua proses render dieksekusi di server ini.\n`);
});
