let currentProjectId = null;
let eventSource = null;

const zipFileInput = document.getElementById('zipFileInput');
const uploadBtn = document.getElementById('uploadBtn');
const renderBtn = document.getElementById('renderBtn');
const stopBtn = document.getElementById('stopBtn');
const renderCommandInput = document.getElementById('renderCommandInput');
const autoInstallCheck = document.getElementById('autoInstallCheck');
const projectTitle = document.getElementById('projectTitle');
const sidebarFolderName = document.getElementById('sidebarFolderName');
const refreshTreeBtn = document.getElementById('refreshTreeBtn');
const fileTree = document.getElementById('fileTree');
const terminalBody = document.getElementById('terminalBody');
const terminalTitle = document.getElementById('terminalTitle');
const clearTermBtn = document.getElementById('clearTermBtn');
const statusText = document.getElementById('statusText');
const serverStatusDot = document.getElementById('serverStatusDot');
const dropZone = document.getElementById('dropZone');
const editorEmpty = document.getElementById('editorEmpty');
const editorTabs = document.getElementById('editorTabs');
const activeTabName = document.getElementById('activeTabName');
const codeViewer = document.getElementById('codeViewer');
const codeContent = document.getElementById('codeContent');
const mediaViewer = document.getElementById('mediaViewer');

// Logging ke Terminal Konsol
function appendLog(text, type = '') {
  const line = document.createElement('div');
  line.className = `term-line ${type}`;
  line.textContent = text;
  terminalBody.appendChild(line);
  terminalBody.scrollTop = terminalBody.scrollHeight;
}

clearTermBtn.addEventListener('click', () => {
  terminalBody.innerHTML = '';
});

// Trigger Upload ZIP
uploadBtn.addEventListener('click', () => zipFileInput.click());
zipFileInput.addEventListener('change', (e) => {
  if (e.target.files.length > 0) handleUpload(e.target.files[0]);
});

// Drag & Drop ZIP
['dragenter', 'dragover'].forEach((ev) => {
  dropZone.addEventListener(ev, (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
  });
});
['dragleave', 'drop'].forEach((ev) => {
  dropZone.addEventListener(ev, (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
  });
});
dropZone.addEventListener('drop', (e) => {
  const file = e.dataTransfer.files[0];
  if (file) handleUpload(file);
});

async function handleUpload(file) {
  if (!file.name.toLowerCase().endsWith('.zip')) {
    appendLog('[error] Harap upload file berformat .zip', 'error');
    return;
  }

  statusText.textContent = 'Mengunggah & mengekstrak ZIP...';
  appendLog(`[server] Mengunggah ${file.name}...`, 'info');

  const formData = new FormData();
  formData.append('projectZip', file);

  try {
    const res = await fetch('/api/upload', { method: 'POST', body: formData });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Upload gagal');

    currentProjectId = data.projectId;
    projectTitle.textContent = data.projectName;
    sidebarFolderName.textContent = data.projectName.toUpperCase();
    terminalTitle.textContent = `${data.projectName} — sh`;
    renderCommandInput.value = data.defaultCommand || 'npm run render';
    renderBtn.disabled = false;
    refreshTreeBtn.style.display = 'inline-block';

    renderFileTree(data.tree);
    appendLog(`[server] Project "${data.projectName}" siap. Klik tombol Render untuk menjalankan "${renderCommandInput.value}".`, 'success');
    statusText.textContent = 'Siap dirender';
  } catch (err) {
    appendLog(`[error] ${err.message}`, 'error');
    statusText.textContent = 'Upload gagal';
  }
}

// Render File Explorer di Sidebar Kanan
function renderFileTree(nodes, container = fileTree) {
  if (container === fileTree) container.innerHTML = '';
  if (!nodes || nodes.length === 0) {
    container.innerHTML = '<div class="tree-empty">Folder kosong</div>';
    return;
  }

  nodes.forEach((node) => {
    const item = document.createElement('div');
    item.className = 'tree-item';
    const icon = node.type === 'directory' ? '▸' : getFileIcon(node.name);
    item.innerHTML = `<span class="tree-icon">${icon}</span><span>${node.name}</span>`;

    if (node.type === 'directory') {
      const childrenWrap = document.createElement('div');
      childrenWrap.className = 'tree-children';
      childrenWrap.style.display = 'none';
      renderFileTree(node.children, childrenWrap);

      item.addEventListener('click', () => {
        const isOpen = childrenWrap.style.display === 'block';
        childrenWrap.style.display = isOpen ? 'none' : 'block';
        item.querySelector('.tree-icon').textContent = isOpen ? '▸' : '▾';
      });

      container.appendChild(item);
      container.appendChild(childrenWrap);
    } else {
      item.addEventListener('click', () => {
        document.querySelectorAll('.tree-item').forEach((el) => el.classList.remove('active'));
        item.classList.add('active');
        openFilePreview(node.path, node.name);
      });
      container.appendChild(item);
    }
  });
}

function getFileIcon(name) {
  if (name.endsWith('.json')) return '{}';
  if (name.endsWith('.js') || name.endsWith('.ts') || name.endsWith('.tsx')) return '◇';
  if (name.endsWith('.mp4') || name.endsWith('.webm') || name.endsWith('.mov')) return '▶';
  if (name.endsWith('.md')) return '≡';
  return '·';
}

async function refreshTree() {
  if (!currentProjectId) return;
  const res = await fetch(`/api/project/${currentProjectId}/files`);
  const data = await res.json();
  if (data.tree) renderFileTree(data.tree);
}

refreshTreeBtn.addEventListener('click', refreshTree);

// Preview File (Kode atau Video hasil render)
async function openFilePreview(relPath, fileName) {
  if (!currentProjectId) return;
  const res = await fetch(`/api/project/${currentProjectId}/file-content?path=${encodeURIComponent(relPath)}`);
  const data = await res.json();

  editorEmpty.style.display = 'none';
  editorTabs.style.display = 'flex';
  activeTabName.textContent = fileName;

  if (data.isBinary) {
    codeViewer.style.display = 'none';
    mediaViewer.style.display = 'flex';
    mediaViewer.innerHTML = '';

    if (['.mp4', '.webm', '.mov'].includes(data.ext)) {
      const video = document.createElement('video');
      video.src = data.url;
      video.controls = true;
      mediaViewer.appendChild(video);
    } else if (['.png', '.jpg', '.jpeg', '.gif'].includes(data.ext)) {
      const img = document.createElement('img');
      img.src = data.url;
      mediaViewer.appendChild(img);
    }

    const dl = document.createElement('a');
    dl.href = data.url;
    dl.download = fileName;
    dl.className = 'download-link';
    dl.textContent = `↓ Download ${fileName}`;
    mediaViewer.appendChild(dl);
  } else {
    mediaViewer.style.display = 'none';
    codeViewer.style.display = 'block';
    codeContent.textContent = data.content || '';
  }
}

// Klik Tombol Render -> Stream Terminal dari Server
renderBtn.addEventListener('click', () => {
  if (!currentProjectId) return;
  const cmd = encodeURIComponent(renderCommandInput.value.trim() || 'npm run render');
  const install = autoInstallCheck.checked ? 'true' : 'false';

  renderBtn.style.display = 'none';
  stopBtn.style.display = 'inline-flex';
  serverStatusDot.classList.add('running');
  statusText.textContent = 'Rendering di server...';

  appendLog(`\n$ ${renderCommandInput.value.trim() || 'npm run render'}`, 'info');

  eventSource = new EventSource(`/api/project/${currentProjectId}/render?cmd=${cmd}&install=${install}`);

  eventSource.onmessage = (e) => {
    const msg = JSON.parse(e.data);
    if (msg.type === 'stdout') {
      appendLog(msg.data);
    } else if (msg.type === 'stderr') {
      appendLog(msg.data, 'stderr');
    } else if (msg.type === 'info') {
      appendLog(msg.data, 'info');
    } else if (msg.type === 'error') {
      appendLog(msg.data, 'error');
    } else if (msg.type === 'exit') {
      const code = msg.data.code;
      if (code === 0) {
        appendLog(`[server] Selesai dengan sukses (exit code 0).`, 'success');
        statusText.textContent = 'Render selesai';
      } else {
        appendLog(`[server] Proses berhenti dengan exit code ${code}.`, 'error');
        statusText.textContent = `Berhenti (code ${code})`;
      }
      cleanupRenderState();
      refreshTree(); // Otomatis refresh agar folder out/video hasil render langsung muncul
    }
  };

  eventSource.onerror = () => {
    cleanupRenderState();
  };
});

stopBtn.addEventListener('click', async () => {
  if (!currentProjectId) return;
  await fetch(`/api/project/${currentProjectId}/stop`, { method: 'POST' });
  appendLog('[server] Proses render dihentikan oleh user.', 'stderr');
  statusText.textContent = 'Dihentikan';
  cleanupRenderState();
});

function cleanupRenderState() {
  if (eventSource) {
    eventSource.close();
    eventSource = null;
  }
  renderBtn.style.display = 'inline-flex';
  stopBtn.style.display = 'none';
  serverStatusDot.classList.remove('running');
}
