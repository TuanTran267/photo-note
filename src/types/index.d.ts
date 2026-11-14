export interface NoteData {
    x: number;
    y: number;
    width: number;
    height: number;
    text: string;
    role: string;
    email: string;
    created_date: string;
    replies?: Array<{
      text: string;
      role: string;
      email: string;
      created_date: string;
    }>;
  }
  
export interface PhotoNotes {
    imageUrl: string;
    comments: NoteData[];
  }
  
  // Events:
  // @update:comments - Emitted when comments are added/edited/deleted
  // @submit - Emitted when user clicks submit button
  // @cancel - Emitted when user cancels comment creation