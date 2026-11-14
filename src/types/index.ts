export interface Author {
  userId: string;
  name: string;
  email: string;
  role?: string;
}

export interface Note {
  x: number;
  y: number;
  width: number;
  height: number;
  text: string;
  author: Author;
  created_date: string;
  replies?: Note[];
}

export type Notes = Note[]; 