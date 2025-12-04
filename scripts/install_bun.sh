#!/bin/bash

set -e  # Exit on error

# 1. Install Bun using alternative method (direct GitHub download)
echo "📦 Starting Bun installation..."

# Detect OS and architecture
OS="$(uname -s)"
ARCH="$(uname -m)"

case "$OS" in
  Linux*)
    case "$ARCH" in
      x86_64) TARGET="linux-x64" ;;
      aarch64|arm64) TARGET="linux-aarch64" ;;
      *) echo "❌ Unsupported architecture: $ARCH"; exit 1 ;;
    esac
    ;;
  Darwin*)
    case "$ARCH" in
      x86_64) TARGET="darwin-x64" ;;
      arm64) TARGET="darwin-aarch64" ;;
      *) echo "❌ Unsupported architecture: $ARCH"; exit 1 ;;
    esac
    ;;
  *)
    echo "❌ Unsupported OS: $OS"
    exit 1
    ;;
esac

echo "🖥️  Detected: $OS ($ARCH) → $TARGET"

# Use direct download method (official installer is unreliable)
echo "📥 Using direct download method..."

BUN_INSTALL="${BUN_INSTALL:-$HOME/.bun}"
BIN_DIR="$BUN_INSTALL/bin"

# Create directories
mkdir -p "$BIN_DIR"

# Get latest version
echo "🔍 Fetching latest Bun version..."
LATEST_VERSION=$(curl -fsSL https://api.github.com/repos/oven-sh/bun/releases/latest | grep '"tag_name"' | sed -E 's/.*"bun-v([^"]+)".*/\1/')

if [ -z "$LATEST_VERSION" ]; then
  echo "❌ Failed to fetch latest Bun version"
  exit 1
fi

echo "📥 Downloading Bun v$LATEST_VERSION for $TARGET..."

# Download and extract
DOWNLOAD_URL="https://github.com/oven-sh/bun/releases/download/bun-v${LATEST_VERSION}/bun-${TARGET}.zip"

if curl -fsSL "$DOWNLOAD_URL" -o /tmp/bun.zip; then
  echo "📦 Extracting Bun..."
  unzip -q -o /tmp/bun.zip -d /tmp/
  mv "/tmp/bun-${TARGET}/bun" "$BIN_DIR/bun"
  chmod +x "$BIN_DIR/bun"
  rm -rf /tmp/bun.zip "/tmp/bun-${TARGET}"
  echo "✅ Bun installed successfully via direct download"
else
  echo "❌ Failed to download Bun from GitHub"
  exit 1
fi

# 2. Define environment variables
BUN_INSTALL="$HOME/.bun"

# 3. Define shell configuration files and their respective bun configurations
declare -A SHELL_CONFIGS=(
  ["$HOME/.zshrc"]="\n# bun\nexport BUN_INSTALL=\"$HOME/.bun\"\nexport PATH=\"$BUN_INSTALL/bin:\$PATH\""
  ["$HOME/.bashrc"]="\n# bun\nexport BUN_INSTALL=\"$HOME/.bun\"\nexport PATH=\"$BUN_INSTALL/bin:\$PATH\""
  ["$HOME/.bash_profile"]="\n# bun\nexport BUN_INSTALL=\"$HOME/.bun\"\nexport PATH=\"$BUN_INSTALL/bin:\$PATH\""
  ["$HOME/.profile"]="\n# bun\nexport BUN_INSTALL=\"$HOME/.bun\"\nexport PATH=\"$BUN_INSTALL/bin:\$PATH\""
  ["$HOME/.config/fish/config.fish"]="\n# bun\nset -gx BUN_INSTALL \"$HOME/.bun\"\nset -gx PATH \"$BUN_INSTALL/bin\" \$PATH"
)

# 4. Add bun configuration to all existing shell config files
echo "🔧 Adding Bun to your shell profiles..."

for config_file in "${!SHELL_CONFIGS[@]}"; do
  if [ -f "$config_file" ]; then
    if ! grep -q "BUN_INSTALL" "$config_file"; then
      echo "  Adding to $(basename "$config_file")..."
      echo -e "${SHELL_CONFIGS[$config_file]}" >> "$config_file"
    else
      echo "  Bun configuration already exists in $(basename "$config_file")."
    fi
  else
    echo "  $(basename "$config_file") not found, skipping..."
  fi
done

# 5. Create .profile if it doesn't exist (fallback for minimal systems)
if [ ! -f "$HOME/.profile" ]; then
  echo "  Creating $HOME/.profile as fallback..."
  echo -e "${SHELL_CONFIGS["$HOME/.profile"]}" > "$HOME/.profile"
fi

# 6. Export PATH for current session
export PATH="$BUN_INSTALL/bin:$PATH"

echo "✅ Bun configuration added to all available shell profiles."

# 6.5. Set up shell completions
echo ""
echo "🔧 Setting up shell completions..."

# Set up Zsh completions
if [ -f "$HOME/.zshrc" ]; then
  echo "  Setting up Zsh completions..."
  
  # Generate bash completions first (for bash compatibility)
  if [ -x "$BIN_DIR/bun" ]; then
    "$BIN_DIR/bun" completions > "$BUN_INSTALL/_bun_bash" 2>/dev/null || true
  fi
  
  # Create a Zsh-native completion wrapper that reads package.json scripts
  cat > "$BUN_INSTALL/_bun" << 'ZSHEOF'
#compdef bun

_bun_scripts() {
  local -a scripts
  if [[ -f package.json ]]; then
    # Extract script names from package.json
    scripts=(${(f)"$(node -pe "try { const p = require('./package.json'); Object.keys(p.scripts || {}).join('\n') } catch(e) { '' }" 2>/dev/null)"})
    if [[ ${#scripts[@]} -gt 0 ]]; then
      _describe 'script' scripts
    fi
  fi
}

_bun() {
  local context state state_descr line
  typeset -A opt_args

  _arguments -C \
    '1: :->command' \
    '*::arg:->args'

  case $state in
    command)
      _values 'bun command' \
        'run[Run a package.json script or file]' \
        'dev[Start development server]' \
        'install[Install dependencies]' \
        'add[Add a dependency]' \
        'remove[Remove a dependency]' \
        'update[Update dependencies]' \
        'link[Link a package]' \
        'unlink[Unlink a package]' \
        'build[Build project]' \
        'test[Run tests]' \
        'create[Create a new project]' \
        'init[Initialize a new project]' \
        'upgrade[Upgrade bun]' \
        'completions[Generate completions]'
      ;;
    args)
      case $line[1] in
        run)
          _bun_scripts
          ;;
        add|remove|update)
          _message 'package name'
          ;;
        *)
          _files
          ;;
      esac
      ;;
  esac
}

_bun "$@"
ZSHEOF

  # Add completions to .zshrc if not already present
  if ! grep -q "bun completions" "$HOME/.zshrc"; then
    echo "" >> "$HOME/.zshrc"
    echo "# bun completions" >> "$HOME/.zshrc"
    echo "fpath=(\"$BUN_INSTALL\" \$fpath)" >> "$HOME/.zshrc"
    echo "autoload -Uz compinit && compinit" >> "$HOME/.zshrc"
    echo "  ✅ Added Zsh completions to .zshrc"
  else
    echo "  ✔️  Zsh completions already configured"
  fi
  
  echo "  ✅ Created Zsh-native completion file"
fi

# Set up Bash completions
if [ -f "$HOME/.bashrc" ]; then
  echo "  Setting up Bash completions..."
  
  # Add completions to .bashrc if not already present
  if ! grep -q "bun completions" "$HOME/.bashrc"; then
    echo "" >> "$HOME/.bashrc"
    echo "# bun completions" >> "$HOME/.bashrc"
    echo "[ -s \"$HOME/.bun/_bun\" ] && source \"$HOME/.bun/_bun\"" >> "$HOME/.bashrc"
    echo "  ✅ Added Bash completions to .bashrc"
  else
    echo "  ✔️  Bash completions already configured"
  fi
fi

echo "✅ Shell completions configured."

# 7. Verify installation
echo ""
echo "� Veruifying installation..."
if command -v bun >/dev/null 2>&1; then
  echo "✅ Bun is now available in PATH: $(which bun)"
  echo "📋 Bun version: $(bun --version)"
else
  echo "⚠️  Bun not found in current PATH. Please restart your terminal or run:"
  echo "    export PATH=\"$BUN_INSTALL/bin:\$PATH\""
fi

# 8. Provide final instructions
echo ""
echo "🎉 Bun installation complete!"
echo "To get started:"
echo "  1. Restart your terminal, or"
echo "  2. Run: source ~/.profile (or your shell's config file)"
echo "  3. Test with: bun --help"
