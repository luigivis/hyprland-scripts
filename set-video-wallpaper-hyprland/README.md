# Set Video Wallpaper Hyprland

Set video wallpapers on Hyprland monitors using mpvpaper.

## Features

- Support for multiple monitors
- Seamless video looping
- Easy to use CLI
- Auto-restart on boot (optional)

## Installation

```bash
chmod +x set-video-wallpaper
cp set-video-wallpaper /usr/local/bin/
```

## Usage

```bash
# Set video on all monitors
set-video-wallpaper /path/to/video.mp4

# Primary monitor only
set-video-wallpaper -p /path/to/video.mp4

# Secondary monitor only
set-video-wallpaper -s /path/to/video.mp4

# Stop all video wallpapers
set-video-wallpaper --kill
```

## Requirements

- Hyprland
- mpvpaper
- mpv

## Auto-start on Boot

Add to your Hyprland config (`~/.config/hypr/config`):

```bash
exec-once = set-video-wallpaper /path/to/your/video.mp4
```
