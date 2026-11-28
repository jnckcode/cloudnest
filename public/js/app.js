/**
 * @file public/js/app.js
 * @description Core UI orchestrator tying together components, state management, search filters, modal popups, and keyboard events.
 * @module ApplicationController
 * @dependencies api, FileGrid, ContextMenu, PreviewModal, UploadManager, StorageSidebar
 * @author Agent Architecture Directive
 */

document.addEventListener('DOMContentLoaded', () => {
  let currentPath = '';
  let rawFilesList = [];

  // --- UI Toast Helper ---
  function showToast(message, type = 'info', duration = 3500) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    let iconClass = 'fa-circle-info';
    if (type === 'success') iconClass = 'fa-circle-check';
    else if (type === 'error') iconClass = 'fa-triangle-exclamation';
    else if (type === 'warning') iconClass = 'fa-circle-exclamation';

    const icon = document.createElement('i');
    icon.className = `fa-solid ${iconClass}`;
    icon.setAttribute('aria-hidden', 'true');
    const textSpan = document.createElement('span');
    textSpan.textContent = message;

    toast.appendChild(icon);
    toast.appendChild(textSpan);
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px) scale(0.95)';
      setTimeout(() => toast.remove(), 200);
    }, duration);
  }

  // --- Mobile Sidebar Drawer Controller ---
  const sidebar = document.getElementById('sidebar');
  const sidebarOverlay = document.getElementById('sidebar-overlay');
  const btnToggleSidebar = document.getElementById('btn-toggle-sidebar');
  const btnCloseSidebar = document.getElementById('btn-close-sidebar');

  function openSidebar() {
    if (sidebar) sidebar.classList.add('open');
    if (sidebarOverlay) sidebarOverlay.classList.add('active');
  }

  function closeSidebar() {
    if (sidebar) sidebar.classList.remove('open');
    if (sidebarOverlay) sidebarOverlay.classList.remove('active');
  }

  function toggleSidebar() {
    if (sidebar && sidebar.classList.contains('open')) {
      closeSidebar();
    } else {
      openSidebar();
    }
  }

  if (btnToggleSidebar) btnToggleSidebar.addEventListener('click', toggleSidebar);
  if (btnCloseSidebar) btnCloseSidebar.addEventListener('click', closeSidebar);
  if (sidebarOverlay) sidebarOverlay.addEventListener('click', closeSidebar);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && sidebar && sidebar.classList.contains('open')) {
      closeSidebar();
    }
  });

  document.querySelectorAll('.sidebar-nav .nav-item').forEach(navLink => {
    navLink.addEventListener('click', () => {
      if (window.innerWidth <= 768) {
        closeSidebar();
      }
    });
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 768) {
      closeSidebar();
    }
  });

  // --- Initialize Components ---
  const storageSidebar = new StorageSidebar('storage-drives-list', (drivePath) => {
    loadDirectory(drivePath);
    if (window.innerWidth <= 768) {
      closeSidebar();
    }
  });

  const previewModal = new PreviewModal(
    'preview-modal',
    'preview-body',
    'preview-filename',
    'btn-preview-download',
    'btn-preview-close'
  );

  const fileGrid = new FileGrid('file-container', 'empty-state', {
    onOpen: (item) => {
      if (item.isDirectory) {
        loadDirectory(item.path);
      } else {
        previewModal.open(item);
      }
    },
    onSelect: (item) => {
      updateStatusBar();
    },
    onContextMenu: (e, item) => {
      contextMenu.show(e, item);
    }
  });

  const contextMenu = new ContextMenu('context-menu', (action, item) => {
    handleContextAction(action, item);
  });

  const uploadManager = new UploadManager({
    dropzoneOverlayId: 'dropzone-overlay',
    drawerId: 'upload-drawer',
    queueListId: 'upload-queue-list',
    countBadgeId: 'upload-count-badge',
    onUploadComplete: () => {
      showToast('Upload process completed');
      loadDirectory(currentPath);
    }
  });

  const storageCleaner = new StorageCleaner({
    showToast,
    onCleanComplete: () => {
      loadDirectory(currentPath);
      storageSidebar.render();
    }
  });

  // --- Load Directory & Update UI ---
  async function loadDirectory(targetPath = '') {
    try {
      const data = await api.listFiles(targetPath);
      currentPath = targetPath;
      rawFilesList = data.items || [];
      
      const searchInputEl = document.getElementById('search-input');
      const searchClearEl = document.getElementById('search-clear');
      if (searchInputEl) searchInputEl.value = '';
      if (searchClearEl) searchClearEl.classList.add('hidden');

      fileGrid.setEmptyState('This folder is empty', 'Drag and drop files here or click "Upload Files" to begin');
      fileGrid.setItems(rawFilesList);
      renderBreadcrumbs(targetPath);
      uploadManager.setTargetPath(targetPath);
      updateStatusBar();

    } catch (err) {
      showToast(err.message || 'Failed to load directory', 'error');
    }
  }

  // --- Breadcrumb Navigation Renderer ---
  function renderBreadcrumbs(targetPath) {
    const container = document.getElementById('breadcrumb');
    
    if (!targetPath) {
      container.innerHTML = `
        <button class="breadcrumb-item home-btn active" data-path="">
          <i class="fa-solid fa-house"></i> Storage Root
        </button>
      `;
      attachBreadcrumbListeners();
      return;
    }

    const parts = targetPath.split(/[/\\]/).filter(Boolean);
    let cumulative = '';
    let html = `
      <button class="breadcrumb-item home-btn" data-path="">
        <i class="fa-solid fa-house"></i>
      </button>
      <span class="breadcrumb-separator"><i class="fa-solid fa-chevron-right"></i></span>
    `;

    parts.forEach((part, index) => {
      cumulative += (index === 0 && targetPath.startsWith('/') ? '/' : (index === 0 ? '' : '/')) + part;
      const isLast = index === parts.length - 1;
      const safePart = ModalDialog.escapeHtml(part);
      const safeCum = ModalDialog.escapeHtml(cumulative);
      
      if (isLast) {
        html += `<span class="breadcrumb-current">${safePart}</span>`;
      } else {
        html += `
          <button class="breadcrumb-item" data-path="${safeCum}">${safePart}</button>
          <span class="breadcrumb-separator"><i class="fa-solid fa-chevron-right"></i></span>
        `;
      }
    });

    container.innerHTML = html;
    attachBreadcrumbListeners();
  }

  function attachBreadcrumbListeners() {
    document.querySelectorAll('.breadcrumb-item').forEach(btn => {
      btn.addEventListener('click', () => {
        const path = btn.getAttribute('data-path');
        loadDirectory(path);
      });
    });
  }

  function updateStatusBar() {
    const totalCount = rawFilesList.length;
    document.getElementById('status-item-count').textContent = `${totalCount} items`;

    const selected = fileGrid.selectedItem;
    const selectedEl = document.getElementById('status-selected-count');
    const selectionBar = document.getElementById('selection-bar');
    const selectionBarName = document.getElementById('selection-bar-name');

    if (selected) {
      selectedEl.textContent = `1 selected (${selected.name})`;
      selectedEl.classList.remove('hidden');
      if (selectionBar && selectionBarName) {
        selectionBarName.textContent = selected.name;
        selectionBar.classList.remove('hidden');
      }
    } else {
      selectedEl.classList.add('hidden');
      if (selectionBar) {
        selectionBar.classList.add('hidden');
      }
    }
  }

  // Contextual Selection Bar Actions
  document.querySelectorAll('.sel-action-btn[data-sel-action]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!fileGrid.selectedItem) return;
      const action = btn.getAttribute('data-sel-action');
      handleContextAction(action, fileGrid.selectedItem);
    });
  });

  const btnClearSelection = document.getElementById('btn-clear-selection');
  if (btnClearSelection) {
    btnClearSelection.addEventListener('click', () => {
      fileGrid.selectCard(null, null);
    });
  }

  const navAllStorage = document.getElementById('nav-all-storage');
  if (navAllStorage) {
    navAllStorage.addEventListener('click', (e) => {
      e.preventDefault();
      loadDirectory('');
    });
  }

  // --- Handle Right Click Actions ---
  async function handleContextAction(action, item) {
    switch (action) {
      case 'open':
        if (item.isDirectory) loadDirectory(item.path);
        else previewModal.open(item);
        break;

      case 'preview':
        previewModal.open(item);
        break;

      case 'download': {
        const link = document.createElement('a');
        link.href = api.getDownloadUrl(item.path);
        link.download = item.name || '';
        document.body.appendChild(link);
        link.click();
        link.remove();
        break;
      }

      case 'share':
        try {
          const res = await api.createShareLink(item.path);
          const fullUrl = `${window.location.origin}${res.shareUrl}`;
          document.getElementById('share-url-input').value = fullUrl;
          document.getElementById('share-modal').classList.remove('hidden');
        } catch (err) {
          showToast(err.message, 'error');
        }
        break;

      case 'rename': {
        const newName = await ModalDialog.prompt({
          title: `Rename ${item.isDirectory ? 'Folder' : 'File'}`,
          message: `Enter a new name for <strong>${ModalDialog.escapeHtml(item.name)}</strong>:`,
          defaultValue: item.name,
          placeholder: 'Enter new name...',
          icon: 'fa-pen-to-square',
          confirmText: 'Rename',
          confirmIcon: 'fa-check',
          validator: (val) => {
            const trimmed = val ? val.trim() : '';
            if (!trimmed) return 'Name cannot be empty';
            if (/[/\\?%*:|"<>]/g.test(trimmed)) return 'Name contains invalid characters (/ \\ ? % * : | " < >)';
            return null;
          }
        });

        if (newName && newName.trim() !== item.name) {
          try {
            await api.renameItem(item.path, newName.trim());
            showToast(`Renamed to "${newName.trim()}"`, 'success');
            loadDirectory(currentPath);
          } catch (err) {
            showToast(err.message, 'error');
          }
        }
        break;
      }

      case 'copy': {
        const destination = await ModalDialog.folderPicker({
          title: `Copy ${item.isDirectory ? 'Folder' : 'File'}`,
          message: `Choose destination folder for <strong>${ModalDialog.escapeHtml(item.name)}</strong>:`,
          initialPath: currentPath,
          excludePath: item.isDirectory ? item.path : '',
          icon: 'fa-copy',
          confirmText: 'Copy Here',
          confirmIcon: 'fa-copy'
        });

        if (destination !== null) {
          try {
            const res = await api.copyItem(item.path, destination);
            showToast(`Copied as "${res.name || item.name}"`, 'success');
            loadDirectory(currentPath);
          } catch (err) {
            showToast(err.message, 'error');
          }
        }
        break;
      }

      case 'move': {
        const destination = await ModalDialog.folderPicker({
          title: `Move ${item.isDirectory ? 'Folder' : 'File'}`,
          message: `Choose destination folder for <strong>${ModalDialog.escapeHtml(item.name)}</strong>:`,
          initialPath: currentPath,
          excludePath: item.isDirectory ? item.path : '',
          icon: 'fa-file-export',
          confirmText: 'Move Here',
          confirmIcon: 'fa-file-export'
        });

        if (destination !== null) {
          try {
            await api.moveItem(item.path, destination);
            showToast(`"${item.name}" moved successfully`, 'success');
            loadDirectory(currentPath);
          } catch (err) {
            showToast(err.message, 'error');
          }
        }
        break;
      }

      case 'properties':
        try {
          const props = await api.getItemProperties(item.path);
          document.getElementById('prop-name').textContent = props.name;
          document.getElementById('prop-type').textContent = props.isDirectory ? 'Directory' : props.mimeType;
          document.getElementById('prop-path').textContent = props.path;
          document.getElementById('prop-size').textContent = props.isDirectory ? fileGrid.formatBytes(props.size) : fileGrid.formatBytes(props.size);
          document.getElementById('prop-modified').textContent = new Date(props.modifiedAt).toLocaleString();
          document.getElementById('prop-permissions').textContent = props.permissions;
          document.getElementById('properties-modal').classList.remove('hidden');
        } catch (err) {
          showToast(err.message, 'error');
        }
        break;

      case 'delete': {
        const confirmed = await ModalDialog.confirm({
          title: `Delete ${item.isDirectory ? 'Folder' : 'File'}`,
          message: `Are you sure you want to delete <strong>${ModalDialog.escapeHtml(item.name)}</strong>?${item.isDirectory ? '<br><small style="color:var(--text-dim); display:inline-block; margin-top:4px;">All nested contents will be permanently deleted.</small>' : ''}`,
          icon: 'fa-trash-can',
          confirmText: 'Delete Permanently',
          confirmIcon: 'fa-trash-can',
          cancelText: 'Cancel',
          danger: true
        });

        if (confirmed) {
          try {
            await api.deleteItem(item.path);
            showToast(`"${item.name}" deleted successfully`, 'success');
            loadDirectory(currentPath);
          } catch (err) {
            showToast(err.message, 'error');
          }
        }
        break;
      }
    }
  }

  // --- Control Bar Event Listeners ---
  document.getElementById('btn-view-grid').addEventListener('click', function() {
    document.getElementById('btn-view-list').classList.remove('active');
    this.classList.add('active');
    fileGrid.setViewMode('grid');
  });

  document.getElementById('btn-view-list').addEventListener('click', function() {
    document.getElementById('btn-view-grid').classList.remove('active');
    this.classList.add('active');
    fileGrid.setViewMode('list');
  });

  document.getElementById('btn-refresh').addEventListener('click', () => {
    loadDirectory(currentPath);
    storageSidebar.render();
  });

  // Storage Cleaner Triggers (Top Bar + Sidebar Nav)
  const openCleanerHandler = (e) => {
    if (e) e.preventDefault();
    if (window.innerWidth <= 768) closeSidebar();
    storageCleaner.open(currentPath);
  };
  const btnOpenCleaner = document.getElementById('btn-open-cleaner');
  const navCleaner = document.getElementById('nav-cleaner');
  if (btnOpenCleaner) btnOpenCleaner.addEventListener('click', openCleanerHandler);
  if (navCleaner) navCleaner.addEventListener('click', openCleanerHandler);

  // New Folder Creation
  document.getElementById('btn-new-folder').addEventListener('click', async () => {
    if (window.innerWidth <= 768) closeSidebar();
    const name = await ModalDialog.prompt({
      title: 'Create New Folder',
      message: 'Enter a name for the new folder:',
      placeholder: 'e.g. Documents, Projects, Photos...',
      icon: 'fa-folder-plus',
      confirmText: 'Create Folder',
      confirmIcon: 'fa-plus',
      validator: (val) => {
        const trimmed = val ? val.trim() : '';
        if (!trimmed) return 'Folder name cannot be empty';
        if (/[/\\?%*:|"<>]/g.test(trimmed)) return 'Folder name contains invalid characters (/ \\ ? % * : | " < >)';
        return null;
      }
    });

    if (name && name.trim()) {
      try {
        await api.createDirectory(currentPath, name.trim());
        showToast(`Folder "${name.trim()}" created successfully`, 'success');
        loadDirectory(currentPath);
      } catch (err) {
        showToast(err.message, 'error');
      }
    }
  });

  // Upload File Picker Trigger
  const fileInput = document.getElementById('hidden-file-input');
  document.getElementById('btn-upload').addEventListener('click', () => {
    if (window.innerWidth <= 768) closeSidebar();
    fileInput.click();
  });

  fileInput.addEventListener('change', (e) => {
    if (e.target.files && e.target.files.length > 0) {
      uploadManager.addFilesToQueue(Array.from(e.target.files));
      fileInput.value = '';
    }
  });

  // Search Input Real-Time Filter
  const searchInput = document.getElementById('search-input');
  const searchClear = document.getElementById('search-clear');

  function applySearchFilter(rawQuery) {
    const query = rawQuery.toLowerCase().trim();
    if (searchClear) {
      searchClear.classList.toggle('hidden', !query);
    }
    if (!query) {
      fileGrid.setEmptyState('This folder is empty', 'Drag and drop files here or click "Upload Files" to begin');
      fileGrid.setItems(rawFilesList);
      return;
    }

    const filtered = rawFilesList.filter(item => item.name.toLowerCase().includes(query));
    if (filtered.length === 0) {
      fileGrid.setEmptyState(`No matches for "${rawQuery.trim()}"`, 'Try a different keyword or clear the search filter');
    }
    fileGrid.setItems(filtered);
  }

  let searchTimer = null;
  searchInput.addEventListener('input', (e) => {
    const val = e.target.value;
    if (searchClear) {
      searchClear.classList.toggle('hidden', !val.trim());
    }
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => applySearchFilter(val), 120);
  });
  if (searchClear) {
    searchClear.addEventListener('click', () => {
      searchInput.value = '';
      applySearchFilter('');
      searchInput.focus();
    });
  }

  // Keyboard shortcut: Delete key on selected item when no modal/input is active
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Delete') return;
    const tag = document.activeElement ? document.activeElement.tagName : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    const openModal = document.querySelector('.modal-backdrop:not(.hidden)');
    if (openModal || !loginScreen.classList.contains('hidden')) return;
    if (fileGrid.selectedItem) {
      e.preventDefault();
      handleContextAction('delete', fileGrid.selectedItem);
    }
  });

  // Modal Closers (button click, backdrop click, Escape key)
  function closeStaticModals() {
    document.querySelectorAll('.modal-backdrop:not(.custom-dialog-backdrop)').forEach(m => m.classList.add('hidden'));
  }

  document.querySelectorAll('.close-modal').forEach(btn => {
    btn.addEventListener('click', closeStaticModals);
  });

  document.querySelectorAll('.modal-backdrop:not(.custom-dialog-backdrop)').forEach(backdrop => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) backdrop.classList.add('hidden');
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !document.querySelector('.custom-dialog-backdrop')) {
      closeStaticModals();
    }
  });

  document.getElementById('btn-copy-share').addEventListener('click', () => {
    const shareInput = document.getElementById('share-url-input');
    shareInput.select();
    navigator.clipboard.writeText(shareInput.value);
    showToast('Share URL copied to clipboard');
  });

  // --- Auth Flow ---
  const loginScreen = document.getElementById('login-screen');
  const loginForm = document.getElementById('login-form');
  const loginError = document.getElementById('login-error');

  function showLoginScreen() {
    loginScreen.classList.remove('hidden');
  }

  function hideLoginScreen() {
    loginScreen.classList.add('hidden');
  }

  api.onUnauthorized = () => {
    api.setToken('');
    showLoginScreen();
  };

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;
    const btnLogin = document.getElementById('btn-login');

    loginError.classList.add('hidden');
    if (!username || !password) {
      loginError.textContent = 'Username and password are required';
      loginError.classList.remove('hidden');
      return;
    }

    btnLogin.disabled = true;
    btnLogin.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Signing In...';

    try {
      await api.login(username, password);
      hideLoginScreen();
      loginForm.reset();
      bootApp();
    } catch (err) {
      loginError.textContent = err.message || 'Login failed';
      loginError.classList.remove('hidden');
    } finally {
      btnLogin.disabled = false;
      btnLogin.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i> <span>Sign In</span>';
    }
  });

  // Logout Button
  document.getElementById('btn-logout').addEventListener('click', async () => {
    const confirmed = await ModalDialog.confirm({
      title: 'Sign Out',
      message: 'Are you sure you want to end your current session?',
      icon: 'fa-right-from-bracket',
      confirmText: 'Sign Out',
      confirmIcon: 'fa-right-from-bracket',
      cancelText: 'Stay Signed In',
      danger: true
    });

    if (confirmed) {
      await api.logout();
      showToast('Signed out successfully', 'info');
      showLoginScreen();
    }
  });

  // --- Settings Modal ---
  document.getElementById('btn-open-settings').addEventListener('click', async () => {
    try {
      const data = await api.getSettings();
      const settings = data.settings || {};
      document.getElementById('setting-hide-root').checked = !!settings.hide_root_storage;
      document.getElementById('settings-modal').classList.remove('hidden');
    } catch (err) {
      showToast(err.message || 'Failed to load settings', 'error');
    }
  });

  document.getElementById('btn-save-settings').addEventListener('click', async function() {
    this.disabled = true;
    const originalHtml = this.innerHTML;
    this.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';
    try {
      const hideRoot = document.getElementById('setting-hide-root').checked;
      await api.updateSettings({ hide_root_storage: hideRoot });
      document.getElementById('settings-modal').classList.add('hidden');
      showToast('Settings saved successfully', 'success');
      storageSidebar.render();
    } catch (err) {
      showToast(err.message || 'Failed to save settings', 'error');
    } finally {
      this.disabled = false;
      this.innerHTML = originalHtml;
    }
  });

  // --- Change Password Modal ---
  document.getElementById('btn-open-change-pw').addEventListener('click', () => {
    document.getElementById('settings-modal').classList.add('hidden');
    document.getElementById('change-pw-modal').classList.remove('hidden');
    document.getElementById('pw-error').classList.add('hidden');
    document.getElementById('change-pw-form').reset();
  });

  document.getElementById('btn-submit-change-pw').addEventListener('click', async function() {
    const currentPw = document.getElementById('pw-current').value;
    const newPw = document.getElementById('pw-new').value;
    const confirmPw = document.getElementById('pw-confirm').value;
    const pwError = document.getElementById('pw-error');

    pwError.classList.add('hidden');

    if (newPw !== confirmPw) {
      pwError.textContent = 'New passwords do not match';
      pwError.classList.remove('hidden');
      return;
    }

    if (newPw.length < 4) {
      pwError.textContent = 'New password must be at least 4 characters';
      pwError.classList.remove('hidden');
      return;
    }

    this.disabled = true;
    const originalHtml = this.innerHTML;
    this.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Updating...';
    try {
      await api.changePassword(currentPw, newPw);
      document.getElementById('change-pw-modal').classList.add('hidden');
      showToast('Password updated successfully', 'success');
    } catch (err) {
      pwError.textContent = err.message || 'Failed to change password';
      pwError.classList.remove('hidden');
    } finally {
      this.disabled = false;
      this.innerHTML = originalHtml;
    }
  });

  // --- App Boot Logic ---
  function bootApp() {
    storageSidebar.render();
    loadDirectory('');
  }

  async function checkSession() {
    if (!api.token) {
      showLoginScreen();
      return;
    }
    try {
      await api.getMe();
      hideLoginScreen();
      bootApp();
    } catch (err) {
      showLoginScreen();
    }
  }

  // Initial Session Check
  checkSession();
});

