# Photo-Note Component Documentation

## Overview

The Photo-Note component is a Vue 3 interactive image annotation tool that allows users to add, view, and manage notes on specific regions of an image. It provides an intuitive interface with drag-to-select functionality and supports different note types (customer vs. internal).

![Photo-Note Component Example](https://i.imgur.com/placeholder.png)

## Features

- **Interactive Image Annotation**: Drag-to-select areas on images to create notes
- **Pin-Based Annotation System**: Visual markers with different styles for customer and internal notes
- **Real-time Note Creation**: Floating input form for adding notes
- **Tooltip Display**: Hover over pins to see note details and author information
- **Note Filtering**: Filter notes by type (customer/internal)
- **Responsive Design**: Maintains annotation positions across different screen sizes
- **Loading States**: Skeleton screens during image loading
- **Error Handling**: Graceful fallbacks for image loading failures
- **Author Attribution**: Track who created each annotation
- **Type-Safe**: Built with TypeScript for robust type checking

## Components

### PhotoNote

The main component that provides the interactive image annotation functionality. It handles image loading, selection creation, note management, and user interactions.

### NotePin

A customizable pin component used to mark the annotation points on the image. It displays numerical labels and supports both customer and internal styling variations.

- **Props**:
  - `label`: String/Number (required) - The label to display on the pin
  - `isCustomer`: Boolean (default: true) - Whether the pin represents a customer note or internal note
  - `status`: String (default: 'confirmed') - The status of the note (can be 'confirmed' or 'pending')

## Installation

```bash
npm install @cubicasa/cc-photo-note
# or
yarn add @cubicasa/cc-photo-note
```

## Basic Usage

```vue
<template>
  <photo-note
    :image-url="imageUrl"
    :notes="notes"
    :author="currentUser"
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
const currentUser = ref({
  userId: 'user123',
  name: 'John Doe',
  email: 'john@example.com'
})

const handleNoteSubmit = (newNotes) => {
  notes.value = newNotes
}

const handleNoteCancel = () => {
  console.log('Note creation cancelled')
}

const handleNoteClick = (index) => {
  console.log('Clicked note:', index)
}
</script>
```

## Advanced Usage

```vue
<template>
  <div class="controls">
    <el-switch v-model="selectionDisabled" active-text="Disable Selection" />
    <el-switch v-model="isCustomer" active-text="Customer Notes" inactive-text="Internal Notes" />
    <el-switch v-model="showPins" active-text="Show Pins" />
    <el-select v-model="visibleTypes" multiple placeholder="Visible note types">
      <el-option label="Customer Notes" value="customer" />
      <el-option label="Internal Notes" value="internal" />
    </el-select>
  </div>
  
  <photo-note
    ref="photoNoteRef"
    :image-url="imageUrl"
    :notes="notes"
    :author="currentUser"
    :selected-note="selectedNote"
    :edit-mode="editMode"
    :selection-disabled="selectionDisabled"
    :is-customer="isCustomer"
    :show-pins="showPins"
    :visible-types="visibleTypes"
    @submit="handleNoteSubmit"
    @cancel="handleNoteCancel"
    @box-click="handleNoteClick"
  />
  
  <div class="note-actions" v-if="selectedNote !== null">
    <el-button @click="editSelectedNote">Edit</el-button>
    <el-button type="danger" @click="deleteSelectedNote">Delete</el-button>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import PhotoNote from '@cubicasa/cc-photo-note';
import '@cubicasa/cc-photo-note/dist/photo-note.css';

const photoNoteRef = ref(null);
const imageUrl = ref('https://example.com/image.jpg');
const notes = ref([]);
const selectedNote = ref(null);
const selectionDisabled = ref(false);
const isCustomer = ref(true);
const showPins = ref(true);
const visibleTypes = ref(['customer', 'internal']);
const editMode = ref({
  isEditing: false,
  initialText: ''
});

const currentUser = ref({
  userId: 'user123',
  name: 'John Doe',
  email: 'john@example.com'
});

const handleNoteSubmit = (newNotes) => {
  if (editMode.value.isEditing) {
    // Handle edit mode - newNotes is the updated text
    notes.value[selectedNote.value].text = newNotes;
    editMode.value.isEditing = false;
    editMode.value.initialText = '';
  } else {
    // Handle new note creation
    notes.value = newNotes;
  }
  selectedNote.value = null;
};

const handleNoteCancel = () => {
  editMode.value.isEditing = false;
  editMode.value.initialText = '';
  selectedNote.value = null;
};

const handleNoteClick = (index) => {
  selectedNote.value = index;
};

const editSelectedNote = () => {
  if (selectedNote.value !== null) {
    editMode.value = {
      isEditing: true,
      initialText: notes.value[selectedNote.value].text
    };
  }
};

const deleteSelectedNote = () => {
  if (selectedNote.value !== null) {
    notes.value = notes.value.filter((_, index) => index !== selectedNote.value);
    selectedNote.value = null;
  }
};

// Reset state when changing images
const resetState = () => {
  if (photoNoteRef.value) {
    photoNoteRef.value.resetState();
  }
  selectedNote.value = null;
  editMode.value = {
    isEditing: false,
    initialText: ''
  };
};
</script>
```

## Props Reference

### PhotoNote Props

| Prop | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| imageUrl | String | Yes | - | URL of the image to annotate |
| notes | Array | No | [] | Array of notes to display |
| selectedNote | Number | No | null | Index of selected note |
| author | Object | No | - | Author information (userId, name, email) |
| editMode | Object | No | { isEditing: false, initialText: '' } | Edit mode configuration |
| selectionDisabled | Boolean | No | false | Disable the ability to select areas on the image |
| isCustomer | Boolean | No | true | Determines styling for notes (customer or internal) |
| showPins | Boolean | No | true | Controls visibility of the note pins |
| visibleTypes | Array | No | ['customer', 'internal'] | Controls which note types are visible |

### NotePin Props

| Prop | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| label | String/Number | Yes | - | The label to display on the pin (typically a number) |
| isCustomer | Boolean | No | true | Whether this is a customer note (true) or internal note (false) |
| status | String | No | 'confirmed' | The status of the note ('confirmed' or 'pending') |

## Events

| Event | Payload | Description |
|-------|---------|-------------|
| submit | Array or String | Emitted when notes are submitted (Array for new notes, String for edited note text) |
| cancel | - | Emitted when annotation is cancelled |
| box-click | Number | Emitted when a note box is clicked (returns the note index) |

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
  author?: {        // Optional author information
    userId: string;
    name: string;
    email: string;
  };
  created_date: string;
  isPending?: boolean;
  type?: 'customer' | 'internal'; // The type of note (defaults to 'internal' if not specified)
}
```

## Public Methods

The component exposes the following methods via ref:

| Method | Description |
|--------|-------------|
| resetState() | Resets the component's internal state (clears selection, input, etc.) |
| recalculateNotePositions() | Forces recalculation of note positions (useful after layout changes) |

## Styling Customization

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

### Pin Styling

The NotePin component has specific styling for customer and internal notes:

- **Customer Pins**: Use a teal-blue gradient (default)
- **Internal Pins**: Use a dark background
- **Pending Status**: Can display a yellow background to indicate pending notes

## User Interaction Flow

1. **Selection**: User clicks and drags on the image to create a selection box
2. **Input**: After releasing the mouse, a floating input form appears
3. **Submission**: User enters text and submits the note
4. **Display**: The note appears as a pin on the image
5. **Hover**: Hovering over a pin shows a tooltip with note details
6. **Click**: Clicking a pin emits an event for external handling (edit/delete)
7. **Editing**: When in edit mode, the original selection is highlighted and text can be modified

## Dependencies

- Vue 3.x
- Element Plus 2.x
- @element-plus/icons-vue 2.x

## Best Practices

1. **Maintain Note Positions**: Store note positions as relative values (0-1) rather than absolute pixels
2. **Handle Image Changes**: Call `resetState()` when changing images to avoid UI glitches
3. **Manage State Externally**: Keep note state in your parent component for persistence
4. **Type Checking**: Use TypeScript interfaces for better type safety
5. **Filter Notes Appropriately**: Use the `visibleTypes` prop to show/hide different note types based on user preferences
6. **Author Attribution**: Always provide author information for better tracking and accountability
7. **Pin Status**: Use the `isPending` property to visually indicate notes that are still being processed

## Responsive Behavior

The component is designed to be responsive across different screen sizes:

- **Tooltips**: Tooltips automatically adjust position when near screen edges
- **Pins**: Pin positions are preserved when the image is resized
- **Mobile**: Touch-friendly interactions for mobile devices

## Troubleshooting

### Common Issues

1. **Notes Not Appearing**:
   - Ensure the `notes` array is properly formatted
   - Check that `showPins` is set to `true`
   - Verify that the note's type is included in `visibleTypes`

2. **Selection Not Working**:
   - Check that `selectionDisabled` is set to `false`
   - Ensure the image has properly loaded

3. **Pin Position Issues**:
   - Call `recalculateNotePositions()` after layout changes
   - Verify that note dimensions are within the 0-1 range

4. **TypeScript Errors**:
   - Add `@ts-nocheck` to your component file or
   - Use type assertions for complex objects

## Version History

| Version | Changes |
|---------|---------|
| 1.0.35 | Current version |
| 1.0.28 | Improved note number handling, enhanced pin display, improved filtering |
| 1.0.27 | Fixed TypeScript typings, improved tooltip display |
| 1.0.26 | Added selection disabling, improved NotePin component |
| 1.0.25 | Added support for different pin types |
| 1.0.23 | Fixed styling issues with note pins |
| 1.0.22 | Initial stable release |

## Support

For support, please contact the CubicCasa development team or create an issue in the GitHub repository: https://github.com/cubicasa/cc-photo-note/issues 