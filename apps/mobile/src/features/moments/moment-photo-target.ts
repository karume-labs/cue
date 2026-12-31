import type { Moment } from "@/stores/moments-store";

export interface PhotoTarget {
  moment: Moment;
  /** Where the photo editor shows the frame, in the moment's timeline. */
  frameTime: number;
  /** Where to grab the frame inside the file, in seconds. */
  exportTime: number;
  note?: string;
}
