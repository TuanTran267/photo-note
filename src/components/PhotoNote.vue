<template>
    <div class="photo-note">
      <div class="image-container" ref="imageContainer">
        <div class="image-wrapper">
          <!-- Loading State -->
          <div v-show="!imageLoaded" class="image-loading">
            <el-skeleton-item variant="image" style="width: 100%; height: 100%" />
            <div class="loading-spinner">
              <el-icon class="is-loading"><Loading /></el-icon>
            </div>
          </div>
  
          <!-- Main Image or Slot Content -->
          <div 
            class="image-interactive-wrapper"
            :class="{ 
              'selection-disabled': props.selectionDisabled,
              'portrait-image': isPortraitImage,
              'landscape-image': !isPortraitImage
            }"
            @mousedown="startSelection"
          >
            <!-- Grid Overlay -->
            <div 
              v-if="showGrid && imageLoaded"
              class="grid-overlay"
            ></div>
            <!-- Render image when imageUrl is provided -->
            <el-image
              v-if="imageUrl"
              :src="imageUrl"
              class="image"
              :style="{ '--max-height': `${props.maxHeight}px` }"
              :class="{ 
                'portrait': isPortraitImage,
                'landscape': !isPortraitImage
              }"
              @load="handleImageLoad"
              @error="handleImageError"
              @dragstart.prevent
            />

            <!-- Render slot content when no imageUrl is provided -->
            <div
              v-else
              class="slot-canvas"
              ref="slotCanvas"
              :style="{ '--max-height': `${props.maxHeight}px` }"
              :class="{
                'portrait': isPortraitImage,
                'landscape': !isPortraitImage
              }"
              @load="handleSlotLoad"
            >
              <!-- Default slot for custom content that can receive notes -->
              <slot class="sample">
                <!-- Fallback content when no slot is provided -->
                <div class="default-canvas">
                  <p>Drop your content here or provide an imageUrl</p>
                </div>
              </slot>
            </div>
          </div>
  
          <!-- Interactive Elements -->
          <!-- Show interactive elements when image is loaded OR when using slot content -->
          <template v-if="imageLoaded || !props.imageUrl">
            <!-- Active Selection Box -->
            <div
              v-if="isSelecting || showInput"
              class="selection-box"
              :class="{ 'selection-at-right-edge': isSelectionAtRightEdge }"
              :style="selectionStyle"
            >
              <transition name="fade-pin">
                <note-pin 
                  v-if="(showTempPin || showInput) && props.showPins"
                  :label="labelNumber"
                  :is-customer="isCustomerPin"
                  :class="{ 
                    'pin-right': isSelectionAtRightEdge && isSelectionSmall, 
                    'pin-bottom': isSelectionAtBottomEdge && isSelectionSmall, 
                    'pin-top': isSelectionAtTopEdge && isSelectionSmall
                  }"
                />
              </transition>
            </div>
  
            <!-- Existing Note Boxes -->
            <div
              v-for="(note, index) in filteredNotes"
              :key="`box-${index}`"
              class="note-box"
              :class="{
                'highlighted': selectedNote === index,
                'tooltip-left-edge': isAtLeftEdge(note),
                'tooltip-right-edge': isAtRightEdge(note),
                'tooltip-top-edge': isAtTopEdge(note),
                'tooltip-bottom-edge': isAtBottomEdge(note),
                'tooltip-top-left': isAtTopEdge(note) && isAtLeftEdge(note),
                'tooltip-top-right': isAtTopEdge(note) && isAtRightEdge(note),
                'tooltip-bottom-left': isAtBottomEdge(note) && isAtLeftEdge(note),
                'tooltip-bottom-right': isAtBottomEdge(note) && isAtRightEdge(note),
                'small-box': isSmallBox(note),
                'zero-size': isSmallBox(note)
              }"
              :style="boxStyle(note)"
              @click.stop="handleBoxClick(index)"
              @mouseenter="handleNoteHover(index)"
              v-show="props.showPins"
            >
              <div class="photo-note-tooltip">
                <div class="photo-note-tooltip-content">
                  <div v-if="isFilteredOverride(note)">
                    {{ note.type === 'customer' ? 'Customer' : 'Internal' }} note (shown because it's selected)
                  </div>
                  <div class="tooltip-author">{{ getAuthorDisplayName(note.author) }}</div>
                  <div class="tooltip-text">{{ note.text }}</div>
                </div>
              </div>
              
              <transition name="fade-pin">
                <note-pin 
                  v-if="props.showPins" 
                  :label="getOriginalIndex(note) + 1" 
                  :is-customer="note.type === 'customer'"
                  :class="{ 
                    'pin-right': isAtRightEdge(note) && isSmallBox(note), 
                    'pin-bottom': isAtBottomEdge(note) && isSmallBox(note),
                    'pin-top': isAtTopEdge(note) && isSmallBox(note)
                  }"
                />
              </transition>
            </div>
  
            <!-- Note Input Form -->
            <div 
              v-if="showInput" 
              v-show="props.showPins"
              class="floating-input-container"
              :style="inputStyle"
              @mousedown.stop
              @click.stop
              @keydown="handleInputKeyDown"
            >
              <el-input
                ref="inputRef"
                v-model="inputText"
                type="textarea"
                :autosize="{ minRows: 1, maxRows: 2}"
                @keydown.enter.prevent="handleSubmit"
                @keydown.esc.stop.prevent="handleCancel"
                @input="checkTextareaHeight"
                placeholder="Type your request ..."
              />
              <transition name="fade">
                <div v-if="hasInputContent" class="floating-input-actions">
                  <el-button 
                    size="small" 
                    @mousedown.stop 
                    @click.stop="handleCancel"
                  >
                    Cancel
                  </el-button>
                  <el-button 
                    size="small" 
                    type="primary" 
                    @mousedown.stop 
                    @click.stop="handleSubmit"
                  >
                    Submit
                  </el-button>
                </div>
              </transition>
            </div>
          </template>
        </div>
      </div>
    </div>
  </template>
  
  <script setup lang="ts">
  import { ref, computed, nextTick, onMounted, onUnmounted, watch, defineAsyncComponent } from "vue";
  import { Loading } from '@element-plus/icons-vue';
  import { ElMessage } from 'element-plus'

  // Import NotePin component using defineAsyncComponent to fix the default export issue
  const NotePin = defineAsyncComponent(() => import('./NotePin.vue'));

  /**
   * TYPE DEFINITIONS
   */
  interface Dimensions {
    x: number;
    y: number;
    width: number;
    height: number;
  }

  interface Note {
    dimensions: Dimensions;
    text: string;
    author?: {
      userId: string;
      name: string;
      email: string;
    };
    created_date: string;
    isPending: boolean;
    type?: 'customer' | 'internal';
  }
  
  /**
   * PROPS DEFINITION
   */
  const props = defineProps({
    imageUrl: {
      type: String,
      required: false
    },
    notes: {
      type: Array as () => Note[],
      default: () => []
    },
    selectedNote: {
      type: Number as () => number | null,
      default: null
    },
    author: {
      type: Object,
      required: false,
      validator: (value: any) => {
        return value && typeof value.userId === 'string' && 
               typeof value.name === 'string' && 
               typeof value.email === 'string';
      }
    },
    editMode: {
      type: Object,
      default: () => ({
        isEditing: false,
        initialText: ''
      })
    },
    selectionDisabled: {
      type: Boolean,
      default: false
    },
    isCustomer: {
      type: Boolean,
      default: true
    },
    showPins: {
      type: Boolean,
      default: true
    },
    visibleTypes: {
      type: Array as () => Array<'customer' | 'internal' | 'all'>,
      default: () => ['customer', 'internal']
    },
    showGrid: {
      type: Boolean,
      default: false
    },
    maxHeight: {
      type: Number,
      default: 500
    }
  });
  
  /**
   * EMITS DEFINITION
   */
  const emit = defineEmits(['submit', 'cancel', 'box-click']);
  
  /**
   * STATE MANAGEMENT
   */
  const imageContainer = ref<HTMLElement | null>(null);
  const inputRef = ref(null);
  // Reference to slot canvas when no image is provided
  const slotCanvas = ref<HTMLElement | null>(null);
  const isSelecting = ref(false);
  const selection = ref({ x: 0, y: 0, width: 0, height: 0 });
  const startPos = ref({ x: 0, y: 0 });
  const showInput = ref(false);
  const inputText = ref("");
  const selectedNote = ref<number | null>(null);
  const imageLoaded = ref(false);
  const isPortraitImage = ref(false); // Track if image is portrait (height > width)
  const hasInputContent = ref(false);
  const showTempPin = ref(false);
  const textareaHeight = ref(0);
  const textareaObserver = ref<MutationObserver | null>(null);
  
  // Initialize notes with the prop value, ensuring it's always an array
  const notes = ref<Note[]>(Array.isArray(props.notes) ? props.notes : []);

  /**
   * Recalculates all note positions based on current image dimensions
   * This is useful when the image size changes or after initial load
   */
  const recalculateNotePositions = () => {
    // Only proceed if image is loaded and we have notes
    if (!imageLoaded.value || !notes.value || !notes.value.length) return;
    
    const imageWrapper = imageContainer.value?.querySelector('.image-wrapper') as HTMLElement | null;
    if (!imageWrapper) return;
    
    // Force a layout recalculation by reading layout properties
    // This will trigger a reflow which ensures all elements have proper dimensions
    const forceReflow = () => {
      const noteBoxes = imageContainer.value?.querySelectorAll('.note-box');
      if (noteBoxes?.length) {
        // Reading these properties forces a reflow
        noteBoxes.forEach(box => {
          // Use proper type assertion for HTMLElement
          const htmlBox = box as HTMLElement;
          // Use a destructuring assignment to avoid redeclaring variables
          void htmlBox.offsetWidth;
          void htmlBox.offsetHeight;
          void htmlBox.getBoundingClientRect();
        });
      }
      
      // Also force reflow on pins
      const notePins = imageContainer.value?.querySelectorAll('.note-pin');
      if (notePins?.length) {
        notePins.forEach(pin => {
          // Use proper type assertion for HTMLElement
          const htmlPin = pin as HTMLElement;
          // Use a destructuring assignment to avoid redeclaring variables
          void htmlPin.offsetWidth;
          void htmlPin.offsetHeight;
          void htmlPin.getBoundingClientRect();
        });
      }
    };
    
    // Trigger a reactivity update to recalculate box positions
    notes.value = [...notes.value];
    
    // Force immediate layout calculation
    forceReflow();
    
    // Then force it again after a small delay to ensure it's applied
    setTimeout(forceReflow, 50);
    
    // If we're in edit mode, also update the selection box position
    if (props.editMode.isEditing && props.selectedNote !== null && notes.value[props.selectedNote]) {
      const note = notes.value[props.selectedNote];
      const wrapperRect = imageWrapper.getBoundingClientRect();
      
      if (note.dimensions) {
        selection.value = {
          x: note.dimensions.x * wrapperRect.width,
          y: note.dimensions.y * wrapperRect.height,
          width: note.dimensions.width * wrapperRect.width,
          height: note.dimensions.height * wrapperRect.height
        };
      }
    }
  };

  // Expose variables for parent component access via ref
  defineExpose({
    showInput,
    showTempPin,
    selection,
    isSelecting,
    recalculateNotePositions,
    
    // Add a reset method that parent components can call
    resetState() {
      showInput.value = false;
      showTempPin.value = false;
      isSelecting.value = false;
      selection.value = { x: 0, y: 0, width: 0, height: 0 };
      inputText.value = "";
      hasInputContent.value = false;
    }
  });
  
  /**
   * COMPUTED PROPERTIES
   */

  /**
   * Computes whether the temporary pin should be a customer or internal pin
   */
  const isCustomerPin = computed(() => {
    if (props.editMode.isEditing && props.selectedNote !== null) {
      const notesArray = Array.isArray(props.notes) ? props.notes : [];
      const selectedNote = notesArray[props.selectedNote];
      if (selectedNote) {
        return selectedNote.type === 'customer';
      }
    }
    return props.isCustomer;
  });
  
  /**
   * Computes the style for the selection box
   */
  const selectionStyle = computed(() => {
    if (!selection.value) return {};
    
    return {
      left: `${selection.value.x}px`,
      top: `${selection.value.y}px`,
      width: `${selection.value.width}px`,
      height: `${selection.value.height}px`,
    };
  });
  
  /**
   * Computes the style for the input box position
   * Works with both image and slot content
   */
  const inputStyle = computed(() => {
    if (!selection.value) return {};
    
    // Get required DOM elements
    const imageWrapper = imageContainer.value?.querySelector('.image-wrapper');
    if (!imageWrapper) return {};
    
    // Get canvas element (either image or slot content)
    const canvasElement = getCanvasElement();
    if (!canvasElement) return {};

    // Get basic measurements
    const wrapperRect = imageWrapper.getBoundingClientRect();
    const canvasRect = canvasElement.getBoundingClientRect();
    const inputWidth = 240; // Fixed width of 240px
    
    // Calculate offsets for centered content (works for both images and slot content)
    const offsetX = canvasRect.left - wrapperRect.left;
    const offsetY = canvasRect.top - wrapperRect.top;
    
    // Initialize position based on selection
    let left = selection.value.x;
    let top = selection.value.y + selection.value.height;
    
    // Define selection properties for readability
    const isSmallWidth = selection.value.width <= 32;
    const isSmallHeight = selection.value.height <= 32;
    const isMultiLineTextarea = textareaHeight.value >= 52;
    const isEditingMode = props.editMode.isEditing;
    
    // --- Handle pin coverage and small selections ---
    if (isSmallWidth && left < selection.value.x + 32) {
      left = selection.value.x + 32;
    }
    
    if (isSmallHeight && top - selection.value.height < selection.value.y + 32) {
      top = selection.value.y + 32;
    }
    
    // --- Handle edge cases ---
    // Right edge handling
    if (isSelectionAtRightEdge.value && isSmallWidth) {
      left = Math.max(offsetX, selection.value.x - inputWidth) - 50;
    }
    
    // Bottom edge handling
    if (isSelectionAtBottomEdge.value && isSmallHeight) {
      top = Math.max(offsetY, selection.value.y - 50) - 50;
    }
    
    // --- Adjust for boundaries ---
    // Prevent horizontal overflow
    if (left + inputWidth > offsetX + canvasRect.width) {
      left = Math.max(offsetX, offsetX + canvasRect.width - inputWidth) - 50;
    }
  
    // If input would go below canvas, place it above the selection instead
    if (top + 50 > offsetY + canvasRect.height) { // Assuming approximate input height of 50px
      top = Math.max(offsetY, selection.value.y - 50);
    }

    // Additional adjustments for edit mode
    if (isEditingMode) {
      // For edit mode, we want to position the input near the selection but not directly on it
      // This ensures the input doesn't cover the note being edited
      
      // If the selection is in the bottom half of the canvas, position above
      if (selection.value.y > canvasRect.height / 2) {
        top = Math.max(offsetY, selection.value.y - 40);
      } else {
        // Otherwise position below
        top = selection.value.y + selection.value.height + 40;
      }
      
      // Adjust horizontal position to center the input near the note
      left = Math.max(offsetX, Math.min(
        selection.value.x + (selection.value.width / 2) - (inputWidth / 2),
        offsetX + canvasRect.width - inputWidth
      ));
    }

    // Adjust top position if textarea has multiple lines
    if (isMultiLineTextarea) {
      top -= 32; // Subtract 32px when textarea has 2 lines
    }
    
    // Return the final style object
    return {
      left: `${left}px`,
      top: `${top}px`,
      width: `${inputWidth}px`,
      minWidth: '240px',
      maxWidth: '240px',
    };
  });
  /**
   * Checks if a note is close to the right edge
   * Works with both image and slot content
   */
  const isAtRightEdge = (note: Note) => {
    const imageWrapper = imageContainer.value?.querySelector('.image-wrapper') as HTMLElement | null;
    if (!imageWrapper || !note.dimensions) return false;
    
    // Get canvas element (either image or slot content)
    const canvasElement = getCanvasElement();
    if (!canvasElement) return false;
    
    const canvasRect = canvasElement.getBoundingClientRect();
    
    // When notes are created, dimensions are normalized to 0-1 range relative to the canvas
    // Calculate the right edge position in pixels
    const rightEdgePosition = (note.dimensions.x + note.dimensions.width) * canvasRect.width;
    
    // Compare against the canvas width (not wrapper width)
    return rightEdgePosition > canvasRect.width - 40;
  };
  
  /**
   * Checks if a note is close to the top edge
   * Works with both image and slot content
   */
  const isAtTopEdge = (note: Note) => {
    const imageWrapper = imageContainer.value?.querySelector('.image-wrapper') as HTMLElement | null;
    if (!imageWrapper || !note.dimensions) return false;
    
    // Get canvas element (either image or slot content)
    const canvasElement = getCanvasElement();
    if (!canvasElement) return false;
    
    const canvasRect = canvasElement.getBoundingClientRect();
    
    const y = note.dimensions.y <= 1 ? note.dimensions.y : note.dimensions.y / canvasRect.height;
    const calculatedY = y * canvasRect.height;
    
    return calculatedY < 80; // If close to top edge
  };
  
  /**
   * Checks if a note is close to the left edge
   * Works with both image and slot content
   */
  const isAtLeftEdge = (note: Note) => {
    const imageWrapper = imageContainer.value?.querySelector('.image-wrapper') as HTMLElement | null;
    if (!imageWrapper || !note.dimensions) return false;
    
    // Get canvas element (either image or slot content)
    const canvasElement = getCanvasElement();
    if (!canvasElement) return false;
    
    const canvasRect = canvasElement.getBoundingClientRect();
    
    const x = note.dimensions.x <= 1 ? note.dimensions.x : note.dimensions.x / canvasRect.width;
    const calculatedX = x * canvasRect.width;
    
    return calculatedX < 120; // If close to left edge
  };
  
  /**
   * Checks if a note is close to the bottom edge
   * Works with both image and slot content
   */
  const isAtBottomEdge = (note: Note) => {
    const imageWrapper = imageContainer.value?.querySelector('.image-wrapper') as HTMLElement | null;
    if (!imageWrapper || !note.dimensions) return false;
    
    // Get canvas element (either image or slot content)
    const canvasElement = getCanvasElement();
    if (!canvasElement) return false;
    
    const canvasRect = canvasElement.getBoundingClientRect();
    
    const y = note.dimensions.y <= 1 ? note.dimensions.y : note.dimensions.y / canvasRect.height;
    const height = note.dimensions.height <= 1 ? note.dimensions.height : note.dimensions.height / canvasRect.height;
    const calculatedY = y * canvasRect.height;
    
    // Check if the note is near the bottom of the canvas
    return (calculatedY + height * canvasRect.height) > (canvasRect.height - 80);
  };
  
  /**
   * Checks if a note box is too small
   * Works with both image and slot content
   */
  const isSmallBox = (note: Note) => {
    const imageWrapper = imageContainer.value?.querySelector('.image-wrapper') as HTMLElement | null;
    if (!imageWrapper || !note.dimensions) return false;
    
    // Get canvas element (either image or slot content)
    const canvasElement = getCanvasElement();
    if (!canvasElement) return false;
    
    const canvasRect = canvasElement.getBoundingClientRect();
    
    // Note dimensions are stored as normalized values (0-1 range) 
    // relative to the canvas (image or slot content), not the wrapper
    const widthInPixels = note.dimensions.width * canvasRect.width;
    const heightInPixels = note.dimensions.height * canvasRect.height;
    
    return widthInPixels < 40 || heightInPixels < 40;
  };
  
  /**
   * Computes the style for existing note boxes
   * Works with both image and slot content
   */
  const boxStyle = (note: Note) => {
    const imageWrapper = imageContainer.value?.querySelector('.image-wrapper') as HTMLElement | null;
    if (!imageWrapper) return {};
    
    const wrapperRect = imageWrapper.getBoundingClientRect();
    
    // Get canvas element (either image or slot content)
    const canvasElement = getCanvasElement();
    if (!canvasElement) return {};
    
    const canvasRect = canvasElement.getBoundingClientRect();

    const dimensions = note.dimensions;
    
    // Add safety check for undefined dimensions
    if (!dimensions) return {};
    
    // Calculate offsets for centered content (works for both images and slot content)
    const offsetX = canvasRect.left - wrapperRect.left;
    const offsetY = canvasRect.top - wrapperRect.top;
    
    // Ensure dimensions are within valid range (0-1)
    // Sometimes dimensions can be stored as absolute pixels instead of relative values
    const x = dimensions.x <= 1 ? dimensions.x : dimensions.x / canvasRect.width;
    const y = dimensions.y <= 1 ? dimensions.y : dimensions.y / canvasRect.height;
    const width = dimensions.width <= 1 ? dimensions.width : dimensions.width / canvasRect.width;
    const height = dimensions.height <= 1 ? dimensions.height : dimensions.height / canvasRect.height;
    
    // Calculate position relative to the canvas (image or slot content)
    const calculatedX = x * canvasRect.width + offsetX;
    const calculatedY = y * canvasRect.height + offsetY;
    
    // Ensure position doesn't start at 0,0 (which suggests an improper calculation)
    const minOffset = 10; // Minimum offset from edge in pixels
    
    // If both x and y are very close to 0, it likely indicates a positioning issue
    const potentialIssue = calculatedX < minOffset && calculatedY < minOffset;
    const correctedX = potentialIssue && notes.value.length > 0 ? minOffset : calculatedX;
    const correctedY = potentialIssue && notes.value.length > 0 ? minOffset : calculatedY;
    
    return {
      left: `${correctedX}px`,
      top: `${correctedY}px`,
      width: `${width * canvasRect.width}px`,
      height: `${height * canvasRect.height}px`
    };
  };
  
  /**
   * Filters notes based on the visibleTypes prop
   */
  const filteredNotes = computed(() => {
    if (!notes.value || !Array.isArray(notes.value)) return [];
    
    // If visibleTypes includes 'all' or has both 'customer' and 'internal', show all notes
    if (props.visibleTypes.includes('all') || 
        (props.visibleTypes.includes('customer') && props.visibleTypes.includes('internal'))) {
      return notes.value;
    }
    
    // If we're editing a note, make sure it's included in the filtered notes
    const isEditingNote = props.editMode.isEditing && 
                          props.selectedNote !== null && 
                          props.selectedNote !== undefined &&
                          notes.value[props.selectedNote] !== undefined;
    
    const filteredNotes = notes.value.filter(note => {
      const noteType = note.type || 'internal'; // Default to internal if not specified
        // Always include the currently selected note when in edit mode
      if (isEditingNote && notes.value.indexOf(note) === props.selectedNote) {
        return true;
      }
      return props.visibleTypes.includes(noteType);
    });
    return filteredNotes;
  });
  
  /**
   * Gets the original index of a note in the full notes array
   */
  const getOriginalIndex = (note) => {
    return notes.value.findIndex(n => n === note);
  };
  
  /**
   * Computes the label number for notes
   */
  const labelNumber = computed(() => {
    if (props.editMode.isEditing && props.selectedNote !== null && props.selectedNote !== undefined) {
      return props.selectedNote + 1;
    } else {
      // Use the full notes array length for new notes, not the filtered notes
      return notes.value && Array.isArray(notes.value) ? notes.value.length + 1 : 1;
    }
  });
  
  /**
   * Checks if a note is only shown because it's being edited (would otherwise be filtered out)
   */
  const isFilteredOverride = (note) => {
    return props.editMode.isEditing && 
           note.type && 
           !props.visibleTypes.includes(note.type) && 
           props.selectedNote !== null &&
           props.selectedNote !== undefined &&
           notes.value &&
           notes.value.indexOf(note) === props.selectedNote;
  };
  
  /**
   * Checks if the current selection is near the right edge
   * Works with both image and slot content
   */
  const isSelectionAtRightEdge = computed(() => {
    if (!selection.value || !imageContainer.value) return false;
    
    // Get canvas element (either image or slot content)
    const canvasElement = getCanvasElement();
    if (!canvasElement) return false;
    
    const canvasRect = canvasElement.getBoundingClientRect();
    const imageWrapper = imageContainer.value.querySelector('.image-wrapper') as HTMLElement;
    if (!imageWrapper) return false;
    
    const wrapperRect = imageWrapper.getBoundingClientRect();
    
    // Calculate the offset between the wrapper and canvas
    const offsetX = canvasRect.left - wrapperRect.left;
    
    // Selection coordinates are relative to the wrapper, not the canvas
    // We need to adjust for the offset to compare against canvas width
    const rightEdgePosition = selection.value.x - offsetX + selection.value.width;
    
    // Now compare against canvas width
    return rightEdgePosition > canvasRect.width - 40;
  });

  /**
   * Checks if the current selection is near the bottom edge
   * Works with both image and slot content
   */
  const isSelectionAtBottomEdge = computed(() => {
    if (!selection.value || !imageContainer.value) return false;
 
    // Get canvas element (either image or slot content)
    const canvasElement = getCanvasElement();
    if (!canvasElement) return false;
    
    const canvasRect = canvasElement.getBoundingClientRect();
    
    // Calculate the bottom edge of the selection
    const selectionBottomEdge = selection.value.y + selection.value.height;
    
    // Check if it's close to the edge of the canvas
    return selectionBottomEdge > canvasRect.height - 40;
  });

  /**
   * Checks if the current selection is near the top edge
   * Works with both image and slot content
   */
  const isSelectionAtTopEdge = computed(() => {
    if (!selection.value || !imageContainer.value) return false;
    
    // Get canvas element (either image or slot content)
    const canvasElement = getCanvasElement();
    if (!canvasElement) return false;
    
    const canvasRect = canvasElement.getBoundingClientRect();
    
    // Calculate the top edge of the selection  
    const selectionTopEdge = selection.value.y;
    
    // Check if it's close to the edge of the canvas
    return selectionTopEdge < 40;
  });
  
  /**
   * Checks if the current selection is small
   * Works with both image and slot content
   */
  const isSelectionSmall = computed(() => {
    if (!selection.value || !imageContainer.value) return false;
    
    // Get canvas element (either image or slot content)
    const canvasElement = getCanvasElement();
    if (!canvasElement) return false;
    
    const canvasRect = canvasElement.getBoundingClientRect();
    const imageWrapper = imageContainer.value.querySelector('.image-wrapper') as HTMLElement;
    if (!imageWrapper) return false;
    
    const wrapperRect = imageWrapper.getBoundingClientRect();
    
    // For consistency with isSmallBox, we should use the same criteria
    // Selection width/height are already in pixels
    return selection.value.width < 40 || selection.value.height < 40;
  });
  
  /**
   * EVENT HANDLERS
   */
  
  /**
   * Initiates the selection process when user starts drawing a box
   */
  const startSelection = (event) => {
    if (!imageContainer.value) return;
    if (props.selectionDisabled) return;
    if (props.editMode.isEditing) return; // Prevent adding new notes while editing

    event.preventDefault();
    isSelecting.value = true;
    selectedNote.value = null;
    showInput.value = false;
    inputText.value = "";

    const rect = imageContainer.value.getBoundingClientRect();
    
    // Get canvas element (either image or slot content)
    const canvasElement = getCanvasElement();
    if (!canvasElement) return;

    const canvasRect = canvasElement.getBoundingClientRect();
    
    // Calculate the offset from the container to the actual canvas (image or slot content)
    // This is crucial for centered content which may have space on the sides
    const offsetLeft = canvasRect.left - rect.left;
    const offsetTop = canvasRect.top - rect.top;
    
    // Calculate the position relative to the actual canvas, not just the container
    // Ensure we clamp the position to be within the canvas boundaries
    const x = Math.min(
      Math.max(event.clientX - canvasRect.left, 0),
      canvasRect.width
    );
    const y = Math.min(
      Math.max(event.clientY - canvasRect.top, 0), 
      canvasRect.height
    );
    
    startPos.value = {
      x: x + offsetLeft,
      y: y + offsetTop
    };

    selection.value = {
      x: startPos.value.x,
      y: startPos.value.y,
      width: 0,
      height: 0
    };

    document.addEventListener("mousemove", updateSelection);
    document.addEventListener("mouseup", endSelection);
  };
  
  /**
   * Updates the selection box as user drags
   */
  const updateSelection = (event) => {
    if (!isSelecting.value || !imageContainer.value) return;
  
    const rect = imageContainer.value.getBoundingClientRect();
    
    // Get canvas element (either image or slot content)
    const canvasElement = getCanvasElement();
    if (!canvasElement) return;
    
    const canvasRect = canvasElement.getBoundingClientRect();
    
    // Calculate the offset from the container to the actual canvas (image or slot content)
    const offsetLeft = canvasRect.left - rect.left;
    const offsetTop = canvasRect.top - rect.top;
    
    // Calculate mouse position relative to the actual canvas, constrained to canvas boundaries
    const x = Math.min(
      Math.max(event.clientX - canvasRect.left, 0),
      canvasRect.width
    );
    const y = Math.min(
      Math.max(event.clientY - canvasRect.top, 0),
      canvasRect.height
    );
    
    const currentX = x + offsetLeft;
    const currentY = y + offsetTop;
    
    // Update the selection box based on the current mouse position and the start position
    // Calculate width and height ensuring selection stays within image boundaries
    const minX = Math.min(currentX, startPos.value.x);
    const minY = Math.min(currentY, startPos.value.y);
    const maxX = Math.max(currentX, startPos.value.x);
    const maxY = Math.max(currentY, startPos.value.y);
    
    // Calculate selection dimensions
    let selectionWidth = maxX - minX;
    let selectionHeight = maxY - minY;
    
    // Enforce a minimum size for better visibility
    // This is especially important for pin placement
    const MIN_SIZE = 10;
    if (selectionWidth < MIN_SIZE && selectionHeight < MIN_SIZE) {
      selectionWidth = MIN_SIZE;
      selectionHeight = MIN_SIZE;
    }
    
    selection.value = {
      x: minX,
      y: minY,
      width: selectionWidth,
      height: selectionHeight
    };
    
    // Final validation to ensure selection stays within canvas boundaries
    // Define the canvas boundaries (works for both image and slot content)
    const minAllowedX = offsetLeft;
    const minAllowedY = offsetTop;
    const maxAllowedX = offsetLeft + canvasRect.width;
    const maxAllowedY = offsetTop + canvasRect.height;
    
    // Adjust x if needed
    if (selection.value.x < minAllowedX) {
      const diff = minAllowedX - selection.value.x;
      selection.value.x = minAllowedX;
      selection.value.width = Math.max(MIN_SIZE, selection.value.width - diff);
    }
    
    // Adjust y if needed
    if (selection.value.y < minAllowedY) {
      const diff = minAllowedY - selection.value.y;
      selection.value.y = minAllowedY;
      selection.value.height = Math.max(MIN_SIZE, selection.value.height - diff);
    }
    
    // Adjust width if selection exceeds image width
    if (selection.value.x + selection.value.width > maxAllowedX) {
      selection.value.width = maxAllowedX - selection.value.x;
    }
    
    // Adjust height if selection exceeds image height
    if (selection.value.y + selection.value.height > maxAllowedY) {
      selection.value.height = maxAllowedY - selection.value.y;
    }
    
    // Ensure we have a minimum selection size
    if (selection.value.width < MIN_SIZE) {
      selection.value.width = MIN_SIZE;
    }
    if (selection.value.height < MIN_SIZE) {
      selection.value.height = MIN_SIZE;
    }
  };
  
  /**
   * Finalizes the selection and shows input form
   */
  const endSelection = () => {
    isSelecting.value = false;
    showInput.value = true;
    showTempPin.value = true;
  
    document.removeEventListener("mousemove", updateSelection);
    document.removeEventListener("mouseup", endSelection);
  
    nextTick(() => {
      (inputRef.value as any)?.focus();
      checkTextareaHeight();
    });
  };
  
  /**
   * Checks the current height of the textarea and sets up observation
   * This function measures the textarea's scrollHeight and sets up
   * a MutationObserver to track height changes caused by the autosize feature
   */
  const checkTextareaHeight = () => {
    if (!inputRef.value) return;
    
    nextTick(() => {
      const input = inputRef.value as any;
      if (!input || !input.$el) return;
      
      const textareaEl = input.$el.querySelector('textarea');
      if (!textareaEl) return;
      
      // Update the current height
      textareaHeight.value = textareaEl.scrollHeight;
      
      // Set up observer if not already initialized
      setupTextareaObserver(textareaEl);
    });
  };
  
  /**
   * Sets up a MutationObserver to track textarea style changes
   * @param textareaEl - The textarea element to observe
   */
  const setupTextareaObserver = (textareaEl: HTMLTextAreaElement) => {
    // Only set up once
    if (textareaObserver.value) return;
    
    // Create observer if browser supports it
    if (window.MutationObserver) {
      textareaObserver.value = new MutationObserver(() => {
        textareaHeight.value = textareaEl.scrollHeight;
      });
      
      // Watch only for style attribute changes
      textareaObserver.value.observe(textareaEl, {
        attributes: true,
        attributeFilter: ['style'],
        subtree: false
      });
    }
  };
  
  /**
   * Sets the pending status for a specific note
   */
  const setPendingStatus = (noteIndex: number, isPending: boolean) => {
    if (Array.isArray(props.notes) && props.notes[noteIndex]) {
      const updatedNotes = [...props.notes];
      updatedNotes[noteIndex] = {
        ...updatedNotes[noteIndex],
        isPending
      };
      emit('submit', updatedNotes);
    }
  };
  
  /**
   * Handles note submission (both new and edited notes)
   */
  const handleSubmit = () => {
    if (props.editMode.isEditing) {
      if (props.selectedNote !== null && Array.isArray(props.notes) && props.notes[props.selectedNote]) {
        // Get the current note being edited
        const currentNote = props.notes[props.selectedNote];
        
        // Simply emit the text - the parent component will handle the update
        // This prevents duplicate notes
        emit('submit', inputText.value);
      } else {
        // Fallback if there's no selected note
        emit('submit', inputText.value);
      }
    } else {
      if (inputText.value.trim() && imageContainer.value) {
        const containerRect = imageContainer.value.getBoundingClientRect();
        
        // Get canvas element (either image or slot content)
        const canvasElement = getCanvasElement();
        
        if (!canvasElement) {
          ElMessage.error('Error: Canvas element not found');
          return;
        }
        
        const canvasRect = canvasElement.getBoundingClientRect();
        
        // Calculate offsets for centered content (works for both images and slot content)
        const offsetX = canvasRect.left - containerRect.left;
        const offsetY = canvasRect.top - containerRect.top;
        
        // Calculate coordinates relative to the actual canvas (image or slot content)
        const selectionX = Math.max(offsetX, Math.min(selection.value.x, offsetX + canvasRect.width));
        const selectionY = Math.max(offsetY, Math.min(selection.value.y, offsetY + canvasRect.height));
        const selectionWidth = Math.min(selection.value.width, (offsetX + canvasRect.width) - selectionX);
        const selectionHeight = Math.min(selection.value.height, (offsetY + canvasRect.height) - selectionY);
        
        // Normalize coordinates (convert to 0-1 range relative to the canvas)
        const x = (selectionX - offsetX) / canvasRect.width;
        const y = (selectionY - offsetY) / canvasRect.height;
        const width = selectionWidth / canvasRect.width;
        const height = selectionHeight / canvasRect.height;
        
        // This approach allows for zero-sized notes
        const MIN_NORMALIZED_SIZE = 0; // Allow zero-sized notes
        
        const newNote = {
          dimensions: {
            x: Math.max(0, Math.min(1, x)),
            y: Math.max(0, Math.min(1, y)),
            width: Math.max(MIN_NORMALIZED_SIZE, Math.min(1, width)),
            height: Math.max(MIN_NORMALIZED_SIZE, Math.min(1, height)),
          },
          text: inputText.value.trim(),
          created_date: new Date().toISOString(),
          isPending: true,  // New notes start as pending
          type: props.isCustomer ? 'customer' : 'internal'
        };
        
        // Only add author if it exists
        if (props.author) {
          (newNote as any).author = props.author;
        }

        const notesArray = Array.isArray(props.notes) ? props.notes : [];
        const updatedNotes = [...notesArray, newNote];
        emit('submit', updatedNotes);
      }
    }
    showInput.value = false;
    showTempPin.value = false;
    inputText.value = "";
  };
  
  /**
   * Handles cancellation of note creation/editing
   */
  const handleCancel = () => {
    showInput.value = false;
    showTempPin.value = false;
    inputText.value = "";
    selectedNote.value = null;
    emit('cancel');
  };


  /**
   * Handles when a user clicks on an existing note box
   */
  const handleBoxClick = (index?: number) => {
    if (index === undefined || !filteredNotes.value || !Array.isArray(filteredNotes.value)) {
      return;
    }

    if (index < 0 || index >= filteredNotes.value.length) {
      return;
    }

    const originalIndex = getOriginalIndex(filteredNotes.value[index]);
    
    // Make sure we got a valid index
    if (originalIndex !== -1) {
      selectedNote.value = originalIndex;
      emit('box-click', originalIndex);
    }
  };
  
  /**
   * Handles when a user hovers over an existing note box
   * This ensures that position is correctly calculated on hover
   */
  const handleNoteHover = (index) => {
    if (index === undefined || index < 0 || index >= filteredNotes.value.length) return;
    
    // Force a micro update to ensure proper positioning
    nextTick(() => {
      const noteBox = imageContainer.value?.querySelectorAll('.note-box')[index] as HTMLElement;
      if (noteBox) {
        // Applying a tiny transform can force recalculation
        noteBox.style.transform = 'translateZ(0)';
      }
    });
  };
  
  /**
   * UTILITY FUNCTIONS
   */
  
  /**
   * Gets the current canvas element (either image or slot content)
   * This centralizes the logic for determining which element to use for calculations
   */
  const getCanvasElement = (): HTMLElement | null => {
    if (props.imageUrl) {
      // When using image, return the img element
      return imageContainer.value?.querySelector('.image img') as HTMLElement | null;
    } else {
      // When using slot content, return the slot canvas
      return slotCanvas.value;
    }
  };
  
  /**
   * Gets the canvas container bounds for positioning calculations
   * Returns the bounding rectangle of the active canvas (image or slot)
   */
  const getCanvasBounds = (): DOMRect | null => {
    const canvas = getCanvasElement();
    return canvas ? canvas.getBoundingClientRect() : null;
  };
  
  /**
   * Handles successful image load
   * Captures image dimensions and sets up the component for interactions
   */
  const handleImageLoad = (event: Event) => {
    // Get the actual image element
    const imgElement = event.target as HTMLImageElement;

    // Detect if image is portrait (height > width)
    if (imgElement && imgElement.naturalHeight && imgElement.naturalWidth) {
      isPortraitImage.value = imgElement.naturalHeight > imgElement.naturalWidth;
    }

    // Don't set imageLoaded immediately, wait for layout calculations
    setTimeout(() => {
      // First, set loaded state
      imageLoaded.value = true;
      
      // Give the browser a moment to perform layout
      setTimeout(() => {
        // First recalculation
        recalculateNotePositions();
                
        // Second recalculation after a longer delay to ensure everything is rendered
        setTimeout(() => {
          recalculateNotePositions();
        }, 200);
      }, 50);
    }, 10);
  };
  
  /**
   * Handles image load errors
   */
  const handleImageError = () => {
    imageLoaded.value = false;
    ElMessage.error('Failed to load image');
  };
  
  /**
   * Detects orientation for slot (non-image) content. Images expose
   * naturalWidth/naturalHeight on load, but slotted content has no such
   * signal, so this checks for an SVG viewBox or <img> first, falling back
   * to the rendered bounding box of the slot canvas itself.
   */
  const detectSlotOrientation = () => {
    if (!slotCanvas.value) return;

    const svg = slotCanvas.value.querySelector('svg');
    const viewBox = svg?.viewBox?.baseVal;
    if (viewBox && viewBox.width && viewBox.height) {
      isPortraitImage.value = viewBox.height > viewBox.width;
      return;
    }

    const img = slotCanvas.value.querySelector('img');
    if (img && img.naturalWidth && img.naturalHeight) {
      isPortraitImage.value = img.naturalHeight > img.naturalWidth;
      return;
    }

    const rect = slotCanvas.value.getBoundingClientRect();
    if (rect.width && rect.height) {
      isPortraitImage.value = rect.height > rect.width;
    }
  };

  /**
   * Handles slot content load - called when slot content is ready
   * This ensures the component is ready for note interactions
   */
  const handleSlotLoad = () => {
    // For slot content, we consider it "loaded" immediately
    // since there's no async loading like with images
    setTimeout(() => {
      imageLoaded.value = true;

      // Give the browser a moment to perform layout
      setTimeout(() => {
        detectSlotOrientation();
        recalculateNotePositions();

        // Second recalculation after a longer delay
        setTimeout(() => {
          recalculateNotePositions();
        }, 200);
      }, 50);
    }, 10);
  };
  
  /**
   * Gets display name for note author
   */
  const getAuthorDisplayName = (author) => {
    if (!author) return 'Customer';
    if (author.name) return author.name;
    if (author.email) return author.email;
    return 'Customer';
  };
  
  /**
   * Handles window resize events
   */
  const handleResize = () => {
    // Slot content can reflow its aspect ratio on resize (e.g. percentage-sized SVGs)
    if (!props.imageUrl) {
      detectSlotOrientation();
    }
    // Recalculate positions after resize
    recalculateNotePositions();
  };
  
  /**
   * WATCHERS
   */
  
  // Sync notes with prop value, ensuring safe handling of undefined values
  watch(() => props.notes, (newVal) => {
    notes.value = Array.isArray(newVal) ? newVal : [];
  });
  
  // Reset loading state when image URL changes
  watch(() => props.imageUrl, (newUrl, oldUrl) => {
    if (newUrl !== oldUrl) {
      if (newUrl) {
        // Reset loading state for new image
        imageLoaded.value = false;
      } else {
        // When switching to slot content (no imageUrl), consider it "loaded"
        imageLoaded.value = true;
        // Trigger slot content ready handler
        nextTick(() => {
          handleSlotLoad();
        });
      }
      
      // Reset all input state when changing images
      showInput.value = false;
      showTempPin.value = false;
      inputText.value = "";
      isSelecting.value = false;
      hasInputContent.value = false;
      
      // Reset selection to prevent ghost pin/input
      selection.value = { x: 0, y: 0, width: 0, height: 0 };
      
      // Explicitly cancel any in-progress editing
      if (props.editMode.isEditing) {
        emit('cancel');
      }
      
      // Ensure we're not showing a temporary pin
      selectedNote.value = null;
    }
  });
  
  // Sync selected note with prop
  watch(() => props.selectedNote, (newValue) => {
    // Update internal state for both null and non-null values
    selectedNote.value = newValue as any;
  });
  
  // Handle edit mode changes
  watch(() => props.editMode, (newMode) => {
    if (newMode.isEditing) {
      showInput.value = true;
      inputText.value = newMode.initialText || '';
      
      if (props.selectedNote !== null && Array.isArray(notes.value) && notes.value[props.selectedNote]) {
        const note = notes.value[props.selectedNote];
        const imageWrapper = imageContainer.value?.querySelector('.image-wrapper') as HTMLElement;
        
        // Get canvas element (either image or slot content)
        const canvasElement = getCanvasElement();
        
        if (imageWrapper && canvasElement && note.dimensions) {
          const wrapperRect = imageWrapper.getBoundingClientRect();
          const canvasRect = canvasElement.getBoundingClientRect();
          
          // Calculate offsets for centered content (works for both images and slot content)
          const offsetX = canvasRect.left - wrapperRect.left;
          const offsetY = canvasRect.top - wrapperRect.top;
          
          // Use dimensions object directly since we've typed notes as Note[]
          const dimensions = note.dimensions;
          
          // Position relative to the actual canvas, accounting for centered content
          selection.value = {
            x: dimensions.x * canvasRect.width + offsetX,
            y: dimensions.y * canvasRect.height + offsetY,
            width: dimensions.width * canvasRect.width,
            height: dimensions.height * canvasRect.height
          };
          
          // After setting the selection, wait for the next tick to focus the input
          nextTick(() => {
            // Focus the input after it's positioned
            (inputRef.value as any)?.focus();
            // Check textarea height to ensure proper positioning
            checkTextareaHeight();
          });
        }
      }
    } else if (!newMode.isEditing && showInput.value) {
      // Clean up when edit mode is disabled
      showInput.value = false;
      showTempPin.value = false;
      inputText.value = "";
    }
  }, { deep: true });
  
  // Watch input text changes
  watch(inputText, (newValue) => {
    hasInputContent.value = newValue.trim().length > 0;
    checkTextareaHeight();
  });

  // Reset hasInputContent when input is hidden
  watch(showInput, (newValue) => {
    if (!newValue) {
      hasInputContent.value = false;
    } else {
      // Check textarea height when input becomes visible
      nextTick(checkTextareaHeight);
    }
  });
  
  // Cancel input when pins are hidden
  watch(() => props.showPins, (newValue) => {
    if (!newValue && showInput.value) {
      handleCancel();
    }
  });
  
  /**
   * LIFECYCLE HOOKS
   */
  onUnmounted(() => {
    window.removeEventListener("resize", handleResize);
    
    // Clean up observer
    if (textareaObserver.value) {
      textareaObserver.value.disconnect();
      textareaObserver.value = null;
    }
  });

  // Handle escape key press on input container
  const handleInputKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.stopImmediatePropagation();
      event.preventDefault();
      handleCancel();
    }
  };

  // Handle escape key press (backup handler)
  const handleKeyDown = (event) => {
    if (event.key === 'Escape' && showInput.value) {
      event.stopImmediatePropagation();
      event.preventDefault();
      handleCancel();
    }
  };

  // Add and remove event listeners
  onMounted(() => {
    document.addEventListener('keydown', handleKeyDown, true); // Use capture phase
    window.addEventListener("resize", handleResize);
    
    // Handle initial setup for both image and slot content
    nextTick(() => {
      // If no imageUrl is provided, we're using slot content
      if (!props.imageUrl) {
        // For slot content, trigger the load handler
        handleSlotLoad();
      }
      
      if (notes.value && notes.value.length > 0) {
        // Initial recalculation after mount
        setTimeout(recalculateNotePositions, 200);
      }
      
      // Initial measurement of textarea height if input is visible
      if (showInput.value) {
        setTimeout(checkTextareaHeight, 100);
      }
    });
  });

  onUnmounted(() => {
    document.removeEventListener('keydown', handleKeyDown, true); // Remove with capture phase
    window.removeEventListener("resize", handleResize);
  });
  </script>
  
  <style lang="scss">
  @forward '../styles/index.scss';
  
  // Floating box styles
  .floating-box {
    position: absolute;
    // ... existing floating box styles ...

    .note-actions {
      display: flex;
      gap: 8px;
      margin-top: 4px;
    }
  }

  // Action button styles
  .action-btn {
    padding: 4px 8px;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    font-size: 0.9em;
  }

  // Pin transitions
  .fade-pin-enter-active,
  .fade-pin-leave-active {
    transition: all 0.3s ease;
  }

  .fade-pin-enter-from,
  .fade-pin-leave-to {
    opacity: 0;
    transform: scale(0.5);
  }

  // Custom Tooltip Styles
  .photo-note-tooltip {
    position: absolute;
    top: -16px;
    left: -16px;
    transform: translateY(-100%);
    width: 240px;
    opacity: 0;
    visibility: hidden;
    background-color: rgba(0, 0, 0, 0.8);
    border-radius: 4px;
    padding: 0;
    transition: all 0.3s ease;
    pointer-events: none;
    z-index: 10;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.15);
    
    // Ensure tooltip stays within bounds
    max-width: 100vw;
    
    @media (max-width: 767px) {
      width: 200px; // Smaller tooltips on mobile
    }
    
    &::before {
      content: '';
      position: absolute;
      top: 100%;
      left: 26px;
      border-style: solid;
      border-width: 6px 6px 0 6px;
      border-color: rgba(0, 0, 0, 0.8) transparent transparent transparent;
    }
    
    .photo-note-tooltip-content {
      padding: 8px 12px;
      color: #fff;
      font-size: 14px;
      line-height: 1.4;
      max-width: 240px;
      box-sizing: border-box;
      width: 100%;
      max-height: 300px;
      overflow-y: auto;
      
      @media (max-width: 767px) {
        max-width: 200px;
        padding: 6px 10px;
        font-size: 12px;
      }
      
      .tooltip-author {
        font-weight: 600;
        margin-bottom: 4px;
        text-overflow: ellipsis;
        white-space: nowrap;
        overflow: hidden;
        max-width: 100%;
        display: block;
      }
      
      .tooltip-text {
        max-height: 20px; // Single line height
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        display: block;
        
        @media (max-width: 767px) {
          max-height: 20px;
        }
      }
    }
  }
  
  // Edge case handling
  
  // Left edge case
  .tooltip-left-edge .photo-note-tooltip {
    left: -16px;
    
    &::before {
      left: 26px;
    }
  }
  
  // Right edge case
  .tooltip-right-edge .photo-note-tooltip {
    right: 40px;
    top: 0;
    transform: translate(0, 0);
    left: auto;
    
    .photo-note-tooltip-content {
      max-width: 240px;
      width: auto;
    }
    
    &::before {
      left: auto;
      right: -6px;
      top: 16px;
      border-width: 6px 0 6px 6px;
      border-color: transparent transparent transparent rgba(0, 0, 0, 0.8);
    }
  }
  
  // Top edge case - shows below
  .tooltip-top-edge .photo-note-tooltip {
    transform: translateY(0);
    top: 40px;
    left: -16px;
    margin-top: 0;
    
    .photo-note-tooltip-content {
      max-height: 150px;
    }
    
    &::before {
      top: auto;
      bottom: 100%;
      left: 26px;
      border-width: 0 6px 6px 6px;
      border-color: transparent transparent rgba(0, 0, 0, 0.8) transparent;
    }
  }
  
  // Bottom edge case - shows above (default)
  .tooltip-bottom-edge .photo-note-tooltip {
    transform: translateY(-100%);
    top: -32px;
    left: -16px;
    
    &::before {
      top: 100%;
      left: 26px;
      border-width: 6px 6px 0 6px;
      border-color: rgba(0, 0, 0, 0.8) transparent transparent transparent;
    }
  }
  
  // Corner cases - Top Left
  .tooltip-top-left .photo-note-tooltip {
    transform: translateY(0);
    top: 40px;
    left: -16px;
    margin-top: 0;
    
    .photo-note-tooltip-content {
      max-height: 150px;
    }
    
    &::before {
      left: 26px;
      top: auto;
      bottom: 100%;
      border-width: 0 6px 6px 6px;
      border-color: transparent transparent rgba(0, 0, 0, 0.8) transparent;
    }
  }
  
  // Corner cases - Top Right
  .tooltip-top-right .photo-note-tooltip {
    transform: translateX(-100%) translateY(-100%);
    //left: auto;
    right: auto;
    top: 40px;
    margin-top: 0;
    
    .photo-note-tooltip-content {
      max-width: 240px;
      max-height: 150px;
    }
    
    &::before {
      left: auto;
      right: -6px;
      top: 16px;
      border-width: 6px 0 6px 6px;
      border-color: transparent transparent transparent rgba(0, 0, 0, 0.8);
    }
  }
  
  // Corner cases - Bottom Left
  .tooltip-bottom-left .photo-note-tooltip {
    transform: translateY(-100%);
    top: -32px;
    left: -16px;
    
    &::before {
      left: 26px;
      top: 100%;
      border-width: 6px 6px 0 6px;
      border-color: rgba(0, 0, 0, 0.8) transparent transparent transparent;
    }
  }
  
  // Corner cases - Bottom Right
  .tooltip-bottom-right .photo-note-tooltip {
    right: 40px;
    top: 0;
    margin-top: 0;
    left: auto;
    
    .photo-note-tooltip-content {
      max-width: 240px;
    }
    
    &::before {
      left: auto;
      right: -6px;
      top: 32px;
      border-width: 6px 0 6px 6px;
      border-color: transparent transparent transparent rgba(0, 0, 0, 0.8);
    }
  }
  
  // Hover states for all cases
  .note-box:hover .photo-note-tooltip {
    opacity: 1;
    visibility: visible;
  }
  
  // Ensure touch devices can see tooltips
  @media (max-width: 767px) {
    .note-box:active .photo-note-tooltip {
      opacity: 1;
      visibility: visible;
    }
  }
  
  // .tooltip-right-edge:hover .photo-note-tooltip {
  //   transform: translateX(-100%) translateY(-100%);
  // }
  
  // .tooltip-top-edge:hover .photo-note-tooltip {
  //   transform: translateY(10%);
  // }
  
  // .tooltip-top-right:hover .photo-note-tooltip {
  //   transform: translateX(-100%) translateY(-100%);
  // }

  // Floating input container styles
  .floating-input-container {
    position: absolute;
    background: white;
    border-radius: 4px;
    box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
    padding: 8px;
    z-index: 1000;
    transition: top 0.2s ease-out;
    
    &.multi-line {
      // Add specific styling for multi-line textarea
      box-shadow: 0 3px 14px 0 rgba(0, 0, 0, 0.15);
    }

    .el-textarea__inner {
      resize: none;
      font-size: 14px;
      color: #1D4357;
      font-family: 'Work Sans', sans-serif;
      
      &::placeholder {
        color: rgba(29, 67, 87, 0.6);
        font-family: 'Work Sans', sans-serif;
      }
    }

    // Transition styles
    .fade-enter-active,
    .fade-leave-active {
      transition: opacity 0.2s ease, transform 0.2s ease;
    }

    .fade-enter-from,
    .fade-leave-to {
      opacity: 0;
      transform: translateY(-4px);
    }

    .floating-input-actions {
      display: flex;
      gap: 12px;
      margin-top: 12px;

      .el-button {
        flex: 1;
        height: 32px;
        border-radius: 100px;
        font-size: 14px;
        font-weight: 500;
        font-family: 'Work Sans', sans-serif;
        padding: 0;
        width: 50%;
        max-width: 114px;
        margin: 0;
        transition: all 0.2s ease;

        &:first-child {
          color: #008674;
          border: 2px solid #008674;
          background: white;

          &:hover {
            background: rgba(59, 166, 118, 0.1);
          }
        }

        &:last-child {
          color: white;
          border: none;
          background: linear-gradient(117deg, #1D4357 16.67%, #008674 100%);
          
          &:hover {
            opacity: 0.9;
          }
        }
      }
    }
  }

  .selection-box {
    position: absolute;
    border: 2px solid #008674;
    background-color: rgba(0, 134, 116, 0.1);
    pointer-events: none;
    z-index: 1;

    .note-pin {
      position: absolute;
      top: 0;
      left: 0;
      pointer-events: all;
      transition: opacity 0.3s ease, transform 0.3s ease;
      
      &.pin-right {
        left: auto;
        right: 0;
      }
      &.pin-top {
        top: 0;
      }
      &.pin-bottom {
        top: -32px;
      }
    }
  }

  // Image wrapper styles
  .image-interactive-wrapper {
    position: relative;
    cursor: crosshair;
    width: 100%;
    
    &.selection-disabled {
      cursor: default;
      pointer-events: none;
    }
  }
  
  // Grid overlay styles
  .grid-overlay {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background-image: url('../assets/img/grid.png');
    background-repeat: repeat;
    background-size: auto;
    pointer-events: none; /* Allow mouse events to pass through to the image */
    z-index: 0; /* Place below selection boxes and pins */
    opacity: 0.5; /* Make grid slightly transparent */
  }
  
  // Image styles - portrait/landscape specific styles are in index.scss
  .image {
    display: block;
  }

  // Slot canvas styles - for when no image is provided
  .slot-canvas {
    display: block;          /* fill parent container properly */
    position: relative;
    max-height: var(--max-height, 500px); /* respect maxHeight prop */
    max-width: 100%;         /* responsive layout support */
    width: 100%;             /* fill container width */
    height: 100%;            /* fill container height */
    
    .default-canvas {
      display: flex;
      align-items: center;
      justify-content: center;
      width: auto;
      height: auto;
      min-height: 300px;
      min-width: 300px;        /* ensure minimum width for interaction */
      background-color: #f5f5f5;
      border: 2px dashed #ccc;
      border-radius: 8px;
      color: #666;
      font-family: 'Work Sans', sans-serif;
      
      p {
        margin: 0;
        text-align: center;
        padding: 20px;          /* add some padding for better appearance */
      }
    }
    
    // Handle slot content that might be images or other elements
    :deep(img) {
      display: block;          /* remove baseline gap */
      max-height: var(--max-height, 500px);
      height: auto;            /* keep aspect ratio */
      width: 100%;             /* fill container width */
      max-width: 100%;         /* responsive layout support */
    }
    
    :deep(svg) {
      display: block;
      max-height: var(--max-height, 500px);
      max-width: 100%;
      height: auto;
      width: 100%;             /* fill container width */
    }
  }

  // Define note-box style 
  .note-box {
    position: absolute;
    border: 2px solid transparent;
    cursor: pointer;
    z-index: 1;
    transition: all 0.2s ease-in-out;
    will-change: transform, opacity; /* Hint to browser to create a compositing layer */
    transform: translateZ(0); /* Force GPU acceleration */
    backface-visibility: hidden; /* Prevent flickering */

    &.highlighted {
      border-color: #409EFF;
      background-color: rgba(64, 158, 255, 0.1);
    }

    &.zero-size {
      border-width: 0;
    }

    .note-pin {
      position: absolute;
      top: 0; /* Adjusted from -10px to -16px for more space */
      left: 0; /* Adjusted from -10px to -16px for more space */
      /* Add transition properties for smoother manual changes */
      transition: opacity 0.3s ease, transform 0.3s ease;
      will-change: transform, opacity; /* Hint to browser to create a compositing layer */
      transform: translateZ(0); /* Force GPU acceleration */
      backface-visibility: hidden; /* Prevent flickering */
    }
  }

  // Note-box for small boxes
  .note-box.small-box {
    // Ensure the pin is properly positioned in small boxes
    background-color: red;
    .note-pin {
      // Default position is top-left
      position: absolute;
      top: 0;
      left: 0;
      
      // When pin-right class is applied, position at top-right instead
      &.pin-right {
        left: auto;
        right: 0;
      }

      &.pin-bottom {
        top: -32px;
      }

      &.pin-top {
        top: 0;
      }
    }
  }

  // Pin Action Buttons
  .pin-actions {
    position: absolute;
    top: 0;
    left: 36px; // Position to the right of the pin (32px pin width + 4px gap)
    display: flex;
    gap: 2px;
    opacity: 0;
    visibility: hidden;
    transition: all 0.2s ease;
    z-index: 15;
    
    .pin-action-btn {
      width: 20px;
      height: 20px;
      border: none;
      border-radius: 50%;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.2s ease;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
    }

    // Position adjustments for different pin positions
    &.actions-right {
      left: -44px; // To the left of pin when pin is on right edge
    }
    
    &.actions-bottom {
      top: -42px; // Above the pin when pin is at bottom
    }
    
    &.actions-top {
      top: 6px; // Below the pin when pin is at top
    }
  }

  // Show action buttons on note box hover
  .note-box:hover .pin-actions {
    opacity: 1;
    visibility: visible;
  }
  </style>
