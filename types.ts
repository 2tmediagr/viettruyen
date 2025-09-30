export enum Step {
  SETUP = 'SETUP',
  CHARACTERS = 'CHARACTERS',
  OUTLINE = 'OUTLINE',
  STORY = 'STORY',
}

export interface FormData {
  title: string;
  language: 'Tiếng Việt' | 'English';
  length: number;
  characters: string;
  tone: string;
  audience: string;
  genre: string;
}

export interface GeneratedContentData {
    characters: string;
    outline: string;
    story: string;
}