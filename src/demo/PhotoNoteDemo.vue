<template>
  <div class="demo">
    <header class="demo-header">
      <div class="demo-title">
        <h1>PhotoNote playground</h1>
        <p>Drag on the content to add a note. Click a note to select it.</p>
      </div>

      <el-radio-group v-model="source" class="source-switch" @change="changeSource">
        <el-radio-button value="photo">Photo</el-radio-button>
        <el-radio-button value="floorPlan">Floor plan (SVG)</el-radio-button>
        <el-radio-button value="custom">Custom URL</el-radio-button>
      </el-radio-group>
    </header>

    <form v-if="source === 'custom'" class="custom-url" @submit.prevent="loadCustomUrl">
      <el-input
        v-model="customUrlInput"
        placeholder="https://example.com/photo.jpg"
        clearable
        aria-label="Image URL"
      />
      <el-button type="primary" native-type="submit" :disabled="!isValidUrl(customUrlInput)">
        Load image
      </el-button>
    </form>

    <main class="demo-grid">
      <!-- Stage: the component under test -->
      <section class="panel stage" aria-label="Component preview">
        <div class="stage-status">
          <span v-if="editMode.isEditing" class="status status--editing">
            Editing note #{{ selectedNoteIndex + 1 }} — Enter to save, Esc to cancel
          </span>
          <span v-else-if="selectionDisabled" class="status status--muted">
            Selection is disabled
          </span>
          <span v-else class="status">
            New notes are
            <strong :class="isCustomer ? 'type-customer' : 'type-internal'">
              {{ isCustomer ? 'customer' : 'internal' }}
            </strong>
          </span>
          <span class="legend">
            <span class="swatch swatch--customer" /> Customer
            <span class="swatch swatch--internal" /> Internal
          </span>
        </div>

        <div v-if="source === 'custom' && !customUrl" class="stage-empty">
          Enter an image URL above to start annotating.
        </div>

        <PhotoNote
          v-else
          ref="photoNoteRef"
          class="photo-note"
          :style="{ '--stage-height': `${maxHeight}px` }"
          :image-url="currentImageUrl"
          :notes="notes"
          :selected-note="selectedNoteIndex"
          :author="currentAuthor"
          :edit-mode="editMode"
          :selection-disabled="selectionDisabled"
          :is-customer="isCustomer"
          :show-pins="showPins"
          :show-grid="showGrid"
          :visible-types="visibleTypes"
          :max-height="maxHeight"
          @submit="handleSubmit"
          @cancel="handleCancel"
          @box-click="handleNoteClick"
        >
          <div v-if="source === 'floorPlan'" class="floor-plan" v-html="floorPlanSvg" />
        </PhotoNote>
      </section>

      <aside class="sidebar">
        <!-- Notes -->
        <section class="panel" aria-labelledby="notes-heading">
          <div class="panel-header">
            <h2 id="notes-heading">Notes <span class="count">{{ notes.length }}</span></h2>
            <el-button
              v-if="selectedNoteIndex !== null && !editMode.isEditing"
              size="small"
              text
              @click="selectedNoteIndex = null"
            >
              Deselect
            </el-button>
          </div>

          <el-radio-group v-model="noteFilter" size="small" class="filter">
            <el-radio-button value="all">All</el-radio-button>
            <el-radio-button value="customer">Customer</el-radio-button>
            <el-radio-button value="internal">Internal</el-radio-button>
          </el-radio-group>

          <ul v-if="notes.length" class="note-list">
            <li
              v-for="(note, index) in notes"
              :key="index"
              class="note-item"
              :class="{
                'is-selected': selectedNoteIndex === index,
                'is-hidden': !isVisible(note)
              }"
            >
              <button type="button" class="note-main" @click="selectNote(index)">
                <span class="pin" :class="`pin--${note.type || 'internal'}`">{{ index + 1 }}</span>
                <span class="note-body">
                  <span class="note-meta">
                    {{ note.author?.name || note.author?.email || 'Unknown' }}
                    <span class="dot">·</span>
                    {{ formatDate(note.created_date) }}
                    <span v-if="note.isPending" class="pending">pending</span>
                    <span v-if="!isVisible(note)" class="pending">filtered out</span>
                  </span>
                  <span class="note-text">{{ note.text }}</span>
                </span>
              </button>
              <div class="note-actions">
                <el-button size="small" text @click="startEditNote(index)">Edit</el-button>
                <el-popconfirm
                  title="Delete this note?"
                  confirm-button-text="Delete"
                  cancel-button-text="Keep"
                  @confirm="deleteNote(index)"
                >
                  <template #reference>
                    <el-button size="small" text type="danger">Delete</el-button>
                  </template>
                </el-popconfirm>
              </div>
            </li>
          </ul>
          <p v-else class="empty">No notes yet. Drag on the content to add one.</p>
        </section>

        <!-- Settings -->
        <section class="panel" aria-labelledby="settings-heading">
          <div class="panel-header"><h2 id="settings-heading">Settings</h2></div>

          <div class="setting">
            <span class="setting-label">New notes as</span>
            <el-radio-group v-model="isCustomer" size="small">
              <el-radio-button :value="true">Customer</el-radio-button>
              <el-radio-button :value="false">Internal</el-radio-button>
            </el-radio-group>
          </div>
          <div class="setting">
            <span class="setting-label">Author</span>
            <el-select v-model="authorId" size="small" class="author-select">
              <el-option v-for="a in authors" :key="a.userId" :label="a.name" :value="a.userId" />
            </el-select>
          </div>
          <div class="setting">
            <span class="setting-label">Allow selection</span>
            <el-switch v-model="selectionEnabled" />
          </div>
          <div class="setting">
            <span class="setting-label">Show pins</span>
            <el-switch v-model="showPins" />
          </div>
          <div class="setting">
            <span class="setting-label">Show grid</span>
            <el-switch v-model="showGrid" />
          </div>
          <div class="setting setting--stacked">
            <span class="setting-label">Max height <code>{{ maxHeight }}px</code></span>
            <el-slider v-model="maxHeight" :min="240" :max="800" :step="20" :show-tooltip="false" />
          </div>
        </section>

        <!-- Event log -->
        <section class="panel" aria-labelledby="events-heading">
          <div class="panel-header">
            <h2 id="events-heading">Events</h2>
            <el-button v-if="events.length" size="small" text @click="events = []">Clear</el-button>
          </div>
          <ol v-if="events.length" class="event-log">
            <li v-for="event in events" :key="event.id">
              <code class="event-name">@{{ event.name }}</code>
              <span class="event-payload">{{ event.summary }}</span>
              <time>{{ event.time }}</time>
            </li>
          </ol>
          <p v-else class="empty">Events emitted by the component show up here.</p>
        </section>

        <el-collapse class="panel json-panel">
          <el-collapse-item title="Notes JSON" name="json">
            <pre>{{ JSON.stringify(notes, null, 2) }}</pre>
          </el-collapse-item>
        </el-collapse>
      </aside>
    </main>
  </div>
</template>

<script setup>
import { computed, nextTick, reactive, ref, watch } from 'vue';
import PhotoNote from '../components/PhotoNote.vue';
import floorPlanSvg from './floor-plan.svg?raw';

/**
 * SAMPLE DATA
 */
const authors = [
  { userId: 'user123', name: 'John Dove', email: 'john.dove@example.com' },
  { userId: 'customer456', name: 'Sarah Johnson', email: 'sarah@example.com' },
  { userId: 'user789', name: 'Mike Wilson', email: 'mike.w@example.com' }
];
const [john, sarah, mike] = authors;

const PHOTO_URL = 'https://dummyimage.com/5417x3611/000/fff';

/** Notes per content source, so switching sources keeps each one's notes. */
const notesBySource = reactive({
  photo: [
    {
      dimensions: { x: 0.1, y: 0.1, width: 0.2, height: 0.2 },
      text: 'This area needs more contrast. The details are hard to see.',
      author: john,
      created_date: '2023-06-15T10:30:00Z',
      type: 'internal'
    },
    {
      dimensions: { x: 0.5, y: 0.3, width: 0.25, height: 0.25 },
      text: 'I love this composition! Can we make the colors more vibrant?',
      author: sarah,
      created_date: '2023-06-16T14:20:00Z',
      type: 'customer'
    }
  ],
  floorPlan: [
    {
      dimensions: { x: 0.3, y: 0.2, width: 0.3, height: 0.3 },
      text: 'This wall should be removed from the final version.',
      author: mike,
      created_date: '2023-06-17T09:45:00Z',
      type: 'internal'
    },
    {
      dimensions: { x: 0.6, y: 0.6, width: 0.2, height: 0.2 },
      text: 'Can we label this room as an office instead?',
      author: sarah,
      created_date: '2023-06-18T11:15:00Z',
      type: 'customer'
    },
    {
      dimensions: { x: 0.1, y: 0.7, width: 0.15, height: 0.15 },
      text: 'Measurement looks off here, please double-check.',
      author: john,
      created_date: '2023-06-19T16:30:00Z',
      type: 'internal'
    }
  ],
  custom: []
});

/**
 * STATE
 */
const source = ref('photo');
const customUrlInput = ref('');
const customUrl = ref('');

const selectedNoteIndex = ref(null);
const editMode = ref({ isEditing: false, initialText: '' });

const isCustomer = ref(false);
const authorId = ref(john.userId);
const selectionEnabled = ref(true);
const showPins = ref(true);
const showGrid = ref(false);
const maxHeight = ref(480);
const noteFilter = ref('all');

const events = ref([]);
const photoNoteRef = ref(null);

/**
 * DERIVED
 */
const notes = computed({
  get: () => notesBySource[source.value],
  set: (value) => { notesBySource[source.value] = value; }
});
const currentImageUrl = computed(() => {
  if (source.value === 'photo') return PHOTO_URL;
  if (source.value === 'custom') return customUrl.value;
  return undefined; // floor plan uses the default slot
});
const currentAuthor = computed(() => authors.find(a => a.userId === authorId.value));
const selectionDisabled = computed(() => !selectionEnabled.value);
const visibleTypes = computed(() =>
  noteFilter.value === 'all' ? ['customer', 'internal'] : [noteFilter.value]
);

const isVisible = (note) => visibleTypes.value.includes(note.type || 'internal');

/**
 * HELPERS
 */
const isValidUrl = (value) => /^https?:\/\/\S+$/i.test((value || '').trim());

const formatDate = (iso) => {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
};

let eventId = 0;
const logEvent = (name, summary = '') => {
  events.value = [
    { id: ++eventId, name, summary, time: new Date().toLocaleTimeString() },
    ...events.value
  ].slice(0, 20);
};

const resetEditMode = () => {
  editMode.value = { isEditing: false, initialText: '' };
};

/** Clears selection, edit mode and any open input in the component. */
const resetInteraction = () => {
  selectedNoteIndex.value = null;
  resetEditMode();
  photoNoteRef.value?.resetState();
};

/**
 * ACTIONS
 */
const changeSource = () => {
  resetInteraction();
  // Give the new image/slot a moment to lay out before re-placing notes
  setTimeout(() => photoNoteRef.value?.recalculateNotePositions(), 300);
};

const loadCustomUrl = () => {
  if (!isValidUrl(customUrlInput.value)) return;
  resetInteraction();
  customUrl.value = customUrlInput.value.trim();
  notesBySource.custom = [];
};

const selectNote = (index) => {
  if (editMode.value.isEditing) return;
  selectedNoteIndex.value = selectedNoteIndex.value === index ? null : index;
};

const startEditNote = (index) => {
  if (!notes.value[index]) return;
  photoNoteRef.value?.resetState();
  selectedNoteIndex.value = index;
  editMode.value = { isEditing: true, initialText: notes.value[index].text };
};

const deleteNote = (index) => {
  const updated = [...notes.value];
  updated.splice(index, 1);
  notes.value = updated;

  if (selectedNoteIndex.value === index) {
    resetInteraction();
  } else if (selectedNoteIndex.value !== null && selectedNoteIndex.value > index) {
    selectedNoteIndex.value--;
  }
  logEvent('delete (demo)', `note #${index + 1}`);
  nextTick(() => photoNoteRef.value?.recalculateNotePositions());
};

/**
 * COMPONENT EVENTS
 * `submit` sends the full notes array when creating, and only the new text when editing.
 */
const handleSubmit = (payload) => {
  if (typeof payload === 'string') {
    const index = selectedNoteIndex.value;
    if (index !== null && notes.value[index]) {
      const updated = [...notes.value];
      updated[index] = { ...updated[index], text: payload, updated_date: new Date().toISOString() };
      notes.value = updated;
    }
    logEvent('submit', `edit #${index + 1}: "${payload}"`);
  } else if (Array.isArray(payload)) {
    notes.value = payload;
    logEvent('submit', `create #${payload.length}: "${payload[payload.length - 1]?.text}"`);
  }
  resetEditMode();
};

const handleCancel = () => {
  logEvent('cancel');
  resetEditMode();
};

const handleNoteClick = (index) => {
  logEvent('box-click', `index ${index}`);
  if (!editMode.value.isEditing) selectedNoteIndex.value = index;
};

// A selected note that gets filtered out shouldn't stay selected
watch(noteFilter, () => {
  const note = notes.value[selectedNoteIndex.value];
  if (note && !isVisible(note) && !editMode.value.isEditing) selectedNoteIndex.value = null;
});
</script>

<style lang="scss" scoped>
.demo {
  --demo-bg: #f4f5f7;
  --demo-surface: #ffffff;
  --demo-border: #e4e7ec;
  --demo-text: #1f2329;
  --demo-muted: #667085;
  --demo-accent: #409eff;
  --demo-customer: linear-gradient(117deg, #1d4357 16.67%, #008674 100%);
  --demo-internal: linear-gradient(117deg, #4a2b8c 16.67%, #845ec2 100%);
  --demo-customer-solid: #008674;
  --demo-internal-solid: #6a45a8;

  min-height: 100vh;
  box-sizing: border-box;
  max-width: 1280px;
  margin: 0 auto;
  padding: 24px;
  color: var(--demo-text);
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
}

:global(body) {
  margin: 0;
  background: #f4f5f7;
}

/* Header */
.demo-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 16px;

  h1 {
    margin: 0 0 4px;
    font-size: 22px;
    font-weight: 600;
  }

  p {
    margin: 0;
    color: var(--demo-muted);
    font-size: 14px;
  }
}

.custom-url {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
  max-width: 640px;
}

/* Layout */
.demo-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 360px;
  gap: 20px;
  align-items: start;
}

.panel {
  background: var(--demo-surface);
  border: 1px solid var(--demo-border);
  border-radius: 10px;
  padding: 16px;
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 24px;
  margin-bottom: 12px;

  h2 {
    margin: 0;
    font-size: 15px;
    font-weight: 600;
  }
}

.count {
  margin-left: 6px;
  padding: 1px 8px;
  border-radius: 999px;
  background: var(--demo-bg);
  color: var(--demo-muted);
  font-size: 12px;
  font-weight: 500;
}

.sidebar {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}

/* Stage */
.stage {
  position: sticky;
  top: 16px;
  min-width: 0;
}

.stage-status {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 12px;
  font-size: 13px;
  color: var(--demo-muted);
}

.status--editing {
  color: #b54708;
  font-weight: 500;
}

.type-customer { color: var(--demo-customer-solid); }
.type-internal { color: var(--demo-internal-solid); }

.legend {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.swatch {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 50%;

  &--customer { background: var(--demo-customer); }
  &--internal { background: var(--demo-internal); margin-left: 8px; }
}

.stage-empty {
  display: grid;
  place-items: center;
  height: 320px;
  border: 1px dashed var(--demo-border);
  border-radius: 8px;
  color: var(--demo-muted);
  font-size: 14px;
  text-align: center;
  padding: 16px;
}

/* Component container: centers the image/slot content inside a fixed-height box */
.photo-note {
  width: 100%;
  height: var(--stage-height, 480px);
  background-color: var(--demo-bg);
  border-radius: 8px;
  overflow: hidden;
  position: relative;

  :deep(.image-container),
  :deep(.image-wrapper) {
    position: relative;
    width: 100%;
    height: 100%;
    max-width: 100%;
    max-height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
  }

  :deep(.image-interactive-wrapper) {
    position: relative;
    max-width: 100%;
    max-height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;

    &.portrait-image { height: 100%; width: auto; }
    &.landscape-image { width: 100%; height: auto; }
  }

  :deep(.selection-box),
  :deep(.note-box) {
    position: absolute;
    max-width: 100%;
    max-height: 100%;
  }
}

.floor-plan :deep(svg) {
  display: block;
  width: 100%;
  height: auto;
}

/* Notes list */
.filter {
  margin-bottom: 12px;
}

.note-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 360px;
  overflow-y: auto;
}

.note-item {
  border: 1px solid var(--demo-border);
  border-radius: 8px;
  padding: 8px 8px 4px;
  transition: border-color 0.15s, background-color 0.15s;

  &.is-selected {
    border-color: var(--demo-accent);
    background: #ecf5ff;
  }

  &.is-hidden {
    opacity: 0.55;
  }
}

.note-main {
  display: flex;
  gap: 10px;
  width: 100%;
  padding: 0;
  border: 0;
  background: none;
  text-align: left;
  font: inherit;
  color: inherit;
  cursor: pointer;

  &:focus-visible {
    outline: 2px solid var(--demo-accent);
    outline-offset: 2px;
    border-radius: 4px;
  }
}

.pin {
  flex-shrink: 0;
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  color: #fff;
  font-size: 12px;
  font-weight: 600;

  &--customer { background: var(--demo-customer); }
  &--internal { background: var(--demo-internal); }
}

.note-body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.note-meta {
  font-size: 12px;
  color: var(--demo-muted);
}

.dot { margin: 0 2px; }

.pending {
  margin-left: 6px;
  padding: 0 6px;
  border-radius: 4px;
  background: #fef0c7;
  color: #93370d;
  font-size: 11px;
}

.note-text {
  font-size: 14px;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.note-actions {
  display: flex;
  justify-content: flex-end;
}

.empty {
  margin: 0;
  color: var(--demo-muted);
  font-size: 13px;
}

/* Settings */
.setting {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 36px;

  &--stacked {
    flex-direction: column;
    align-items: stretch;
    gap: 0;
    margin-top: 4px;
  }
}

.setting-label {
  font-size: 14px;

  code {
    margin-left: 6px;
    color: var(--demo-muted);
    font-size: 12px;
  }
}

.author-select {
  width: 160px;
}

/* Event log */
.event-log {
  list-style: none;
  margin: 0;
  padding: 0;
  max-height: 200px;
  overflow-y: auto;
  font-size: 12px;

  li {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: 8px;
    padding: 6px 0;
    border-top: 1px solid var(--demo-border);

    &:first-child { border-top: 0; }
  }

  time { color: var(--demo-muted); }
}

.event-name {
  color: var(--demo-accent);
}

.event-payload {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* JSON */
.json-panel {
  padding: 0 16px;

  :deep(.el-collapse-item__header),
  :deep(.el-collapse-item__wrap) {
    border-bottom: 0;
    background: transparent;
  }

  :deep(.el-collapse) { border: 0; }

  pre {
    margin: 0;
    max-height: 320px;
    overflow: auto;
    font-size: 12px;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
}

/* Small screens: stack stage above the sidebar */
@media (max-width: 960px) {
  .demo {
    padding: 16px;
  }

  .demo-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .stage {
    position: static;
  }

  /* Don't leave tall empty bands around landscape content on narrow screens */
  .photo-note {
    height: min(var(--stage-height, 480px), 90vw);
  }

  .source-switch {
    display: flex;
    width: 100%;

    :deep(.el-radio-button) {
      flex: 1;
    }

    :deep(.el-radio-button__inner) {
      width: 100%;
      padding-left: 8px;
      padding-right: 8px;
    }
  }
}
</style>
