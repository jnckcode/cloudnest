/**
 * @file public/js/components/storageSidebar.js
 * @description Storage sidebar component rendering mounted storage devices and disk space gauges.
 * @module StorageSidebarComponent
 * @dependencies api
 * @author Agent Architecture Directive
 */

class StorageSidebar {
  constructor(containerId, onSelectDrive) {
    this.container = document.getElementById(containerId);
    this.onSelectDrive = onSelectDrive;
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

  async render() {
    try {
      const data = await api.getStorageDrives();
      const drives = data.drives || [];

      if (drives.length === 0) {
        this.container.innerHTML = '<div class="drive-skeleton">No mounted drives found</div>';
        return;
      }

      this.container.innerHTML = drives.map(drive => {
        const freeGB = (drive.free / (1024 ** 3)).toFixed(1);
        const usedGB = (drive.used / (1024 ** 3)).toFixed(1);
        const percentage = drive.total > 0 ? Math.round((drive.used / drive.total) * 100) : 0;
        const safeName = this.escapeHtml(drive.name);
        const safePath = this.escapeHtml(drive.path);

        return `
          <div class="drive-card" tabindex="0" role="button" aria-label="${safeName}: ${usedGB} GB used, ${freeGB} GB free" data-path="${safePath}">
            <div class="drive-header">
              <i class="fa-solid ${drive.type === 'media' ? 'fa-usb' : 'fa-hard-drive'}" aria-hidden="true"></i>
              <span>${safeName}</span>
            </div>
            <div class="progress-bar-track" aria-hidden="true">
              <div class="progress-bar-fill" style="width: ${percentage}%"></div>
            </div>
            <div class="drive-meta">
              <span>${usedGB} GB used</span>
              <span>${freeGB} GB free</span>
            </div>
          </div>
        `;
      }).join('');

      // Add click & keyboard event handlers
      this.container.querySelectorAll('.drive-card').forEach(card => {
        const selectDrive = () => {
          const drivePath = card.getAttribute('data-path');
          if (this.onSelectDrive) {
            this.onSelectDrive(drivePath);
          }
        };
        card.addEventListener('click', selectDrive);
        card.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            selectDrive();
          }
        });
      });

    } catch (err) {
      this.container.innerHTML = `<div class="drive-skeleton">Error loading storage</div>`;
    }
  }
}
