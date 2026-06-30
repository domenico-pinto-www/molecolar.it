export type Attachment = {
  id: string;
  filename: string;
  url: string;
  mimeType: string;
  size: number;
};

export type Topic = {
  id: string;
  title: string;
  content: string;
  color: string;
  posX: number;
  posY: number;
  posZ: number;
  attachments: Attachment[];
};

export type Bond = {
  id: string;
  sourceId: string;
  targetId: string;
};

export type ProjectSummary = {
  id: string;
  title: string;
  description: string | null;
};
