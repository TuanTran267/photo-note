# Beta Release Guide

## Version 1.0.38-beta.7

This is a beta release of the `@cubicasa/cc-photo-note` package. 

### What's New in This Beta

#### Grid Overlay Feature
- Added `showGrid` prop to toggle a visual grid overlay on the image
- Grid uses a repeating pattern (grid.png) to help with alignment and precision
- Grid is non-interactive (`pointer-events: none`) and does not interfere with note creation
- Grid appears with 50% opacity for optimal visibility
- Added demo toggle control for easy testing
- Perfect for precise annotation placement and alignment

#### Demo Improvements
- Updated demo images to use Picsum Photos for more realistic testing
- Better visual representation of the component with real photos
- Improved demo experience with varied image dimensions

#### Smart Image Sizing
- Added intelligent portrait/landscape image detection
- Portrait images (height > width): automatically sized to `height: 100%` and `width: auto`
- Landscape images (width > height): automatically sized to `width: 100%` and `height: auto`
- Images intelligently fit within container while maintaining aspect ratio
- Perfect for containers with fixed dimensions (e.g., 500px × 500px)
- Styles centralized in `index.scss` for better maintainability

### Installation

To install the beta version:

```bash
npm install @cubicasa/cc-photo-note@beta
```

Or with yarn:

```bash
yarn add @cubicasa/cc-photo-note@beta
```

### Usage

The beta version maintains the same API as the stable version. Refer to the main README.md for usage instructions.

### Publishing Beta Version

To publish a new beta version:

1. Update the version in `package.json` to include `-beta.X` suffix
2. Build the package: `npm run build`
3. Publish with beta tag: `npm run publish-beta`

### Beta Version Naming Convention

- `1.0.38-beta.0` - First beta release
- `1.0.38-beta.1` - Second beta release (current)
- `1.0.38` - Stable release

### Feedback

Please report any issues or feedback for the beta version through the GitHub issues page.

### Upgrade to Stable

Once the stable version is released, you can upgrade by:

```bash
npm install @cubicasa/cc-photo-note@latest
```

### Notes

- Beta versions are published with the `beta` tag
- They won't be installed by default with `npm install @cubicasa/cc-photo-note`
- Beta versions may contain experimental features or bug fixes 