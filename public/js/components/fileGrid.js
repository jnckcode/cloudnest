/**
 * @file public/js/components/fileGrid.js
 * @description File manager view component supporting high-density Grid/List views, item selection, keyboard navigation, and double-click actions.
 * @module FileGridComponent
 * @dependencies none
 * @author Agent Architecture Directive
 */

class FileGrid {
  constructor(containerId, emptyStateId, options = {}) {
    this.container = document.getElementById(containerId);
    this.emptyState = document.getElementById(emptyStateId);
    this.viewMode = 'grid'; // 'grid' | 'list'
    this.items = [];
    this.selectedItem = null;
    
    // Callbacks
    this.onOpen = options.onOpen || (() => {});
    this.onSelect = options.onSelect || (() => {});
    this.onContextMenu = options.onContextMenu || (() => {});

    this.initDelegatedEvents();
  }

  initDelegatedEvents() {
    const getCardAndItem = (target) => {
      const card = target.closest('.file-card');
      if (!card || !this.container.contains(card)) return null;
      const idx = parseInt(card.getAttribute('data-index'), 10);
      const item = this.items[idx];
      return item ? { card, item } : null;
    };

    this.container.addEventListener('click', (e) => {
      const match = getCardAndItem(e.target);
      if (!match) return;
      e.stopPropagation();

      if (e.target.closest('.file-card-more-btn')) {
        e.preventDefault();
        const rect = e.target.closest('.file-card-more-btn').getBoundingClientRect();
        this.selectCard(match.card, match.item);
        this.onContextMenu({ pageX: rect.left, pageY: rect.bottom + 4 }, match.item);
        return;
      }

      this.selectCard(match.card, match.item);
      if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
        this.onOpen(match.item);
      }
    });

    this.container.addEventListener('dblclick', (e) => {
      if (e.target.closest('.file-card-more-btn')) return;
      const match = getCardAndItem(e.target);
      if (!match) return;
      e.stopPropagation();
      this.onOpen(match.item);
    });

    this.container.addEventListener('contextmenu', (e) => {
      const match = getCardAndItem(e.target);
      if (!match) return;
      e.preventDefault();
      e.stopPropagation();
      this.selectCard(match.card, match.item);
      this.onContextMenu(e, match.item);
    });

    this.container.addEventListener('keydown', (e) => {
      const match = getCardAndItem(e.target);
      if (!match) return;
      if (e.key === 'Enter' && !e.target.closest('.file-card-more-btn')) {
        e.preventDefault();
        this.selectCard(match.card, match.item);
        this.onOpen(match.item);
      } else if (e.key === ' ' && !e.target.closest('.file-card-more-btn')) {
        e.preventDefault();
        this.selectCard(match.card, match.item);
      } else if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) {
        e.preventDefault();
        const rect = match.card.getBoundingClientRect();
        this.selectCard(match.card, match.item);
        this.onContextMenu({ pageX: rect.left + rect.width / 2, pageY: rect.top + rect.height / 2 }, match.item);
      }
    });
  }

  setViewMode(mode) {
    this.viewMode = mode;
    this.container.className = `file-container ${mode}-view`;
    this.render();
  }

  setItems(items) {
    this.items = items || [];
    this.selectedItem = null;
    this.render();
  }

  getFileIconClass(item) {
    if (item.isDirectory) return 'fa-solid fa-folder';
    const ext = (item.extension || '').toLowerCase();
    const mime = (item.mimeType || '').toLowerCase();

    if (mime.startsWith('image/')) return 'fa-solid fa-file-image';
    if (mime.startsWith('video/')) return 'fa-solid fa-file-video';
    if (mime.startsWith('audio/')) return 'fa-solid fa-file-audio';
    if (mime.includes('pdf')) return 'fa-solid fa-file-pdf';
    if (mime.includes('javascript') || mime.includes('json') || mime.includes('html') || mime.includes('css') || ['js','py','sh','c','cpp','cs','go','rs','php'].includes(ext.replace('.',''))) {
      return 'fa-solid fa-file-code';
    }
    if (mime.startsWith('text/') || ['txt','md','log','csv'].includes(ext.replace('.',''))) return 'fa-solid fa-file-lines';
    
    return 'fa-solid fa-file';
  }

  formatBytes(bytes) {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }

  escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  setEmptyState(title = 'This folder is empty', desc = 'Drag and drop files here or click "Upload Files" to begin') {
    const titleEl = document.getElementById('empty-state-title');
    const descEl = document.getElementById('empty-state-desc');
    if (titleEl) titleEl.textContent = title;
    if (descEl) descEl.textContent = desc;
  }

  render() {
    if (!this.items || this.items.length === 0) {
      this.container.innerHTML = '';
      this.emptyState.classList.remove('hidden');
      return;
    }

    this.emptyState.classList.add('hidden');

    if (this.viewMode === 'grid') {
      this.container.innerHTML = this.items.map((item, index) => {
        const safeName = this.escapeHtml(item.name);
        const typeLabel = item.isDirectory ? 'Folder' : this.formatBytes(item.size);
        return `
        <div class="file-card" tabindex="0" role="button" aria-label="${safeName}, ${typeLabel}" data-index="${index}" data-path="${encodeURIComponent(item.path)}">
          <button type="button" class="file-card-more-btn" aria-label="More actions for ${safeName}" title="More actions">
            <i class="fa-solid fa-ellipsis-vertical" aria-hidden="true"></i>
          </button>
          <div class="file-icon-wrapper" aria-hidden="true">
            <i class="${this.getFileIconClass(item)}"></i>
          </div>
          <div class="file-name" title="${safeName}">${safeName}</div>
          <div class="file-meta">${typeLabel}</div>
        </div>
      `;
      }).join('');
    } else {
      this.container.innerHTML = this.items.map((item, index) => {
        const safeName = this.escapeHtml(item.name);
        const typeLabel = item.isDirectory ? 'Folder' : this.formatBytes(item.size);
        return `
        <div class="file-card" tabindex="0" role="button" aria-label="${safeName}, ${typeLabel}" data-index="${index}" data-path="${encodeURIComponent(item.path)}">
          <div class="file-info-group">
            <div class="file-icon-wrapper" aria-hidden="true">
              <i class="${this.getFileIconClass(item)}"></i>
            </div>
            <div class="file-name" title="${safeName}">${safeName}</div>
          </div>
          <div class="file-meta">${typeLabel}</div>
          <button type="button" class="file-card-more-btn" aria-label="More actions for ${safeName}" title="More actions">
            <i class="fa-solid fa-ellipsis-vertical" aria-hidden="true"></i>
          </button>
        </div>
      `;
      }).join('');
    }
  }

  selectCard(cardElement, item) {
    this.container.querySelectorAll('.file-card').forEach(c => c.classList.remove('selected'));
    if (cardElement) {
      cardElement.classList.add('selected');
    }
    this.selectedItem = item;
    this.onSelect(item);
  }
}
