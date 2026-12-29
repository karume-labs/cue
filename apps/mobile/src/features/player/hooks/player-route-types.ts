// One episode of a multi-select "watch" queue carried by the player route.
export interface QueueItem {
  fileIndex: number;
  season?: number;
  episode?: number;
}
