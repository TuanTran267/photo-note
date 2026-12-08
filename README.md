# @cubicasa/cc-photo-note

A Vue 3 component for adding interactive annotations to images. This component provides a beautiful and intuitive interface for creating, viewing, and managing notes on specific regions of an image.

## Features

- Interactive image annotation with drag-to-select functionality
- **Support for non-image content (e.g. SVG floor plans)** via a default slot, with the same annotation experience as images
- Real-time note creation with floating input form (fixed width: 264px)
- Visual pin markers for each annotation with different styles (customer and internal)
- Ability to enable or disable selection functionality
- Ability to filter notes by type (customer or internal)
- **Grid overlay for precise alignment** (toggleable with `showGrid` prop)
- **Smart portrait/landscape image sizing** - automatically adapts to image or slot content orientation
- Hover tooltips showing note details and author information
- Support for multiple annotations per image
- Responsive design that maintains annotation positions
- Loading states with skeleton screens
- Error handling for image loading
- Author attribution for annotations
- Built with Element Plus for consistent UI
- TypeScript support with comprehensive type definitions
- CSS customization through variables
- Keyboard shortcuts support (Enter to submit)

## Changelog

### Unreleased
- **Type definitions are now published** with the package (previously `types` pointed at a file that was never shipped) and describe the real note shape (`dimensions` object), props, events and exposed methods
- Fixed the wrong note being highlighted when `visibleTypes` filters notes
- Editing a note no longer emits an empty text; the edit text is now trimmed. The `submit` payload shapes are unchanged and now documented

### v1.1.0
- **Support for non-image slot content** - when `imageUrl` is omitted, the component renders a default slot instead, so you can pass arbitrary markup (e.g. an inline SVG floor plan) and still get drag-to-select annotations
- **Orientation detection for slot content** - since slotted content (unlike `<img>`) has no `naturalWidth`/`naturalHeight`, orientation now falls back to an SVG `viewBox`, a nested `<img>`, or the rendered bounding box, in that order
- Slot content (and images) now fill the container width instead of shrink-wrapping, keeping annotation coordinates aligned with the rendered content
- Added `maxHeight` prop to cap the rendered height of the image/slot content
- Bumped **element-plus** to **^2.13.1** and aligned **@element-plus/icons-vue** at **^2.x.x**

### v1.0.39
- **Added grid overlay feature** - Toggle visual grid for precise annotation alignment
- **Smart image sizing** - Automatic portrait/landscape detection and sizing
  - Portrait images (height > width): sized to `height: 100%` with `width: auto`
  - Landscape images (width > height): sized to `width: 100%` with `height: auto`
  - Images intelligently fit within containers while maintaining aspect ratio
- Added `showGrid` prop to control grid overlay visibility
- Improved demo with Picsum Photos for realistic testing
- Enhanced image rendering with orientation-aware styling
- Centralized image styles in `index.scss` for better maintainability

### v1.0.28
- Improved note number handling during edit mode
- Enhanced pin display to show the correct note type during editing
- Improved note filtering to handle edge cases when editing filtered notes
- Added visual indicators for notes shown despite filtering
- Enhanced tooltip messages to explain filtered note visibility
- Added `visibleTypes` property to filter notes by type (customer/internal)
- Updated demo with filtering controls
- Added `showPins` property to control visibility of note pins
- Fixed edge cases with pin positioning

### v1.0.27
- Fixed TypeScript typings in PhotoNote component
- Improved tooltip display with conditional author rendering
- Enhanced error handling for input focus
- Applied type assertions to resolve compiler errors

### v1.0.26
- Added support for disabling selection functionality
- Improved NotePin component with customer/internal styles
- Added `isCustomer` prop to control note styling
- Updated demo with switch controls

### v1.0.25
- Added support for different pin types (production and customer)
- Updated NotePin component with new type prop
- Improved styling for different pin types

### v1.0.23
- Fixed styling issues with note pins
- Improved tooltip positioning

### v1.0.22
- Initial stable release
- Basic annotation functionality
- Support for multiple notes
- Author attribution
- Loading states and error handling

## Installation

```bash
npm install @cubicasa/cc-photo-note
# or
yarn add @cubicasa/cc-photo-note
```

## Beta Version

To try out the latest features before they're released, you can install the beta version:

```bash
npm install @cubicasa/cc-photo-note@beta
# or
yarn add @cubicasa/cc-photo-note@beta
```

Beta versions include the latest improvements and bug fixes but may contain experimental features. See [BETA-RELEASE.md](./BETA-RELEASE.md) for more information about the current beta version.

## Usage

```vue
<template>
  <photo-note
    :image-url="imageUrl"
    :notes="notes"
    :author="currentUser"
    :selected-note="selectedNote"
    :edit-mode="editMode"
    :selection-disabled="selectionDisabled"
    :is-customer="isCustomer"
    :show-pins="showPins"
    :show-grid="showGrid"
    :visible-types="visibleTypes"
    @submit="handleNoteSubmit"
    @cancel="handleNoteCancel"
    @box-click="handleNoteClick"
  />
</template>

<script setup>
import { ref } from 'vue';
import PhotoNote from '@cubicasa/cc-photo-note';
import '@cubicasa/cc-photo-note/dist/photo-note.css';

const imageUrl = ref('https://example.com/image.jpg')
const notes = ref([])
const selectedNote = ref(null)
const selectionDisabled = ref(false) // Control whether selection is enabled
const isCustomer = ref(true) // Control whether notes are customer or internal
const showPins = ref(true) // Control visibility of note pins
const showGrid = ref(false) // Toggle grid overlay for alignment
const visibleTypes = ref(['customer', 'internal']) // Control which note types are visible
const editMode = ref({
  isEditing: false,
  initialText: ''
})
const currentUser = ref({
  userId: 'user123',
  name: 'John Doe',
  email: 'john@example.com'
})

const handleNoteSubmit = (newNotes) => {
  console.log('Notes updated:', newNotes)
}

const handleNoteCancel = () => {
  console.log('Note creation cancelled')
}

const handleNoteClick = (index) => {
  console.log('Clicked note:', index)
}
</script>
```

### Using Slot Content (e.g. SVG floor plans)

If your content isn't a simple image URL - for example an inline SVG floor plan - omit `imageUrl` and pass the content into the default slot instead. Annotation, orientation detection, and grid overlay all work the same way as with images:

```vue
<template>
  <photo-note
    :notes="notes"
    :author="currentUser"
    :selected-note="selectedNote"
    @submit="handleNoteSubmit"
  >
    <svg viewBox="0 0 1200 800" width="100%" height="100%">
      <!-- floor plan markup -->
    </svg>
  </photo-note>
</template>
```

### TypeScript Notes

When using TypeScript with this component, you may encounter type errors in complex Vue templates. You can add the `@ts-nocheck` directive at the top of your component files using PhotoNote to suppress these errors:

```vue
<script setup lang="ts">
// @ts-nocheck - disable TypeScript checking for this file
import { ref } from 'vue';
import PhotoNote from '@cubicasa/cc-photo-note';
// ... rest of your code
</script>
```

Alternatively, you can use type assertions for specific properties that cause type errors:

```typescript
const photoNoteRef = ref() as any; // When TypeScript can't infer complex component types
```

## Props

| Prop | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| imageUrl | String | No | - | URL of the image to annotate. Omit it to render the default slot instead (e.g. for SVG content) |
| notes | Array | No | [] | Array of notes to display |
| selectedNote | Number | No | null | Index of selected note |
| author | Object | No | {} | Author information (userId, name, email) |
| editMode | Object | No | { isEditing: false, initialText: '' } | Edit mode configuration |
| selectionDisabled | Boolean | No | false | Disable the ability to select areas on the image |
| isCustomer | Boolean | No | true | Determines styling for notes (customer or internal) |
| showPins | Boolean | No | true | Controls visibility of the note pins |
| showGrid | Boolean | No | false | Toggle grid overlay for precise alignment |
| visibleTypes | Array | No | ['customer', 'internal'] | Controls which note types are visible |
| maxHeight | Number | No | 500 | Maximum rendered height (px) of the image or slot content |

## Events

| Event | Payload | Description |
|-------|---------|-------------|
| submit | `Note[]` \| `string` | Creating a note: the full notes array with the new note appended. Editing a note (`editMode.isEditing`): only the new, trimmed text — apply it to the note at `selectedNote` yourself. Empty edits are not emitted |
| cancel | - | Emitted when annotation is cancelled |
| box-click | Number | Emitted when a note box is clicked; the index is into the full `notes` array, even when `visibleTypes` filters some out |

```ts
const handleNoteSubmit = (payload: Note[] | string) => {
  if (typeof payload === 'string') {
    notes.value[selectedNote.value!] = { ...notes.value[selectedNote.value!], text: payload };
  } else {
    notes.value = payload;
  }
};
```

Types (`Note`, `Author`, `PhotoNoteProps`, `PhotoNoteSubmitPayload`, …) are exported from the package: `import type { Note } from '@cubicasa/cc-photo-note'`.

## Note Object Structure

```typescript
interface Note {
  dimensions: {
    x: number;      // Horizontal position (0-1)
    y: number;      // Vertical position (0-1)
    width: number;  // Width relative to image (0-1)
    height: number; // Height relative to image (0-1)
  };
  text: string;     // Annotation text
  author: {
    userId: string;
    name: string;
    email: string;
  };
  created_date: string;
  isPending?: boolean;
  type?: 'customer' | 'internal'; // The type of note
  replies?: Array<{
    text: string;
    author: Author;
    created_date: string;
  }>;
}
```

## Styling

The component uses Element Plus for its UI components and can be customized using CSS variables:

```css
:root {
  --photo-note-primary-color: #409EFF;
  --photo-note-border-color: #DCDFE6;
  --photo-note-background-color: #FFFFFF;
  --photo-note-text-color: #303133;
  --photo-note-hover-color: #F5F7FA;
  --photo-note-tooltip-background: #303133;
  --photo-note-tooltip-text: #FFFFFF;
  --photo-note-customer-gradient: linear-gradient(117deg, #1D4357 16.67%, #008674 100%);
  --photo-note-internal-gradient: linear-gradient(117deg, #4A2B8C 16.67%, #845EC2 100%);
}
```

## Dependencies

- **Vue** `^3.0.0` (peer)
- **Element Plus** `^2.x.x` and **@element-plus/icons-vue** `^2.x.x` (peers). The package also depends on **element-plus** `^2.13.1` and **@element-plus/icons-vue** `^2.x.x`, so they are installed with the package; keep your app on Element Plus 2.x for compatibility.

## Development

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build package
npm run build

# Publish package (requires GitHub authentication)
npm run publish-package
```

## License

UNLICENSED - This package is private and restricted to Cubicasa use only.

## Contributing

This package is maintained by Cubicasa. For any issues or feature requests, please create an issue in the GitHub repository.

## Support

For support, please contact the Cubicasa development team or create an issue in the GitHub repository.

## Note Filtering

The component includes smart filtering that handles edge cases:

- When a note is being edited, it remains visible even if it would be filtered out by type
- Notes that are shown despite filtering are visually indicated with a dashed orange border
- Tooltips display additional information for notes that would normally be filtered out
- The correct note number is displayed when editing existing notes
- The component preserves the note's original appearance (customer/internal style) during editing
- The original indexing and order of notes is maintained regardless of filtering 