import type { DefineComponent, Plugin, Ref } from 'vue';

export interface Author {
  userId: string;
  name: string;
  email: string;
}

/** Region of the note, as fractions (0–1) of the rendered image or slot content. */
export interface NoteDimensions {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type NoteType = 'customer' | 'internal';

export interface NoteReply {
  text: string;
  author: Author;
  created_date: string;
}

export interface Note {
  dimensions: NoteDimensions;
  text: string;
  author?: Author;
  created_date: string;
  isPending?: boolean;
  type?: NoteType;
  replies?: NoteReply[];
}

export interface EditMode {
  isEditing: boolean;
  initialText?: string;
}

export interface PhotoNoteProps {
  imageUrl?: string;
  notes?: Note[];
  selectedNote?: number | null;
  author?: Author;
  editMode?: EditMode;
  selectionDisabled?: boolean;
  isCustomer?: boolean;
  showPins?: boolean;
  visibleTypes?: Array<NoteType | 'all'>;
  showGrid?: boolean;
  maxHeight?: number;
}

/**
 * `submit` payload:
 * - creating a note: the full notes array with the new note appended
 * - editing a note (`editMode.isEditing`): the new, trimmed text of that note
 */
export type PhotoNoteSubmitPayload = Note[] | string;

export type PhotoNoteEmits = {
  submit: (payload: PhotoNoteSubmitPayload) => void;
  cancel: () => void;
  /** Index of the clicked note in the full `notes` array. */
  'box-click': (index: number) => void;
};

/** Members available on a template ref to the component. */
export interface PhotoNoteExposed {
  showInput: Ref<boolean>;
  showTempPin: Ref<boolean>;
  selection: Ref<{ x: number; y: number; width: number; height: number }>;
  isSelecting: Ref<boolean>;
  recalculateNotePositions: () => void;
  resetState: () => void;
}

export declare const PhotoNote: DefineComponent<
  PhotoNoteProps,
  PhotoNoteExposed,
  {},
  {},
  {},
  {},
  {},
  PhotoNoteEmits
>;

declare const plugin: Plugin;
export default plugin;
