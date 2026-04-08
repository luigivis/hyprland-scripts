# Profile Selector

SSH profile manager for switching between different Git configurations.

## Features

- Multiple SSH key profiles (personal, work, etc.)
- Interactive selection menu
- Automatic Git config switching
- GPG signing support
- Persistent storage of custom profiles

## Installation

```bash
npm install -g profile-selector
# Or copy index.js and run with node
```

## Usage

```bash
# Interactive selection
profile-selector

# Select specific profile
profile-selector personal
profile-selector work

# List profiles
profile-selector --list

# Get current SSH key info
profile-selector --get-ssh

# Configure a profile's Git settings
profile-selector --config
```

## Profiles

Default profiles:
- `personal` - Uses `~/.ssh/id_ed25519_personal`
- `work` - Uses `~/.ssh/id_ed25519_work`

Custom profiles can be added via the interactive menu.

## Requirements

- Node.js 18+
- Inquirer (included as dependency)
