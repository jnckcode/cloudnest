/**
 * @file public/js/components/contextMenu.js
 * @description Dynamic custom right-click context menu positioning and action handler.
 * @module ContextMenuComponent
 * @dependencies none
 * @author Agent Architecture Directive
 */

class ContextMenu {
  constructor(menuId, onAction) {
    this.menu = document.getElementById(menuId);
    this.onAction = onAction;
    this.activeItem = null;

    // Global listener to hide menu on outside click or scroll
    document.addEventListener('click', () => this.hide());
    document.addEventListener('scroll', () => this.hide(), true);
    
    // Attach action click handler
    this.menu.querySelectorAll('li[data-action]').forEach(li => {
      li.addEventListener('click', (e) => {
        e.stopPropagation();
        const action = li.getAttribute('data-action');
        if (this.onAction && this.activeItem) {
          this.onAction(action, this.activeItem);
        }
        this.hide();
      });
    });
  }

  show(event, item) {
    this.activeItem = item;
    this.menu.classList.remove('hidden');

    const menuWidth = this.menu.offsetWidth || 180;
    const menuHeight = this.menu.offsetHeight || 220;

    let posX = event.pageX || 0;
    let posY = event.pageY || 0;

    // Clamp to viewport boundaries (including left/top edges on narrow mobile screens)
    if (posX + menuWidth > window.innerWidth) {
      posX = Math.max(10, window.innerWidth - menuWidth - 10);
    }
    if (posY + menuHeight > window.innerHeight) {
      posY = Math.max(10, window.innerHeight - menuHeight - 10);
    }

    this.menu.style.left = `${posX}px`;
    this.menu.style.top = `${posY}px`;
  }

  hide() {
    if (!this.activeItem && this.menu.classList.contains('hidden')) return;
    this.menu.classList.add('hidden');
    this.activeItem = null;
  }
}
