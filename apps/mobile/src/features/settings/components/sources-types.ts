import type { RemoteFile } from "@/services/sources/browse-source";
import type { SourceKind } from "@/stores/sources-store";

export interface Draft {
  id?: string;
  name: string;
  kind: SourceKind;
  uri: string;
  username: string;
  password: string;
}

export const EMPTY_DRAFT: Draft = {
  name: "",
  kind: "file",
  uri: "",
  username: "",
  password: "",
};

export interface BrowseState {
  name: string;
  loading: boolean;
  files: RemoteFile[];
  error?: string;
}

export interface RemoveTarget {
  id: string;
  name: string;
}
