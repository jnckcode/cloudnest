#!/usr/bin/env bash
# @file deploy.sh
# @description Unified Armbian/Linux SBC lifecycle manager for CloudNest: Install, GitHub Update, and Clean Uninstall.
#              Supports both interactive menu and direct CLI arguments (install | update | uninstall [-y]).
# @module Deployment
# @dependencies bash, nodejs, npm, git, systemd
# @author Agent Architecture Directive

set -e

APP_DIR="/opt/cloudnest"
STORAGE_DIR="/var/cloudnest/storage"
STORAGE_BASE_DIR="/var/cloudnest"
SERVICE_NAME="cloudnest.service"
SERVICE_FILE="/etc/systemd/system/$SERVICE_NAME"
REPO_URL="https://github.com/jnckcode/cloudnest.git"
REPO_BRANCH="main"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

FORCE=false
ACTION=""

# ─── Parse CLI Arguments ─────────────────────────────────────────
for arg in "$@"; do
  case "$arg" in
    install|update|uninstall)
      ACTION="$arg"
      ;;
    -y|--yes|--force)
      FORCE=true
      ;;
    -h|--help)
      echo "CloudNest Unified Deployment Manager"
      echo ""
      echo "Usage:"
      echo "  sudo ./deploy.sh                  Open interactive menu"
      echo "  sudo ./deploy.sh install          Install CloudNest & register systemd service"
      echo "  sudo ./deploy.sh update           Pull latest release from GitHub & restart service"
      echo "  sudo ./deploy.sh uninstall [-y]   Cleanly remove service, app, db, env & storage"
      echo ""
      exit 0
      ;;
    *)
      echo "❌ Unknown argument: $arg"
      echo "   Run 'sudo ./deploy.sh --help' for usage."
      exit 1
      ;;
  esac
done

# ─── Root Privilege Check ────────────────────────────────────────
if [ "$EUID" -ne 0 ]; then
  echo "❌ Error: Please run this script as root (sudo ./deploy.sh)"
  exit 1
fi

# ─── Helper: Verify Node.js & npm ────────────────────────────────
require_node() {
  NODE_BIN=$(which node 2>/dev/null || true)
  NPM_BIN=$(which npm 2>/dev/null || true)

  if [ -z "$NODE_BIN" ] || [ -z "$NPM_BIN" ]; then
    echo "❌ Error: node or npm not found in PATH."
    echo ""
    echo "   If you use a Node Version Manager (nvm, fnm, n, etc.),"
    echo "   pass your PATH through to root:"
    echo ""
    echo "     sudo -E env \"PATH=\$PATH\" ./deploy.sh $ACTION"
    echo ""
    exit 1
  fi

  echo "✓ Node.js : $($NODE_BIN -v)  ($NODE_BIN)"
  echo "✓ npm     : $($NPM_BIN -v)  ($NPM_BIN)"
}

# ─── Helper: Check Service Status ────────────────────────────────
check_service_status() {
  echo ""
  echo "Step: Status Check..."
  sleep 2
  if systemctl is-active --quiet "$SERVICE_NAME"; then
    local ip_addr
    ip_addr=$(hostname -I 2>/dev/null | awk '{print $1}')
    [ -z "$ip_addr" ] && ip_addr="localhost"
    echo "============================================================="
    echo " ✅ CloudNest is Active and Running!"
    echo "============================================================="
    echo " - App Path     : $APP_DIR"
    echo " - Storage Path : $STORAGE_DIR"
    echo " - Service      : active (running)"
    echo " - Web Interface: http://${ip_addr}:3000"
    echo "============================================================="
  else
    echo "⚠️ Warning: Service may not have started correctly."
    echo "   Check logs with: journalctl -u $SERVICE_NAME -n 50 --no-pager"
  fi
}

# ─── 1. INSTALL ──────────────────────────────────────────────────
do_install() {
  echo "============================================================="
  echo " 🚀 CloudNest Armbian Deployment Installer"
  echo "============================================================="
  require_node

  echo ""
  echo "Step 1: Installing System Dependencies..."
  apt-get update -y
  apt-get install -y sqlite3 build-essential git

  echo ""
  echo "Step 2: Preparing Application Directory ($APP_DIR)..."
  mkdir -p "$STORAGE_DIR"
  chmod 775 "$STORAGE_DIR"

  if [ "$(realpath "$SCRIPT_DIR")" = "$(realpath "$APP_DIR" 2>/dev/null || echo "")" ]; then
    echo "✓ Project already located in $APP_DIR — skipping copy."
  else
    mkdir -p "$APP_DIR"
    echo "  Copying project files to $APP_DIR..."
    cp -a "$SCRIPT_DIR/." "$APP_DIR/"
  fi

  echo ""
  echo "Step 3: Installing Production Dependencies..."
  cd "$APP_DIR"
  "$NPM_BIN" install --omit=dev

  echo ""
  echo "Step 4: Setting up Systemd Service..."
  cat <<EOF > "$SERVICE_FILE"
[Unit]
Description=CloudNest Personal Cloud Storage Server
After=network.target local-fs.target

[Service]
Type=simple
User=root
WorkingDirectory=$APP_DIR
ExecStart=$NODE_BIN $APP_DIR/server/index.js
Restart=always
RestartSec=5
Environment=NODE_ENV=production
Environment=PORT=3000
Environment=CLOUDNEST_STORAGE_ROOT=$STORAGE_DIR

[Install]
WantedBy=multi-user.target
EOF

  echo "Reloading Systemd daemon & enabling service..."
  systemctl daemon-reload
  systemctl enable "$SERVICE_NAME"
  systemctl restart "$SERVICE_NAME"

  check_service_status
}

# ─── 2. UPDATE FROM GITHUB ───────────────────────────────────────
do_update() {
  echo "============================================================="
  echo " 🔄 CloudNest GitHub Updater ($REPO_BRANCH)"
  echo "============================================================="
  require_node

  if [ ! -d "$APP_DIR" ]; then
    echo "❌ Error: CloudNest is not installed at $APP_DIR."
    echo "   Run 'sudo ./deploy.sh install' first."
    exit 1
  fi

  if ! command -v git >/dev/null 2>&1; then
    echo "Installing git..."
    apt-get update -y && apt-get install -y git
  fi

  echo ""
  echo "Step 1: Stopping $SERVICE_NAME safely..."
  if systemctl is-active --quiet "$SERVICE_NAME" 2>/dev/null; then
    systemctl stop "$SERVICE_NAME"
    echo "✓ Service stopped."
  else
    echo "✓ Service was not running."
  fi

  echo ""
  echo "Step 2: Fetching latest updates from GitHub..."
  cd "$APP_DIR"

  if [ -d "$APP_DIR/.git" ]; then
    local old_rev new_rev
    old_rev=$(git rev-parse --short HEAD 2>/dev/null || echo "unknown")
    git remote set-url origin "$REPO_URL" 2>/dev/null || git remote add origin "$REPO_URL"
    git fetch origin "$REPO_BRANCH"
    git reset --hard "origin/$REPO_BRANCH"
    new_rev=$(git rev-parse --short HEAD 2>/dev/null || echo "unknown")
    echo "✓ Updated repository: $old_rev -> $new_rev (database, .env, and storage preserved)."
  else
    echo "  No .git metadata found in $APP_DIR — syncing from GitHub..."
    local tmp_dir="/tmp/cloudnest-update-$$"
    rm -rf "$tmp_dir"
    git clone --branch "$REPO_BRANCH" --depth 1 "$REPO_URL" "$tmp_dir"
    cp -a "$tmp_dir/.git" "$APP_DIR/"
    git -C "$APP_DIR" reset --hard "origin/$REPO_BRANCH"
    rm -rf "$tmp_dir"
    echo "✓ Synced $APP_DIR with GitHub ($REPO_BRANCH) while preserving runtime data."
  fi

  echo ""
  echo "Step 3: Updating Production Dependencies..."
  "$NPM_BIN" install --omit=dev

  echo ""
  echo "Step 4: Restarting $SERVICE_NAME..."
  systemctl daemon-reload
  systemctl restart "$SERVICE_NAME"

  check_service_status
}

# ─── 3. CLEAN UNINSTALL ──────────────────────────────────────────
do_uninstall() {
  echo "============================================================="
  echo " 🗑️  CloudNest Complete Uninstaller"
  echo "============================================================="

  if [ "$FORCE" = false ]; then
    echo ""
    echo "⚠️  WARNING: This operation will permanently remove:"
    echo "   - Systemd background service ($SERVICE_NAME)"
    echo "   - Application directory ($APP_DIR)"
    echo "   - Storage & uploaded files ($STORAGE_BASE_DIR)"
    echo "   - SQLite database, sessions, and settings"
    echo "   - Environment configurations (.env)"
    echo ""
    read -r -p "Are you sure you want to completely uninstall CloudNest? [y/N]: " response
    case "$response" in
      [yY][eE][sS]|[yY])
        echo "Proceeding with complete uninstallation..."
        ;;
      *)
        echo "❌ Uninstallation aborted by user."
        exit 0
        ;;
    esac
  fi

  echo ""
  echo "Step 1: Stopping and disabling $SERVICE_NAME..."
  if systemctl is-active --quiet "$SERVICE_NAME" 2>/dev/null; then
    systemctl stop "$SERVICE_NAME"
    echo "✓ Service stopped."
  else
    echo "✓ Service was not running."
  fi

  if systemctl is-enabled --quiet "$SERVICE_NAME" 2>/dev/null; then
    systemctl disable "$SERVICE_NAME"
    echo "✓ Service disabled from boot."
  fi

  echo ""
  echo "Step 2: Removing Systemd service configuration..."
  if [ -f "$SERVICE_FILE" ]; then
    rm -f "$SERVICE_FILE"
    systemctl daemon-reload
    systemctl reset-failed 2>/dev/null || true
    echo "✓ Removed $SERVICE_FILE and reloaded systemd daemon."
  else
    echo "✓ No systemd service file found at $SERVICE_FILE."
  fi

  echo ""
  echo "Step 3: Checking for lingering CloudNest Node processes..."
  pkill -f "cloudnest/server/index.js" 2>/dev/null || true
  pkill -f "/opt/cloudnest" 2>/dev/null || true
  echo "✓ Lingering processes terminated."

  echo ""
  echo "Step 4: Removing Application directory ($APP_DIR)..."
  if [ -d "$APP_DIR" ]; then
    rm -rf "$APP_DIR"
    echo "✓ Removed $APP_DIR (including node_modules, configs, and source files)."
  else
    echo "✓ $APP_DIR does not exist."
  fi

  echo ""
  echo "Step 5: Removing Storage & Data directory ($STORAGE_BASE_DIR)..."
  if [ -d "$STORAGE_BASE_DIR" ]; then
    rm -rf "$STORAGE_BASE_DIR"
    echo "✓ Removed $STORAGE_BASE_DIR (including all uploaded files, chunks, and data)."
  else
    echo "✓ $STORAGE_BASE_DIR does not exist."
  fi

  if [ -d "$SCRIPT_DIR" ] && [ "$(realpath "$SCRIPT_DIR")" != "$(realpath "$APP_DIR" 2>/dev/null || echo "")" ]; then
    echo ""
    echo "Step 6: Cleaning local runtime artifacts from source directory..."
    rm -f "$SCRIPT_DIR/cloudnest.db"* 2>/dev/null || true
    rm -f "$SCRIPT_DIR/.env" 2>/dev/null || true
    rm -rf "$SCRIPT_DIR/.chunks" 2>/dev/null || true
    rm -rf "$SCRIPT_DIR/temp" 2>/dev/null || true
    rm -rf "$SCRIPT_DIR/logs" 2>/dev/null || true
    rm -rf "$SCRIPT_DIR/mock_storage" 2>/dev/null || true
    echo "✓ Cleaned local db, env, chunks, logs, and mock storage artifacts."
  fi

  echo ""
  echo "============================================================="
  echo " ✅ CloudNest has been completely and cleanly uninstalled!"
  echo "============================================================="
  echo " - Systemd Service : REMOVED"
  echo " - App Files       : REMOVED"
  echo " - Database & Env  : REMOVED"
  echo " - Storage Data    : REMOVED"
  echo "============================================================="
}

# ─── Interactive Menu (when no CLI action is provided) ───────────
show_menu() {
  echo "============================================================="
  echo " ☁️  CloudNest Deployment Manager (Armbian / Linux)"
  echo "============================================================="
  echo "  1) Install   - Setup CloudNest & register systemd service"
  echo "  2) Update    - Pull latest version from GitHub & restart"
  echo "  3) Uninstall - Cleanly remove service, app, db & storage"
  echo "  4) Exit"
  echo "============================================================="
  read -r -p "Select an option [1-4]: " choice
  echo ""

  case "$choice" in
    1) do_install ;;
    2) do_update ;;
    3) do_uninstall ;;
    4) echo "Bye!"; exit 0 ;;
    *)
      echo "❌ Invalid option: $choice"
      exit 1
      ;;
  esac
}

# ─── Entrypoint ──────────────────────────────────────────────────
case "$ACTION" in
  install)   do_install ;;
  update)    do_update ;;
  uninstall) do_uninstall ;;
  "")        show_menu ;;
esac

